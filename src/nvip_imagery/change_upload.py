"""Multipart input contract shared by the demo and reference servers."""

from email import policy
from email.parser import BytesParser
from io import BytesIO

from PIL import Image, UnidentifiedImageError

ROUTE = "/api/v1/images/predict-change"
MAX_BYTES = 16 * 1024 * 1024
DATE_IMAGES = {"before": "Earlier image", "after": "Later image"}


class ChangeUploadError(ValueError):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


def read_date_image(image, label):
    if image.format == "JPEG" and image.mode == "RGB":
        return image.copy()
    if image.format == "PNG" and image.mode in ("RGB", "RGBA", "P"):
        if image.mode == "RGBA" or "transparency" in image.info:
            rgba = image.convert("RGBA")
            opaque = rgba.getchannel("A").point([0] * 255 + [255])
            # The existing model treats black padding as invalid coverage.
            return Image.composite(rgba.convert("RGB"), Image.new("RGB", rgba.size), opaque)
        return image.convert("RGB")
    raise ValueError(f"{label}: export a full-color JPG or PNG. Detected {image.format} ({image.mode}).")


def read_parts(body, content_type):
    if not content_type.isascii() or "\r" in content_type or "\n" in content_type:
        raise ValueError("Invalid multipart content type")
    message = BytesParser(policy=policy.default).parsebytes(
        ("Content-Type: " + content_type + "\r\n\r\n").encode("ascii") + body
    )
    if not message.is_multipart() or message.defects:
        raise ValueError("Invalid multipart upload")
    images = {}
    for part in message.iter_parts():
        name = part.get_param("name", header="Content-Disposition")
        if part.get_content_disposition() != "form-data" or name not in ("before", "after", "valid_mask") or name in images:
            raise ValueError("Expected before, after and an optional valid_mask")
        if part.is_multipart() or part.defects:
            raise ValueError("Each field must contain a single image")
        label = DATE_IMAGES.get(name, "Quality mask")
        try:
            uploaded = Image.open(BytesIO(part.get_payload(decode=True)))
        except UnidentifiedImageError as error:
            raise ValueError(f"{label}: could not open this file. Export it as a JPG or PNG.") from error
        with uploaded as image:
            if max(image.size) > 4096 or getattr(image, "n_frames", 1) != 1:
                raise ValueError(f"{label}: use a single still image up to 4,096 pixels per side.")
            if image.getexif().get(274, 1) != 1:
                raise ValueError(f"{label}: re-export with rotation applied to the pixels before aligning the pair.")
            if name == "valid_mask":
                if image.format != "PNG" or image.mode != "L":
                    raise ValueError("Quality mask: use a grayscale PNG with only black and white pixels.")
                images[name] = image.copy()
            else:
                images[name] = read_date_image(image, label)
    if not {"before", "after"} <= images.keys():
        raise ValueError("Both before and after images are required")
    before, after = images["before"].size, images["after"].size
    if before != after:
        raise ValueError(f"Image sizes differ (earlier {before[0]} × {before[1]}, later {after[0]} × {after[1]}). "
                         "Export both dates on the same pixel grid and map footprint.")
    if "valid_mask" in images and images["valid_mask"].size != before:
        raise ValueError("The quality mask must match the dimensions of both date images.")
    return images


def read_upload(headers, stream):
    content_type = headers.get("Content-Type", "")
    if content_type.split(";", 1)[0].strip().lower() != "multipart/form-data":
        raise ChangeUploadError(415, "Use multipart/form-data")
    try:
        length = int(headers.get("Content-Length", "0"))
    except ValueError as error:
        raise ChangeUploadError(400, "Invalid Content-Length") from error
    if not 0 < length <= MAX_BYTES:
        raise ChangeUploadError(413, "Send at most 16 MiB including multipart framing")
    body = stream.read(length)
    if len(body) != length:
        raise ChangeUploadError(400, "Incomplete upload")
    return read_parts(body, content_type)
