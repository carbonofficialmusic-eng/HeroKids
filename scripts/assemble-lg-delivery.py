"""Assemble the verified installation ZIP and clearly labelled LG preparation ZIP."""
from __future__ import annotations
import argparse
from datetime import datetime
import hashlib
import json
from pathlib import Path
import re
import shutil
import zipfile
from zoneinfo import ZoneInfo
from pptx import Presentation
import pymupdf

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--tests-log", type=Path, required=True)
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
tv = root / "artifacts/little-champs-tv"
info = json.loads((tv / "webos/appinfo.json").read_text())
version = info["version"]
out = root / "generated-artifacts/lg-qa" / version
dist = tv / "dist"
ipk = dist / f"{info['id']}_{version}_all.ipk"
package_report = json.loads((out / "package-verification.json").read_text())
assert package_report["candidate"] == version
assert package_report["sha256"] == hashlib.sha256(ipk.read_bytes()).hexdigest()
log = re.sub(r"\x1b\[[0-9;]*m", "", args.tests_log.read_text())
assert "failed" not in log.lower(), "Supply a successful test log"
files = re.search(r"Test Files\s+(\d+) passed \((\d+)\)", log)
tests = re.search(r"Tests\s+(\d+) passed \((\d+)\)", log)
assert files and tests and files[1] == files[2] and tests[1] == tests[2]
for name in ["REVIEWER-SETUP-EN.md", "SELLER-QA.md"]:
    shutil.copyfile(tv / "webos" / name, out / name)
(out / "automated-tv-tests.txt").write_text(log)
pages = len(Presentation(out / f"Little_Champs_TV_{version}_UX_Scenario_DRAFT.pptx").slides)
with pymupdf.open(out / f"Little_Champs_TV_{version}_UX_Scenario_DRAFT.pdf") as pdf:
    assert len(pdf) == pages, "PowerPoint/PDF page counts differ"
status = f"""LITTLE CHAMPS TV {version} — PAKET UND LG-ARBEITSSTAND
Stand: {datetime.now(ZoneInfo('Australia/Melbourne')).date().isoformat()}

ENTHALTEN
- IPK: mit der offiziellen LG-CLI gebaut und geprüft.
- Englisches UX-Szenario als PowerPoint (.pptx und .ppt) und PDF, {pages} Seiten.
- Offizielle Excel-Selbstcheckliste; Originalbestandteile bleiben erhalten.
- Deutsche Hinweise, englische Reviewer-Anleitung, Prüfberichte und Prüfsummen.

TECHNISCH GEPRÜFT
- Vorheriger Paket-Prüflauf: TV-Typecheck und {tests[1]} Tests in {files[1]} Dateien bestanden.
- Dieses Update betrifft nur Unterlagen; IPK und TV-Code sind unverändert.
- IPK-Struktur, Versionsgleichheit, Produktionsadresse und lokale Medien geprüft.
- PowerPoint/PDF wieder geöffnet; {pages} Seiten (Legacy-PPT separat erneut prüfen).
- 25 maskierte historische Gerätefotos erhalten; keine unmaskierten Originale.
- Excel enthält keine erfundenen Pass-Ergebnisse.

WICHTIGE GRENZE
Neue Fassung {version} ohne Fernseher vorbereitet, nicht auf echtem Gerät geprüft.
Frühere Bestätigungen/Fotos betreffen 1.0.74 vom 31.10.2026.
Noch offen: Geräteprüfung der neuen Medaille und täglichen Beitragsanzeige,
Magic Remote, Kaltstart, vollständige Geräte-/webOS-Kennung, praktischer
TV-Kopplung/PIN-Bedienung und Berechtigungen sowie finale LG- und Store-Angaben.
Die genaue Abgrenzung steht in BITTE_ZUERST_LESEN.txt und den LG-Unterlagen.

REVIEWER-TESTFAMILIE
Vom Nutzer bestätigt: Login funktioniert; zwei Eltern und zwei Kinder;
beide Eltern-PINs eingerichtet; Dad und Child 1 haben je 1.000 Startpunkte.
Verschiedene Aufgaben und Belohnungen (100/200/300 Punkte) sind vorbereitet.
LG verwendet die vorhandene Familie; keine Neuregistrierung erforderlich.
PIN-Werte und Zugangsdaten bleiben ausschließlich in geschützten LG-Feldern.

NICHT AUSGEFÜHRT
Keine Website veröffentlicht. Nichts bei LG eingereicht.
Die neun Familienhandbuch-PDFs wurden nicht verändert.
Zugangsdaten und Eltern-PIN nur in geschützten LG-Feldern bereitstellen.

ANWENDUNG
Das IPK-only-ZIP entpacken und die .ipk installieren.
Bei LG die IPK als Anwendungspaket hochladen, nicht das ZIP.
Die Unterlagen sind weiterhin DRAFT/OPEN, bis echte Ergebnisse ergänzt sind.
"""
(out / "PRUEFSTATUS_DE.txt").write_text(status)
installation = dist / f"{info['id']}_{version}_all.zip"
with zipfile.ZipFile(installation, "w", zipfile.ZIP_STORED) as z:
    z.write(ipk, ipk.name)
with zipfile.ZipFile(installation) as z:
    assert z.testzip() is None and z.namelist() == [ipk.name]
    assert hashlib.sha256(z.read(ipk.name)).hexdigest() == package_report["sha256"]

documents = [
    out / f"Little_Champs_TV_{version}_UX_Scenario_DRAFT.{ext}"
    for ext in ["pptx", "ppt", "pdf"]
] + [
    out / f"Little_Champs_TV_{version}_Self_Checklist_DRAFT.xlsx",
    out / "BITTE_ZUERST_LESEN.txt", out / "REVIEWER-SETUP-EN.md",
    out / "SELLER-QA.md", out / "PRUEFSTATUS_DE.txt",
    out / "package-verification.json", out / "production-preflight.json",
    out / "automated-tv-tests.txt",
]
entries = [(ipk, f"IPK/{ipk.name}")] + [(p, f"Documents/{p.name}") for p in documents]
checksums = "\n".join(f"{hashlib.sha256(p.read_bytes()).hexdigest()}  {name}" for p, name in entries) + "\n"
(out / "SHA256SUMS.txt").write_text(checksums)
archive = out / f"Little_Champs_TV_{version}_LG_QA_Arbeitsstand.zip"
with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as z:
    for path, name in entries:
        z.write(path, name)
    z.write(out / "SHA256SUMS.txt", "SHA256SUMS.txt")
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    for path, name in entries:
        assert hashlib.sha256(z.read(name)).digest() == hashlib.sha256(path.read_bytes()).digest()
print(f"Verified IPK-only ZIP: {installation}")
print(f"Verified preparation ZIP: {archive} ({archive.stat().st_size:,} bytes)")
