"""Native inference entry point for the staging Worker. The public Azure app uses AI.app."""
import hashlib
import hmac
import os
from urllib.parse import urlsplit

from AI.app import DemoServer, Handler, load_satellite_model
from AI.pilot_identity import edge_role
from AI.permissions import SCIENTIFIC_PERMISSIONS, researcher_denial

GET_PATHS = {"/api/health", "/api/metrics", "/api/student/overview", "/api/research/knowledge"}
POST_PATHS = {
    "/api/assistant/ask", "/api/pilot/evidence", "/api/research/ask", "/api/research/conversations",
    "/api/classify/image", "/api/classify/tabular", "/api/priority", "/api/student/chat",
    "/api/student/simulate", "/api/v1/images/predict-change", "/api/research/speak",
}


class PilotHandler(Handler):
    extra_post_routes = ("/api/pilot/evidence",)

    def parse_request(self):
        if not super().parse_request():
            return False
        if not urlsplit(self.path).path.startswith("/api/"):
            self.respond(404, {"error": "Unknown inference route."})
            return False
        return True

    def authorize_api(self, path, group):
        presented = self.headers.get("X-NVIP-Origin-Token", "")
        if not hmac.compare_digest(presented.encode("utf-8"), self.server.origin_token):
            self.close_connection = True
            self.respond(401, {"error": "A staging service identity is required."})
            return False
        paths = {"GET": GET_PATHS, "POST": POST_PATHS}
        if urlsplit(self.path).path not in paths.get(self.command, set()):
            self.close_connection = True
            self.respond(404, {"error": "Unknown inference route."})
            return False
        return True

    def assistant_response(self, path, role, payload):
        if path in self.extra_post_routes:
            from AI.guide import evidence
            return 200, {"citations": evidence(payload)}
        return super().assistant_response(path, role, payload)

    def authorize_payload(self, path, raw):
        try:
            self.role = edge_role(self.headers, self.command, path, raw)
        except PermissionError:
            self.respond(403, {"error": "Staging identity verification failed."})
            return False
        permission = SCIENTIFIC_PERMISSIONS.get((self.command, path))
        if path in self.extra_post_routes:
            permission = "research-questions"
        if permission and (denial := researcher_denial(self.role, permission)):
            self.respond(*denial)
            return False
        if path == "/api/assistant/ask" and not self.role:
            self.respond(401, {"error": "Sign in to use the assistant."})
            return False
        return True


class PilotServer(DemoServer):
    def __init__(self, address, change_predictor=None):
        key = os.environ.get("NVIP_STAGING_EDGE_SECRET", "")
        if len(key) < 32:
            raise ValueError("Configure the native staging secret before starting the service.")
        self.origin_token = hmac.new(key.encode(), b"nvip-native-origin", hashlib.sha256).hexdigest().encode()
        super().__init__(address, change_predictor)
        self.RequestHandlerClass = PilotHandler


if __name__ == "__main__":
    with PilotServer(("0.0.0.0", int(os.environ.get("PORT", "8000"))), load_satellite_model()) as server:
        server.serve_forever()
