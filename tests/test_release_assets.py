from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from scripts.check_release import issues, PRIVATE


class ReleaseTests(TestCase):
    def test_local_only(self):
        for name in ("local-handoffs/notes.md", "AI/prompts/private", "AGENTS.md", "build-prompt.txt"):
            self.assertRegex(name, PRIVATE)

    def test_unsafe_assets(self):
        with TemporaryDirectory() as tmp:
            for name, content in [
                ("file.js.map", ""), ("api.js", "token = 'sk-" + "x" * 32 + "'"), ("app.js", "console.log(1)"), ("app.css", "/*# sourceMappingURL=a */"),
                ("page.js", 'fetch("/admin")'), ("file.jsx", 'apiKey="' + 'x' * 23 + '"'),
            ]:
                p = Path(tmp) / name
                p.write_text(content)
                self.assertTrue(list(issues(p, True)), name)
            p.write_text("const response = await fetch('/api/catalog')")
            self.assertFalse(list(issues(p, True)))
