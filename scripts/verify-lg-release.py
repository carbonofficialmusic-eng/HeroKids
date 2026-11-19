"""Read-only package validation. No device test or LG approval is implied."""
from __future__ import annotations
import hashlib
import io
import json
from pathlib import Path
import re
import tarfile

ROOT = Path(__file__).resolve().parents[1]
app = ROOT / "artifacts/little-champs-tv"
info = json.loads((app / "webos/appinfo.json").read_text())
version = info["version"]
package = app / "dist" / f"{info['id']}_{version}_all.ipk"
report_dir = ROOT / "generated-artifacts/lg-qa" / version
preflight = json.loads((report_dir / "production-preflight.json").read_text())
origin = preflight["origin"]
raw = package.read_bytes()
assert raw.startswith(b"!<arch>\n"), "Not an ar/IPK archive"
offset, members = 8, {}
while offset < len(raw):
    header = raw[offset:offset + 60]
    assert len(header) == 60 and header[-2:] == b"`\n", "Invalid ar header"
    name = header[:16].decode("ascii").strip().rstrip("/")
    size = int(header[48:58])
    assert name not in members, "Duplicate archive member"
    members[name] = raw[offset + 60:offset + 60 + size]
    assert len(members[name]) == size, "Truncated ar member"
    offset += 60 + size + size % 2
assert {"debian-binary", "control.tar.gz", "data.tar.gz"} <= members.keys()
assert members["debian-binary"].strip() == b"2.0"
with tarfile.open(fileobj=io.BytesIO(members["control.tar.gz"]), mode="r:gz") as control:
    entry = next(m for m in control if m.name.rstrip("/").endswith("control"))
    text = control.extractfile(entry).read().decode()
    assert re.search(rf"^Version:\s*{re.escape(version)}\s*$", text, re.M)
    assert re.search(rf"^Package:\s*{re.escape(info['id'])}\s*$", text, re.M)
with tarfile.open(fileobj=io.BytesIO(members["data.tar.gz"]), mode="r:gz") as data:
    files = {m.name.lstrip("./"): m for m in data if m.isfile()}
    root = f"usr/palm/applications/{info['id']}/"
    def read(name):
        return data.extractfile(files[root + name]).read()
    manifest = json.loads(read("appinfo.json"))
    assert manifest == info, "Packaged manifest differs from current source"
    assert manifest["resolution"] == "1920x1080"
    html = read("index.html").decode()
    assert 'type="module"' not in html, "file:// package must use a classic script"
    scripts = re.findall(r"<script\b[^>]*\bsrc=[\"']([^\"']+)", html)
    assert any(s.endswith("bootstrap.js") for s in scripts)
    assert all(not s.startswith(("http:", "https:", "/")) for s in scripts)
    for script in scripts:
        assert root + script.removeprefix("./") in files, f"Missing script {script}"
    bundle = b"\n".join(read(s.removeprefix("./")) for s in scripts)
    assert origin.encode() in bundle, "Verified production origin not embedded"
    assert b"spock.replit.dev" not in bundle, "Development origin embedded"
    assert root + "brand/legacy-winner-medal.webp" in files
    assert root + "skin-previews/manifest.json" in files
    assert any(name.startswith(root + "media/skins/avatars/") for name in files)
    assert any(name.startswith(root + "media/skins/backgrounds/") for name in files)
    forbidden = [name for name in files if Path(name).suffix.lower() in {".ipk", ".zip", ".pdf", ".pem", ".key"} or Path(name).name.startswith(".env")]
    assert not forbidden, f"Unexpected nested package/document/private-key files: {forbidden}"
    media_count = sum("/media/skins/" in name for name in files)
    file_count = len(files)
report = {
    "candidate": version, "app_id": info["id"], "origin": origin,
    "ipk_bytes": len(raw), "sha256": hashlib.sha256(raw).hexdigest(),
    "packaged_files": file_count, "local_skin_media_files": media_count,
    "checks": ["ar/control/data structure", "source/packaged manifest equality",
               "1920x1080", "classic local script loading", "production origin",
               "winner medal and local skin assets", "no nested IPK/ZIP/PDF/env/key files"],
    "physical_tv_test": "NOT PERFORMED for this candidate",
    "historical_tv_evidence": "1.0.74, owner-confirmed 2026-10-31; retained, not promoted",
    "lg_submission": "NOT PERFORMED; applicable QA/reviewer/listing gaps remain open",
}
(report_dir / "package-verification.json").write_text(json.dumps(report, indent=2) + "\n")
print(json.dumps(report, indent=2))
