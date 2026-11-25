"""Local reference HTTP endpoint for the website change model."""
import argparse
from email import policy
from email.parser import BytesParser
from http.server import BaseHTTPRequestHandler, HTTPServer
from io import BytesIO
import json
from pathlib import Path
import sys

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
from nvip_imagery.change_prediction import ChangePredictor, DEFAULT_RELEASE

ROUTE = "/api/v1/images/predict-change"
MAX_BYTES = 16 * 1024 * 1024


def read_parts(body, content_type):
    message = BytesParser(policy=policy.default).parsebytes(
        ("Content-Type: " + content_type + "\r\n\r\n").encode("ascii") + body)
    images = {}
    for part in message.iter_parts():
        name = part.get_param("name", header="Content-Disposition")
        if name not in ("before", "after", "valid_mask") or name in images:
            raise ValueError("Expected before, after and an optional valid_mask")
        if part.is_multipart():
            raise ValueError("Each field must contain a single image")
        with Image.open(BytesIO(part.get_payload(decode=True))) as im:
            if max(im.size) > 4096 or getattr(im, "n_frames", 1) != 1:
                raise ValueError("Use single-frame images up to 4096 pixels per side")
            if name == "valid_mask":
                if im.format != "PNG" or im.mode != "L":
                    raise ValueError("Use an 8-bit grayscale PNG for valid_mask")
            elif im.format not in ("JPEG", "PNG") or im.mode != "RGB":
                raise ValueError("Use 8-bit RGB JPEG or PNG for both dates")
            if im.getexif().get(274, 1) != 1:
                raise ValueError("Apply the image orientation before submitting registered images")
            images[name] = im.copy()
    if not {"before", "after"} <= images.keys():
        raise ValueError("Both before and after images are required")
    return images


class Handler(BaseHTTPRequestHandler):
    def send_json(self, code, value):
        data = json.dumps(value, allow_nan=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        if self.path != ROUTE:
            return self.send_json(404, {"error": "Unknown endpoint"})
        ctype = self.headers.get("Content-Type", "")
        if ctype.split(";", 1)[0].strip().lower() != "multipart/form-data":
            return self.send_json(415, {"error":"Use multipart/form-data"})
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= MAX_BYTES:
                return self.send_json(413, {"error":"Send at most 16 MiB including multipart framing"})
            images = read_parts(self.rfile.read(length), ctype)
            result = self.server.predictor.predict(**images)
        except (ValueError, OSError, Image.DecompressionBombError) as exc:
            return self.send_json(400, {"error":str(exc)})
        self.send_json(200, result)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--release", type=Path, default=DEFAULT_RELEASE)
    parser.add_argument("--port", type=int, default=8766)
    args = parser.parse_args()
    import torch
    torch.set_num_threads(4)
    with HTTPServer(("127.0.0.1", args.port), Handler) as server:
        server.predictor = ChangePredictor(args.release)
        print(f"Change prediction endpoint: http://127.0.0.1:{server.server_port}{ROUTE}", flush=True)
        server.serve_forever()
