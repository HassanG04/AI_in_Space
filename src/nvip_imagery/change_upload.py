"""Multipart input contract shared by the demo and reference servers."""

from email import policy
from email.parser import BytesParser
from io import BytesIO

from PIL import Image

ROUTE = "/api/v1/images/predict-change"
MAX_BYTES = 16 * 1024 * 1024


class ChangeUploadError(ValueError):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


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
        with Image.open(BytesIO(part.get_payload(decode=True))) as image:
            if max(image.size) > 4096 or getattr(image, "n_frames", 1) != 1:
                raise ValueError("Use single-frame images up to 4096 pixels per side")
            if name == "valid_mask":
                if image.format != "PNG" or image.mode != "L":
                    raise ValueError("Use an 8-bit grayscale PNG for valid_mask")
            elif image.format not in ("JPEG", "PNG") or image.mode != "RGB":
                raise ValueError("Use 8-bit RGB JPEG or PNG for both dates")
            if image.getexif().get(274, 1) != 1:
                raise ValueError("Apply the image orientation before submitting registered images")
            images[name] = image.copy()
    if not {"before", "after"} <= images.keys():
        raise ValueError("Both before and after images are required")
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
