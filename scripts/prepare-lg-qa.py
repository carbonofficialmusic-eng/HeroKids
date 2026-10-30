"""Prepare file-only LG QA drafts from the supplied official templates."""
from __future__ import annotations

from copy import deepcopy
from datetime import datetime
import importlib.util
import io
import json
from pathlib import Path
import zipfile

from lxml import etree as ET
from openpyxl import load_workbook
from PIL import Image, ImageDraw
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.util import Inches, Pt

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "generated-artifacts/lg-qa"
spec = importlib.util.spec_from_file_location("qa_content", ROOT / "scripts/lg-qa-content.py")
content = importlib.util.module_from_spec(spec)
spec.loader.exec_module(content)
DATE = "2026-10-30"
VERSION = json.loads((ROOT / "artifacts/little-champs-tv/webos/appinfo.json").read_text())["version"]
ORIGIN = "https://herokids.app"  # Verified via deployment metadata for this preparation.
OUT.mkdir(parents=True, exist_ok=True)
NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
Q = lambda name: f"{{{NS}}}{name}"


def patch_cell(root, address, value):
    """Only replace the chosen cell value; keep all template parts and styles."""
    cell = root.find(f".//{Q('c')}[@r='{address}']")
    if cell is None:
        raise ValueError(f"Template cell missing: {address}")
    for child in list(cell):
        cell.remove(child)
    if value is None:
        cell.attrib.pop("t", None)
        return
    cell.set("t", "inlineStr")
    node = ET.SubElement(ET.SubElement(cell, Q("is")), Q("t"))
    node.set("{http://www.w3.org/XML/1998/namespace}space", "preserve")
    node.text = value


def prepare_checklist():
    source = ROOT / "attached_assets/self_evaluation_checklist_5.0_1793345566535.xlsx"
    workbook = load_workbook(source, read_only=True)
    replacements = {}
    report = []
    for index, sheet in enumerate(workbook):
        path = f"xl/worksheets/sheet{index + 1}.xml"
        with zipfile.ZipFile(source) as z:
            root = ET.fromstring(z.read(path))
        for row in sheet.iter_rows(min_row=4, max_row=100, values_only=False):
            number = row[1].value
            if not isinstance(number, (int, float)):
                continue
            number = int(number)
            physical_row = row[1].row
            if index == 0:
                comment = content.MAIN_COMMENTS[number]
                result_col, comment_col = "N", "O"
                result = "N/A" if comment.startswith("N/A -") else None
                label = f"{row[3].value or ''} / {row[4].value or ''}".strip(" /")
            else:
                comment = content.OTHER_COMMENTS.get(number, content.OTHER_DEFAULT)
                result_col, comment_col = "G", "H"
                result = None
                label = str(row[5].value or "")
            patch_cell(root, f"{result_col}{physical_row}", result)
            patch_cell(root, f"{comment_col}{physical_row}", f"Little Champs TV {VERSION} draft ({DATE}). {comment}")
            report.append({"sheet": sheet.title, "number": number, "result": result or "OPEN", "label": label, "comment": comment})
        replacements[path] = ET.tostring(root, xml_declaration=True, encoding="UTF-8", standalone=True)
    dest = OUT / f"Little_Champs_TV_{VERSION}_Self_Checklist_DRAFT.xlsx"
    with zipfile.ZipFile(source) as original, zipfile.ZipFile(dest, "w", zipfile.ZIP_DEFLATED) as target:
        for item in original.infolist():
            target.writestr(item, replacements.get(item.filename, original.read(item.filename)))
    workbook.close()
    (OUT / "checklist-preparation.json").write_text(json.dumps(report, ensure_ascii=False, indent=2))
    return dest, report


NAVY, GRAY, ORANGE = "17324D", "EDF1F4", "FF5D00"


def rgb(hex_color):
    return RGBColor.from_string(hex_color)


def text(slide, x, y, w, h, value, size=14, bold=False, color=NAVY, align=None):
    box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = box.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = Inches(.04)
    tf.margin_top = tf.margin_bottom = Inches(.025)
    for i, line in enumerate(value.split("\n")):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.text = line
        p.font.name = "Arial"
        p.font.size = Pt(size)
        p.font.bold = bold
        p.font.color.rgb = rgb(color)
        p.space_after = Pt(5)
        if align is not None:
            p.alignment = align
    return box


def rectangle(slide, x, y, w, h, fill=GRAY, line="CCD6DE"):
    sh = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    sh.fill.solid()
    sh.fill.fore_color.rgb = rgb(fill)
    sh.line.color.rgb = rgb(line)
    return sh


def clear(slide):
    for sh in list(slide.shapes):
        element = sh._element
        element.getparent().remove(element)


def frame(slide, section, subtitle=""):
    clear(slide)
    text(slide, .22, .17, 8.65, .45, section, 22, True)
    text(slide, 8.85, .76, 1.7, .3, "DRAFT / NOT FINAL", 10, True, "B14D00", PP_ALIGN.RIGHT)
    if subtitle:
        text(slide, .25, .73, 8.4, .38, subtitle, 16, True)
    text(slide, .25, 7.1, 10.25, .22, f"Little Champs TV {VERSION}  |  LG UX template 4.3  |  Prepared {DATE}  |  Unverified tests remain open", 9, color="606B75")


def table(slide, x, y, widths, rows, row_height=.45, size=12):
    sh = slide.shapes.add_table(len(rows), len(widths), Inches(x), Inches(y), Inches(sum(widths)), Inches(len(rows) * row_height))
    for i, width in enumerate(widths):
        sh.table.columns[i].width = Inches(width)
    for r, row in enumerate(rows):
        for c, value in enumerate(row):
            cell = sh.table.cell(r, c)
            cell.text = str(value)
            cell.margin_left = cell.margin_right = Inches(.07)
            cell.margin_top = cell.margin_bottom = Inches(.035)
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE
            cell.fill.solid()
            cell.fill.fore_color.rgb = rgb(NAVY if r == 0 else ("F2F5F7" if r % 2 else "FFFFFF"))
            for p in cell.text_frame.paragraphs:
                p.font.name = "Arial"
                p.font.size = Pt(size)
                p.font.color.rgb = rgb("FFFFFF" if r == 0 else NAVY)
                p.font.bold = r == 0
    return sh


def image_fit(slide, path, x=.28, y=1.25, w=7.15, h=4.02):
    with Image.open(path) as image:
        iw, ih = image.size
    factor = min(w / iw, h / ih)
    pw, ph = iw * factor, ih * factor
    px, py = x + (w - pw) / 2, y + (h - ph) / 2
    slide.shapes.add_picture(str(path), Inches(px), Inches(py), Inches(pw), Inches(ph))
    return lambda a, b: (px + a / iw * pw, py + b / ih * ph)


def dot(slide, x, y, number):
    sh = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x - .1), Inches(y - .1), Inches(.23), Inches(.23))
    sh.fill.solid()
    sh.fill.fore_color.rgb = rgb(ORANGE)
    sh.line.color.rgb = rgb("FFFFFF")
    tf = sh.text_frame
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.text = str(number)
    p.alignment = PP_ALIGN.CENTER
    p.font.name = "Arial"
    p.font.size = Pt(10)
    p.font.bold = True
    p.font.color.rgb = rgb("FFFFFF")


def screen(slide, data, image=None, dots=()):
    frame(slide, data["section"], data["title"])
    if image:
        point = image_fit(slide, image)
        for n, a, b in dots:
            dot(slide, *point(a, b), n)
    else:
        rectangle(slide, .28, 1.25, 7.15, 4.02)
        text(slide, .7, 2.05, 6.3, 2.2, data["placeholder"], 23, True, "697A86", PP_ALIGN.CENTER)
    rows = [("No.", "Control / expected behavior")] + data["labels"]
    table(slide, 7.55, 1.25, [.5, 2.48], rows, row_height=.67, size=11)
    text(slide, .28, 5.54, 10.24, 1.25, data["detail"], 12)


def redacted_photo():
    path = ROOT / "attached_assets/IMG_3240_1793345206002.jpeg"
    # Coordinates below refer to the 1024 x 768 chat preview; normalize the
    # full-resolution upload before redaction and numbered callout placement.
    image = Image.open(path).convert("RGB").resize((1024, 768), Image.Resampling.LANCZOS)
    draw = ImageDraw.Draw(image)
    for box in [(239, 344, 315, 389), (179, 441, 402, 464), (181, 591, 478, 662)]:
        draw.rectangle(box, fill="#17283e")
        draw.text((box[0] + 4, box[1] + 5), "[redacted]", fill="white")
    target = OUT / "tv-task-board-photo-redacted.jpg"
    image.save(target, quality=90)
    return target


def prepare_presentation():
    source = next((OUT / "source-converted").glob("*.pptx"))
    # LibreOffice's legacy-PPT conversion uses a non-standard core-properties
    # relationship URI. Normalize it before python-pptx adds/edits metadata;
    # otherwise two parts with the same docProps/core.xml name are emitted.
    normalized = io.BytesIO()
    with zipfile.ZipFile(source) as original, zipfile.ZipFile(normalized, "w", zipfile.ZIP_DEFLATED) as target:
        for item in original.infolist():
            data = original.read(item.filename)
            if item.filename == "_rels/.rels":
                data = data.replace(
                    b"http://schemas.openxmlformats.org/officedocument/2006/relationships/metadata/core-properties",
                    b"http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties",
                )
            target.writestr(item, data)
    normalized.seek(0)
    prs = Presentation(normalized)
    original = list(prs.slides)
    frame(original[0], "Little Champs TV", "UX Scenario Document — application-specific preparation")
    text(original[0], .65, 1.55, 9.5, 1.1, "LG webOS TV QA preparation", 30, True)
    table(original[0], .7, 3.0, [2.2, 7.0], [
        ("Field", "Prepared value / outstanding information"),
        ("App version / ID", f"{VERSION} / net.littlechamps.app.tv"),
        ("Submission date", "OPEN — enter the actual submission date"),
        ("Developer / contact", "Little Champs — legal seller name and support email must be confirmed"),
        ("Document status", "Draft. Reviewer access, device evidence and actual tests are incomplete."),
    ], .53, 14)
    text(original[0], .7, 6.04, 9.2, .65, "Prepared from the supplied LG UX Scenario 4.3 template. This is not an LG approval, a completed checklist or permission to submit.", 14, color="B14D00")

    frame(original[1], "Table of Contents")
    text(original[1], .6, 1.2, 9.5, 5.5, "\n".join([
        "1. Basic information",
        "2. Document history",
        "3. Evidence and numbered-control convention",
        "4. Pairing / detailed reviewer login",
        "5. Main pages: start screen and child task board",
        "6. Member selection, tasks, skins, shop, chest and parent approvals",
        "7. Paid content / household points",
        "8. In-app advertising and multimedia",
        "Appendix: outstanding submission requirements",
    ]), 20)

    frame(original[2], "1. Basic Information")
    table(original[2], .28, .94, [2.25, 7.98], [
        ("LG template field", "Little Champs TV"),
        ("App title / category", "Little Champs TV / Lifestyle — final store category to be confirmed"),
        ("File type / resolution", "Web app packaged as IPK / 1920 x 1080, 16:9"),
        ("Platform / baseline", "LG webOS TV; hardware baseline webOS 5 / Chromium 68"),
        ("Service area / geo-block", "OPEN — select supported countries and verify reviewer access; no geo-block claim made"),
        ("Service languages", "German, English, French, Spanish, Portuguese, Swedish, Japanese, Chinese, Korean"),
        ("SDK / build tools", "Web app (not a native SDK app); @webos-tools/cli packager / Vite chrome68 build target"),
        ("In-app ad / sound", "No banner/video advertisements; no BGM, sound effects or audio playback"),
        ("Paid content", "No payment transaction on TV; web/mobile account entitlements may apply"),
        ("Service URL", ORIGIN),
        ("Test URL / package", f"Production service above; submit final {VERSION} IPK via Seller Lounge TestIPK"),
        ("Reviewer account", "OPEN — isolated review family, phone approval instructions and parent PIN required"),
    ], .43, 12)
    text(original[2], .3, 6.35, 10.1, .48, "Final hardware model, firmware, country selection and reviewer access must be confirmed before submission.", 12, True, "B14D00")

    frame(original[3], "2. Document History")
    table(original[3], .3, 1.1, [1.4, 1.0, 2.6, 5.2], [
        ("Prepared", "App ver.", "Document", "Contents / status"),
        (DATE, VERSION, "UX Scenario draft", "Replaced LG sample material with Little Champs TV flows; identified missing views and reviewer access."),
        ("OPEN", VERSION, "Final submission", "Record completed physical-device tests, attach clean final views and confirm contact / account details."),
    ], .9, 13)
    text(original[3], .4, 4.55, 9.9, 1.5, "The user's physical-TV photo demonstrates a running child dashboard only. No unsupported Pass results, device model, firmware, submission date or reviewer credentials have been invented.", 18)

    frame(original[4], "3. Page Description Convention", "How to read this preparation")
    table(original[4], .3, 1.3, [2.25, 7.95], [
        ("Marker", "Meaning"),
        ("Numbered orange dots", "An actual control or display area on the accompanying image, described in the right-hand table."),
        ("IMAGE REQUIRED", "A real app view still needs to be captured. No fabricated interface image is substituted."),
        ("Browser preview", "Rendered from the TV web app; supports UX explanation, not proof of hardware behavior."),
        ("Physical-TV photo", "User-supplied device view with identifying text redacted. Exact version/model/firmware remain unconfirmed."),
        ("OPEN / blank result", "Test or information is incomplete. Not a Pass and not ready for final QA submission."),
        ("N/A", "A genuinely absent feature with an explicit reason; not a way to hide an untested applicable item."),
    ], .65, 13)

    screen(original[5], content.SCREENS["login_code"])
    screen(original[6], content.SCREENS["start"], OUT / "login-browser-preview.jpg",
           [(1, 380, 80), (2, 1665, 660), (3, 780, 720)])
    screen(original[7], content.SCREENS["tasks"], redacted_photo(),
           [(1, 220, 370), (2, 480, 360), (3, 700, 170), (4, 230, 550), (5, 445, 680)])

    frame(original[8], "6. Sub Page Description", "Navigation / reviewer path")
    paths = [
        ("Unpaired TV", "Start connecting > code > phone approval by family creator"),
        ("Member selector", "Choose child > child dashboard / choose parent > PIN > parent dashboard"),
        ("Child functions", "Tasks > confirmation / shopping list / appointment; Skins; Shop; Chest"),
        ("Parent functions", "Tasks; Skins; Approvals > proof review > decision; Reward decisions"),
        ("Back behavior", "Close current dialog / return from inner page; entry/member selector > webOS Home"),
        ("Logout", "Confirm TV logout > revoke family session > return to pairing"),
    ]
    table(original[8], .35, 1.25, [2.0, 8.1], [("Location", "Next state / expected operation")] + paths, .66, 14)
    text(original[8], .4, 6.1, 10.0, .6, "Hardware checks remain open for all transition details. Review ordinary remote, Magic Remote pointer, focus retention and cancellation separately.", 13)
    screen(original[9], content.SCREENS["parent"])
    screen(original[10], content.SCREENS["task_dialog"])
    extras = []
    for key in ("skins", "shop", "chest", "approvals"):
        slide = prs.slides.add_slide(original[10].slide_layout)
        screen(slide, content.SCREENS[key])
        extras.append(slide)

    frame(original[11], "7. Paid Content", "Household points are not a TV checkout")
    table(original[11], .35, 1.2, [2.3, 7.8], [
        ("Topic", "Behavior / reviewer information"),
        ("TV real-money purchase", "Not offered: no card entry, payment dialog, TV subscription checkout or voucher payment."),
        ("Family rewards", "Family-defined rewards use earned household points. Verify confirm/cancel, balance updates and approval/refund states."),
        ("Account entitlements", "The web/mobile service may have subscription-dependent access. Provide reviewers with suitable enabled access; do not require them to buy anything."),
        ("Policy classification", "Seller must assess LG's rules on game points / tangible or intangible compensation. Do not assume all related policy items are N/A."),
        ("QA payment credentials", "N/A for TV checkout. No credit card or household credentials are included in this document."),
    ], .77, 13)

    frame(original[12], "8. In-App Ad", "1. Banner advertisements — not applicable")
    text(original[12], .7, 1.6, 9.4, 1, "No banner advertisements are provided in Little Champs TV.", 26, True)
    text(original[12], .7, 3.05, 9.4, 2.5, "There are no advertising click-through pages, ad banners, ad SDK controls or advertising payment flows to demonstrate.\nThis section is deliberately retained from LG's template and marked N/A rather than showing LG's sample advertising images.", 19)

    frame(original[13], "8. In-App Ad", "2. Video advertisements / multimedia — not applicable")
    text(original[13], .7, 1.5, 9.4, 1.15, "No video ads, audio playback or video player.", 27, True)
    text(original[13], .7, 3, 9.4, 2.8, "No play/pause/seek controls, subtitles, codecs, playback history, DRM or live media streams are exposed by the TV app.\nStatic skin artwork and automatically refreshed family data are not video playback. The relevant multimedia-only checklist rows are N/A with reasons.", 19)

    frame(original[14], "Appendix", "Items required before LG submission")
    table(original[14], .3, 1.2, [2.65, 7.55], [
        ("Outstanding item", "Required action"),
        ("Real device metadata", "Confirm TV model, webOS/firmware, installed 1.0.62 package, actual test dates and tester."),
        ("Reviewer access", "Prepare a separate synthetic review family, enabled entitlements, phone approval route and parent PIN via LG's secure submission fields."),
        ("Images", "Add unobstructed final-device views for pairing code, profiles/PIN, task dialogs, gallery, shop/chest and parent approvals."),
        ("Hardware self-check", "Complete applicable remote, reboot, cancellation, network, localization, stability and sign-out tests. Fill blank results only after testing."),
        ("Store / policy review", "Confirm legal seller/contact, asset rights, supported countries, store imagery, age rating and household reward/points policy treatment."),
        ("Final packaging", f"Attach the final {VERSION} IPK and the completed official checklist/UX documents. These draft files are not submission-ready."),
    ], .77, 12)
    # Keep LG's original section order; insert extra app-specific subpages before Paid Content.
    ordered = original[:11] + extras + original[11:]
    ids = {s.slide_id: node for s, node in zip(prs.slides, list(prs.slides._sldIdLst))}
    ordered_nodes = [ids[slide.slide_id] for slide in ordered]
    for node in list(prs.slides._sldIdLst):
        prs.slides._sldIdLst.remove(node)
    for node in ordered_nodes:
        prs.slides._sldIdLst.append(node)
    props = prs.core_properties
    props.title = f"Little Champs TV {VERSION} - UX Scenario DRAFT"
    props.subject = "LG template 4.3; preparation only; outstanding real-device tests"
    props.author = "Little Champs"
    props.last_modified_by = "Little Champs"
    props.keywords = "LG, webOS, UX scenario, DRAFT"
    props.created = props.modified = datetime(2026, 10, 30, 8, 0, 0)
    target = OUT / f"Little_Champs_TV_{VERSION}_UX_Scenario_DRAFT.pptx"
    prs.save(target)
    return target


def readme(report):
    applicable = sum(row["result"] == "OPEN" for row in report if row["sheet"].startswith("Self-"))
    na = sum(row["result"] == "N/A" for row in report)
    value = f"""LITTLE CHAMPS TV {VERSION} — LG-QA-VORBEREITUNG
Stand: {DATE}. Diese Dateien sind Entwürfe, noch nicht zur Einreichung freigegeben.

DATEIEN
- Self_Checklist_DRAFT.xlsx: die originale LG-Excelvorlage 5.0 mit Kommentaren.
  Beide Originalblätter, Formatierungen und eingebetteten Bestandteile bleiben erhalten.
  {na} klar nicht zutreffende Hauptprüfpunkte sind mit N/A begründet.
  {applicable} Hauptprüfpunkte bleiben offen; kein Prüffall wurde als Pass erfunden.
  Auch die 51 „Other Check Points“ benötigen die abschließende Anbieterprüfung.
- UX_Scenario_DRAFT.pptx / .ppt: ausgefüllte Arbeitskopie der LG-Vorlage 4.3,
  mit konkreten TV-Abläufen statt LG-Beispielinhalten.
  Das alte .ppt-Original wurde für die Bearbeitung konvertiert.
  Browser-Vorschau und echtes TV-Foto sind getrennt gekennzeichnet.
  Namen auf dem Gerätefoto wurden sichtbar geschwärzt.
  Fehlende Ansichten stehen als IMAGE REQUIRED im Dokument.
- UX_Scenario_DRAFT.pdf: Lese-/Kontrollfassung; kein Ersatz für das verlangte Editierformat.

WAS NOCH FEHLT
1. Genaues TV-Modell, Firmware/webOS, tatsächlich installierte Paketversion und Testdatum.
2. Saubere Gerätebilder: Start/Kopplungscode, Profilauswahl/PIN, Aufgabenbestätigung,
   Einkaufslisten/Fotohinweis, Skins, Shop, Schatzkiste und Elternfreigaben.
3. Reale Tests mit normaler Fernbedienung und Magic Remote, Back/Home, Neustart,
   Netzwerkunterbrechung, Sprache, Bestätigen/Abbrechen und Abmeldung.
4. Getrennte Testfamilie mit synthetischen Inhalten und passenden Berechtigungen.
   Zugangsdaten/PIN nur über die vorgesehenen sicheren LG-Felder bereitstellen.
   Keine privaten Haushaltskonten verwenden; keine Geheimnisse in diese Dateien schreiben.
5. Rechtlicher Anbietername/Kontakt, Bild-/Markenrechte, Länder und Altersfreigabe.
   Punkte gegen familieninterne Belohnungen nicht unbesehen als N/A für LG-Richtlinien werten.
6. Finale Store-Bilder gemäß den beim Upload angezeigten Anforderungen.
   Das schräge TV-Foto ist Dokumentationsmaterial, kein garantierter Store-Screenshot.

ERGEBNISSE VERVOLLSTÄNDIGEN
In Blatt „Self-Checklist_Input Required“ stehen Ergebnisse in N und Kommentare in O.
In „Other Check Points“ stehen Ergebnisse in G und Kommentare in H.
Leere Ergebniszellen bedeuten OFFEN, nicht bestanden und auch nicht N/A.
Erst tatsächlich getestete passende Fälle auf Pass setzen; Gründe für N/A prüfen.
Ein Foto belegt weder alle Funktionen noch die vollständige LG-QA-Bereitschaft.
Vor dem Einreichen DRAFT-/OPEN-Hinweise auflösen und die tatsächlichen Angaben eintragen.
Keinen persönlichen Fernseher ohne Einwilligung auf Werkseinstellungen zurücksetzen.

WICHTIG ZU BILDERN
Die Direkt-Screenshotdienste des vorhandenen Developer-Mode-SSH-Zugangs sind am
realen TV nicht freigegeben. Ein frontal aufgenommenes Foto ist für unsere interne
Gerätedokumentation nutzbar; LG-Akzeptanz dafür ist nicht zugesichert.
Keine Benutzeroberfläche nachzeichnen und als Geräte-Screenshot ausgeben.

QUELLEN
Vom Nutzer bereitgestellte LG Self-Checklist 5.0 und UX Scenario 4.3.
https://webostv.developer.lge.com/distribute/app-approval-process
https://seller.lgappstv.com/seller/support/RetrieveSelfCheckSample.lge
"""
    (OUT / "BITTE_ZUERST_LESEN.txt").write_text(value)


if __name__ == "__main__":
    checklist, report = prepare_checklist()
    deck = prepare_presentation()
    readme(report)
    print(checklist)
    print(deck)
    print(f"Checklist rows: {len(report)}; N/A: {sum(r['result'] == 'N/A' for r in report)}; Pass: 0")
