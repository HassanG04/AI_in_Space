"""Same-origin HTTP API and demo, runnable locally or on Azure App Service."""
import base64
import binascii
import hashlib
from itertools import islice
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
import json
import os
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from PIL import Image, UnidentifiedImageError
from AI.inference import Classifier, ROOT, research_priority
from AI.transit import numeric_features, visual_features

STATIC = Path(__file__).resolve().parent / "static"
MANIFEST = json.loads((ROOT/"manifest.json").read_text(encoding="utf-8"))
if hashlib.sha256((ROOT/"priority_policy.json").read_bytes()).hexdigest()!=MANIFEST["priority_policy_sha256"]:
    raise ValueError("Invalid priority policy checksum.")
MODELS = {name:Classifier(name) for name in ("tabular","visual")}
catalog_bytes=(ROOT/"priority_catalog.json").read_bytes()
if hashlib.sha256(catalog_bytes).hexdigest()!=MANIFEST["priority_catalog"]["sha256"]:
    raise ValueError("Invalid priority catalog checksum.")
CATALOG = json.loads(catalog_bytes)
CATALOG.sort(key=lambda r:(r["priority"]!="high priority",-r["score"],r["id"]))


class Handler(BaseHTTPRequestHandler):
    def respond(self, code, body, kind="application/json"):
        if kind=="application/json":
            body=json.dumps(body,allow_nan=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type",kind)
        self.send_header("Content-Length",str(len(body)))
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("Cache-Control","no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        url=urlsplit(self.path)
        static={"/":("index.html","text/html; charset=utf-8"),
                "/style.css":("style.css","text/css"),
                "/app.js":("app.js","application/javascript"),
                "/examples/planet.png":("examples/planet.png","image/png"),
                "/examples/not_planet.png":("examples/not_planet.png","image/png"),
                "/examples/negative_correct.png":("examples/negative_correct.png","image/png")}
        if url.path in static:
            rel,mime=static[url.path]
            return self.respond(200,(STATIC/rel).read_bytes(),mime)
        if url.path=="/api/health":
            return self.respond(200,{"status":"ok","version":MANIFEST["version"],"models":list(MODELS)})
        if url.path=="/api/metrics":
            return self.respond(200,MANIFEST)
        if url.path=="/api/catalog":
            q=parse_qs(url.query)
            search=q.get("q",[""])[0].strip().casefold()[:100]
            mission=q.get("mission",[""])[0]
            priority=q.get("priority",[""])[0]
            rows=(r for r in CATALOG if (not search or search in r["id"].casefold()) and
                  (not mission or r["mission"]==mission) and (not priority or r["priority"]==priority))
            return self.respond(200,{"results":list(islice(rows,40))})
        self.respond(404,{"error":"Unknown endpoint."})

    def do_POST(self):
        if self.path not in ("/api/classify/tabular","/api/classify/image","/api/priority"):
            return self.respond(404,{"error":"Unknown endpoint."})
        try:
            size=int(self.headers.get("Content-Length","0"))
            if not 0<size<=1_500_000:
                return self.respond(413,{"error":"Request size must be between 1 byte and 1.5 MB."})
            if self.headers.get_content_type()!="application/json":
                return self.respond(415,{"error":"Use application/json."})
            payload=json.loads(self.rfile.read(size))
            if not isinstance(payload,dict):
                raise ValueError("Expected a JSON object.")
            if self.path=="/api/classify/tabular":
                vector=numeric_features(payload["mission"],payload["period_days"],payload["duration_hr"],payload["depth_ppm"])
                result=MODELS["tabular"].predict(vector)
            elif self.path=="/api/classify/image":
                blob=base64.b64decode(payload["image"],validate=True)
                with Image.open(BytesIO(blob)) as im:
                    if im.format!="PNG":
                        raise ValueError("Upload a standardized PNG plot.")
                    result=MODELS["visual"].predict(visual_features(im))
            else:
                result=research_priority(payload["mission"],payload.get("planet_radius"),
                     payload.get("insolation"),payload.get("depth_ppm"),payload.get("magnitude"))
            self.respond(200,result)
        except (KeyError, TypeError, ValueError, OverflowError, binascii.Error, UnidentifiedImageError,
                OSError, Image.DecompressionBombError) as error:
            self.respond(400,{"error":"Invalid input: "+str(error)[:220]})


if __name__=="__main__":
    port=int(os.environ.get("PORT","8000"))
    with ThreadingHTTPServer(("0.0.0.0",port),Handler) as server:
        print(f"NVIP demo listening on port {port}",flush=True)
        server.serve_forever()
