"""Prepare file-only LG QA drafts from the supplied official templates."""
from __future__ import annotations

from copy import deepcopy
from datetime import datetime
import importlib.util
import io
import json
import os
from pathlib import Path
import zipfile
from zoneinfo import ZoneInfo

from lxml import etree as ET
from openpyxl import load_workbook
from PIL import Image, ImageDraw
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.util import Inches, Pt

ROOT = Path(__file__).resolve().parents[1]
LEGACY_OUT = ROOT / "generated-artifacts/lg-qa"
spec = importlib.util.spec_from_file_location("qa_content", ROOT / "scripts/lg-qa-content.py")
content = importlib.util.module_from_spec(spec)
spec.loader.exec_module(content)
DATE = datetime.now(ZoneInfo("Australia/Melbourne")).date().isoformat()
VERSION = json.loads((ROOT / "artifacts/little-champs-tv/webos/appinfo.json").read_text())["version"]
OUT = LEGACY_OUT / VERSION
evidence_spec = importlib.util.spec_from_file_location("qa_evidence", ROOT / "scripts/lg-qa-evidence.py")
evidence = importlib.util.module_from_spec(evidence_spec)
evidence_spec.loader.exec_module(evidence)
ORIGIN = os.environ.get("LG_QA_ORIGIN", "").rstrip("/")
if not ORIGIN.startswith("https://") or ".replit.dev" in ORIGIN:
    raise ValueError("Set LG_QA_ORIGIN to the production origin verified from deployment metadata.")
DEVICE = json.loads((ROOT / "scripts/lg-qa-device-evidence.json").read_text())
DEVICE_SUMMARY = (
    f"LG {DEVICE['model_series']} (series shown in TV name), {DEVICE['screen_size_inches']}-inch screen (owner-confirmed); firmware {DEVICE['firmware']}. "
    f"Owner confirmed app {DEVICE['installed_app_version']} installed on {DEVICE['confirmation_date']}."
)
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
    with zipfile.ZipFile(source) as z:
        styles = ET.fromstring(z.read("xl/styles.xml"))
    fills = styles.find(Q("fills"))
    fill_id = len(fills)
    fill = ET.SubElement(fills, Q("fill"))
    pattern = ET.SubElement(fill, Q("patternFill"), patternType="solid")
    ET.SubElement(pattern, Q("fgColor"), rgb="FFFFF2CC")
    ET.SubElement(pattern, Q("bgColor"), indexed="64")
    fills.set("count", str(len(fills)))
    cell_styles = styles.find(Q("cellXfs"))
    open_styles = {}

    def highlight_open(root, address):
        cell = root.find(f".//{Q('c')}[@r='{address}']")
        original_style = int(cell.get("s", "0"))
        if original_style not in open_styles:
            highlighted = deepcopy(cell_styles[original_style])
            highlighted.set("fillId", str(fill_id))
            highlighted.set("applyFill", "1")
            open_styles[original_style] = len(cell_styles)
            cell_styles.append(highlighted)
        cell.set("s", str(open_styles[original_style]))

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
            patch_cell(root, f"{comment_col}{physical_row}",
                       f"Little Champs TV {VERSION} draft ({DATE}). No physical-TV test of this candidate. "
                       f"Earlier owner-confirmed tests/photos refer to {DEVICE['installed_app_version']}, not {VERSION}. {comment}")
            if result is None:
                highlight_open(root, f"{result_col}{physical_row}")
                highlight_open(root, f"{comment_col}{physical_row}")
            report.append({"sheet": sheet.title, "number": number, "result": result or "OPEN", "label": label, "comment": comment})
        replacements[path] = ET.tostring(root, xml_declaration=True, encoding="UTF-8", standalone=True)
    cell_styles.set("count", str(len(cell_styles)))
    replacements["xl/styles.xml"] = ET.tostring(styles, xml_declaration=True, encoding="UTF-8", standalone=True)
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
            if r > 0 and ("OPEN" in str(value) or "must be confirmed" in str(value)):
                cell.fill.fore_color.rgb = rgb("FFF2CC")
                for p in cell.text_frame.paragraphs:
                    p.font.color.rgb = rgb("9C3B00")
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
        if image.parent.name == "photos":
            number = image.stem.split("-")[0]
            text(slide, .3, 5.29, 7.1, .2, f"Historical photo IMG_{number} | app {DEVICE['installed_app_version']} | owner-supplied LG TV photo; privacy masks applied", 8, color="606B75")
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
    source = next((LEGACY_OUT / "source-converted").glob("*.pptx"))
    photos = json.loads((OUT / "photo-evidence.json").read_text())
    by_key = {photo["key"]: photo for photo in photos}
    def photo_path(key):
        return OUT / by_key[key]["file"]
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
        ("Developer / contact", "Individual Seller (owner-selected). Legal seller/contact details and registration must be verified directly in LG Seller Lounge; no private details included here."),
        ("Document status", f"Candidate {VERSION}: built without a TV; no new physical-TV results. Earlier journeys/photos concern {DEVICE['installed_app_version']}. Magic Remote, cold reboot and reviewer access remain open."),
    ], .53, 14)
    text(original[0], .7, 6.42, 9.2, .55, "Prepared from the supplied LG UX Scenario 4.3 template. This is not an LG approval, a completed checklist or permission to submit.", 12, color="B14D00")

    frame(original[1], "Table of Contents")
    text(original[1], .6, 1.2, 9.5, 5.5, "\n".join([
        "1. Basic information",
        "2. Document history",
        "3. Evidence and numbered-control convention",
        "4. Current welcome, pairing, family home, profiles and PIN (photos IMG_3256-3260)",
        "5. Main pages: child task board",
        "6. Profiles/PIN, tasks, skins, rewards, approvals and family goals",
        "7. Paid content / household points",
        "8. In-app advertising and multimedia",
        "Appendix: outstanding submission requirements",
    ]), 20)

    frame(original[2], "1. Basic Information")
    table(original[2], .28, .94, [2.25, 7.98], [
        ("LG template field", "Little Champs TV"),
        ("App title / category", "Little Champs TV / Life (owner-selected; verify the available category and any subcategory in Seller Lounge)"),
        ("File type / resolution", "Web app packaged as IPK / 1920 x 1080, 16:9"),
        ("Platform / baseline", "LG webOS TV; hardware baseline webOS 5 / Chromium 68"),
        ("Service area / geo-block", "Owner requests worldwide release: all LG-selectable countries, subject to approval/regional requirements. OPEN: final country selection, regional service availability, actual geo-block configuration and reviewer access."),
        ("Service languages", "German, English, French, Spanish, Portuguese, Swedish, Japanese, Chinese, Korean"),
        ("SDK / build tools", "Web app (not a native SDK app); @webos-tools/cli packager / Vite chrome68 build target"),
        ("In-app ad / sound", "No banner/video advertisements; no BGM, sound effects or audio playback"),
        ("Paid content", "No payment transaction on TV; web/mobile account entitlements may apply"),
        ("Service URL", f"{ORIGIN}/tv/ (companion TV interface; phone/web account setup required)"),
        ("Test URL / package", f"Production service above; submit final {VERSION} IPK via Seller Lounge TestIPK"),
        ("Reviewer account", "Owner-confirmed 20 Nov 2026: login works; prepared family has 2 parents + 2 children; both parent PINs set; Dad and Child 1 each start with 1,000 points. No family setup required. Actual TV pairing/PIN access and entitlements remain OPEN. Credentials only in protected LG fields."),
    ], .41, 11)
    text(original[2], .3, 6.55, 10.1, .28,
         f"Historical device evidence: LG {DEVICE['model_series']}, {DEVICE['screen_size_inches']}-inch; FW {DEVICE['firmware']}; installed app {DEVICE['installed_app_version']} ({DEVICE['confirmation_date']}). Candidate {VERSION} not device-tested.", 10, True)

    frame(original[3], "2. Document History")
    table(original[3], .3, 1.1, [1.4, 1.0, 2.6, 5.2], [
        ("Prepared", "App ver.", "Document", "Contents / status"),
        (DATE, VERSION, "Candidate / no TV", "Official template and 25 masked historical photos retained. Winner medal and shared daily contributors documented. No device results promoted to this candidate."),
        (DEVICE["confirmation_date"], DEVICE["installed_app_version"], "Device confirmation", f"Settings: LG {DEVICE['model_series']}, firmware {DEVICE['firmware']}. Installed app version confirmed by owner, not visible in settings photos."),
        ("OPEN", VERSION, "Final submission", "Resolve applicable gaps: dedicated reviewer access, Magic Remote, cold reboot, full model/webOS details and final listing/policy checks."),
    ], .9, 13)
    text(original[3], .4, 5.3, 9.9, 1.2, f"{DEVICE_SUMMARY} Settings photos IMG_3285/3286 support the device data, not the app version. The confirmation date does not establish a Pass or test date for every checklist item. All six UX photo groups are covered.", 14)

    frame(original[4], "3. Page Description Convention", "How to read this preparation")
    table(original[4], .3, 1.3, [2.25, 7.95], [
        ("Marker", "Meaning"),
        ("No. / description", "Numbered descriptions explain actual controls; numbers are explanatory, not test results."),
        ("Photo evidence", f"25 real TV photos supplied on 31 Oct 2026 for app {DEVICE['installed_app_version']}. Reference evidence only, not screenshots or proof of tests for {VERSION}."),
        ("Shared logic evidence", "Reuse identified web/mobile tests only for the same applicable server rules; not a physical-TV Pass. TV checks focus on input, action dispatch and displayed results. Scope agreement alone adds no Pass."),
        ("Privacy masks", "Opaque blocks hide names, pairing code and private proof content. Original UI is not redrawn. EXIF is removed."),
        ("Physical-TV photo", "Photographed device view, not a direct screenshot or guaranteed store asset. Device data: see history; app version is owner-confirmed, not visually verified."),
        ("OPEN / blank result", "Test or information is incomplete. Not a Pass and not ready for final QA submission."),
        ("N/A", "A genuinely absent feature with an explicit reason; not a way to hide an untested applicable item."),
    ], .65, 13)

    entry_section = "4. Detailed Login Information"
    screen(original[5], {**content.SCREENS["login_code"], "title": "2. Current pairing code / phone approval"}, photo_path("login_code"))
    screen(original[6], {**content.SCREENS["start"], "section": entry_section, "title": "1. Current welcome / Connect TV"}, photo_path("start"))
    screen(original[7], content.SCREENS["tasks"], photo_path("tasks"))

    frame(original[8], "6. Sub Page Description", "Navigation / reviewer path")
    paths = [
        ("Unpaired TV", "Connect TV > code > phone approval by family creator > family home"),
        ("Family home", "Daily progress and profiles; choose destination/profile, then parent PIN where applicable"),
        ("Child functions", "Tasks > one confirmation / shopping list / phone-photo notice; Skins with left-side detail; Shop; Chest"),
        ("Parent functions", "Task/photo approvals; reward fulfillment decisions. No separate child-chest fulfillment dialog."),
        ("Back behavior", "Close current dialog / return from inner page; entry/member selector > webOS Home"),
        ("Logout", "Confirm TV logout > revoke family session > return to pairing"),
    ]
    table(original[8], .35, 1.25, [2.0, 8.1], [("Location", "Next state / expected operation")] + paths, .66, 14)
    text(original[8], .4, 6.1, 10.0, .6, "Owner confirmed ordinary arrows/OK, visible focus, Back/Home and named confirmation paths on 2026-10-31. Magic Remote pointer/wheel, exact dynamic focus and remaining exceptional states are still open.", 13)
    screen(original[9], {**content.SCREENS["parent"], "section": entry_section, "title": "4. Current profile selection / parent protection"}, photo_path("parent"))
    screen(original[10], content.SCREENS["task_dialog"], photo_path("task_dialog"))
    extras = []
    for key in ("skins", "shop", "chest", "approvals"):
        slide = prs.slides.add_slide(original[10].slide_layout)
        screen(slide, content.SCREENS[key], photo_path(key))
        extras.append(slide)
    used = {"login_code", "start", "tasks", "parent", "task_dialog", "skins", "shop", "chest", "approvals"}
    entry_slides = {}
    for photo in photos:
        if photo["key"] in used:
            continue
        slide = prs.slides.add_slide(original[10].slide_layout)
        if photo["key"] == "family_home":
            screen(slide, {**content.SCREENS["family_home"], "section": entry_section,
                          "title": "3. Current family home / four remote color keys"}, OUT / photo["file"])
            entry_slides["family_home"] = slide
            continue
        frame(slide, entry_section if photo["key"] == "pin" else "6. Sub Page Description",
              "5. Current parent PIN / LG on-screen keyboard" if photo["key"] == "pin" else photo["caption"])
        image_fit(slide, OUT / photo["file"], x=.3, y=1.27, w=7.5, h=5.35)
        notes = [
            ("Evidence", f"Photo IMG_{photo['photo']}"),
            ("Source", "Physical LG TV; supplied 31 Oct 2026"),
            ("Privacy", "Opaque masks; no EXIF; no UI reconstruction"),
            ("Build / device", f"{DEVICE['model_series']}; FW {DEVICE['firmware']}. App {DEVICE['installed_app_version']}: owner-confirmed."),
            ("Test result", "OPEN: a still photo does not prove full behavior"),
        ]
        table(slide, 7.94, 1.27, [.83, 1.78], notes, .94, 10)
        text(slide, .35, 6.67, 10, .3, f"Photo evidence only. {photo['caption']}.", 10)
        if photo["key"] == "pin":
            entry_slides["pin"] = slide
        else:
            extras.append(slide)
    security = prs.slides.add_slide(original[10].slide_layout)
    frame(security, "6. Sub Page Description", "Credential storage and current interaction rules")
    table(security, .35, 1.25, [2.2, 7.9], [
        ("Topic", "Implementation / verification boundary"),
        ("TV credentials", "AES-256-GCM ciphertext in IndexedDB; separate non-exportable CryptoKey. No fixed bundled encryption key and no plaintext fallback."),
        ("Security limitation", "Software encryption, not hardware-backed protection on webOS 5. Owner confirmed pairing after relaunch/standby and logout blocking old access. OPEN: cold reboot, migration and direct token-revocation tests."),
        ("Skin details", "The detail / fitting preview is displayed to the left of the gallery; it is included in the gallery photo. Ordinary equip/reveal actions stay quiet unless a star is found."),
        ("Reward fulfillment", "Shop redemption uses earned household points. Acquired rewards appear in the chest; only parents confirm fulfillment. No additional child-chest fulfillment dialog is required."),
        ("Family-goal deposits", "Owner-confirmed on 2026-10-31 in app 1.0.74: confirmation and return without balance/progress changes; subsequently an actual deposit also confirmed working. OPEN: exact amount/totals, duplicate/retry behavior and precise focus; no specific return-button label was collected."),
    ], .84, 12)
    extras.append(security)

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
        ("Real device metadata", f"{DEVICE_SUMMARY} OPEN: complete model-label identifier, numeric webOS version and tester details. Screen size is confirmed."),
        ("Reviewer access", "Owner confirmed working login, family with 2 parents/2 children, configured parent PINs and 1,000 points each for Dad/Child 1. Instructions updated. OPEN: actual TV pairing/PIN operation and entitlements. Secrets only in protected LG fields."),
        ("UX / store images", "25 masked physical-TV photos retained. Store icon, three browser screenshots and splash prepared separately; asset creation does not establish final LG acceptance."),
        ("Hardware self-check", "Named ordinary-remote, cancellation, network recovery, nine-language and logout paths are owner-confirmed. OPEN: Magic Remote, cold reboot and listed exceptional cases; do not repeat all shared server-rule variants."),
        ("Store / policy review", "Publication rights are owner-declared, not independently audited. Confirm saved metadata/countries, content rating, privacy disclosures and reward/points policy classification."),
        ("Final packaging", f"App {VERSION}; this is an updated UX review copy, not a completed self-checklist or LG approval. Resolve applicable OPEN items before final submission."),
    ], .77, 12)
    summaries = [
        ("Owner-confirmed device journeys: access and remote", [
            ("Ordinary remote", "Arrows/OK and visible focus work in the specified pages/dialogs. Back returns/closes; Home opens LG launcher without confirming. Tested number/programme keys cause no action."),
            ("Color shortcuts", "RED tasks; GREEN rewards; YELLOW goals; BLUE skins. All four keys leave PIN entry and task confirmation unchanged. Other dialog types remain open."),
            ("Parent protection", "Wrong/empty PINs deny access; correct PIN opens parent functions; Back returns safely. Tested child UI excludes parent decisions. Direct API authorization not tested here."),
            ("Pairing persistence", "Family pairing survives leaving/reopening the app and remote power off/on (standby). This is not a cold-reboot or power-disconnection test."),
            ("Logout / new pairing", "After logout/relaunch, old family access is blocked. Creator-phone approval of a new code automatically opens the correct family/profiles. Dedicated reviewer-account access remains open."),
        ]),
        ("Owner-confirmed device journeys: tasks and skins", [
            ("Normal 10-point task", "Phone-created task visible on TV; submit once -> pending, no points yet; parent TV approval -> exactly +10. Completed state and +10 persist after app relaunch. No duplicate/concurrent test."),
            ("Rejection / shopping", "Task rejection works. Shopping-list arrows reach lower entries; OK checks/unchecks; Back returns. Full list submission separately confirmed. Exact list payout and shared variants not established."),
            ("Photo-required tasks", "TV shows the phone-submission notice without completing the task; Back works. Parent can open/load/close proof and return. Photo-backed decision gating/approval remains unverified."),
            ("Skin equip / discovery", "An unlocked skin applies in tasks and survives profile switches. Reveal/star discovery works. Exact counters, every reveal variant and relaunch persistence remain open."),
            ("Evidence boundary", "These are owner observations on the physical TV, not automated reruns. Existing photos illustrate the paths; a still photo alone is not a functional pass. Shared server rules require their own identified evidence."),
        ]),
        ("Owner-confirmed device journeys: rewards and reliability", [
            ("Rewards", "Zuruck / Back leaves purchase confirmation. A reward was purchased, cancelled and points returned; parent fulfillment also works. Exact refund amount, duplicate refunds and shared variants remain open."),
            ("Family goals", "Deposit confirmation opens; return without paying leaves balance/progress unchanged. An actual deposit was subsequently confirmed. Exact amount/totals and concurrent requests remain open."),
            ("Nine languages", "DE EN FR ES PT SV JA ZH KO switching/readability tested; return to German confirmed. User-authored text preservation, every glyph/layout and pre-pairing language fallback remain open."),
            ("Connection recovery", "Offline profile choice has no visible effect; tasks cannot be opened, but Back works. Restoring connection restores normal use without reported restart/re-pairing. Offline feedback and interrupted writes unverified."),
            ("Navigation stability", "Repeated task/skin/reward/chest/profile navigation works without reported hangs or restarts. Occasional slight skin-gallery scroll stutter observed. Cause unmeasured; no smoothness certification or long soak test."),
        ]),
    ]
    summary_slides = []
    for heading, rows in summaries:
        slide = prs.slides.add_slide(original[10].slide_layout)
        frame(slide, "Appendix: Device Evidence", heading)
        table(slide, .3, 1.18, [2.0, 8.2],
              [("Test group", "Confirmed scope and remaining limits")] + rows,
              row_height=.88, size=11)
        text(slide, .35, 6.55, 10.0, .35,
             f"Historical source: owner confirmations on {DEVICE['confirmation_date']}; app {DEVICE['installed_app_version']}; {DEVICE['model_series']}, FW {DEVICE['firmware']}. Not re-tested for {VERSION}.", 10)
        summary_slides.append(slide)
    update = prs.slides.add_slide(original[10].slide_layout)
    frame(update, f"Candidate {VERSION}: changes and reviewer setup", "Prepared without access to a physical TV")
    table(update, .35, 1.2, [2.1, 8.0], [
        ("Area", "Expected behavior / verification boundary"),
        ("Changes since 1.0.74", "TV source comparison: optional winner medal on member avatars; family-wide daily task cards show saved contributors, execution counts and point shares. No new TV payment or editor."),
        ("Winner medal", "Configure the optional Legacy finale and create suitable test state using phone/web. If the TV session supplies a winner, that member's avatar shows a decorative medal. TV does not configure the finale. Real-TV rendering remains OPEN."),
        ("Daily contributors", "Use an unassigned daily task with multiple executions and synthetic contributions. TV displays saved member counts/point shares; assigned tasks must not show stale family-wide shares. Real-TV readability/focus remains OPEN."),
        ("Unchanged flows", "Welcome > pairing code > parent-phone approval > family home > profile > parent PIN where needed. Tasks, skins, rewards, approvals and goal deposits remain in the reviewer path."),
        ("Evidence boundary", f"All 25 photos and earlier confirmations refer to {DEVICE['installed_app_version']}. They are retained as historical references, not relabelled as {VERSION} device results."),
        ("Before submission", "Recheck changed visuals and key navigation on real hardware; reviewer account/pairing, cold reboot, pointer/wheel and remaining checklist gaps stay OPEN. Package validation and browser/unit tests do not replace this."),
    ], .73, 11)
    summary_slides.append(update)
    reviewer = prs.slides.add_slide(original[10].slide_layout)
    frame(reviewer, "4. Detailed Login Information", "Prepared reviewer family — no family creation required")
    table(reviewer, .3, 1.22, [2.0, 8.2],
          [("Reviewer setup", "Available test data / evidence boundary")] + content.REVIEWER_SETUP,
          row_height=.69, size=11)
    # Keep LG's section sequence while showing all five historical entry photos
    # together in their actual welcome -> pairing -> home -> profile -> PIN order.
    ordered = (original[:5]
               + [original[6], original[5], reviewer, entry_slides["family_home"], original[9], entry_slides["pin"]]
               + [original[7], original[8], original[10]] + extras + original[11:14]
               + summary_slides + [original[14]])
    ids = {s.slide_id: node for s, node in zip(prs.slides, list(prs.slides._sldIdLst))}
    ordered_nodes = [ids[slide.slide_id] for slide in ordered]
    for node in list(prs.slides._sldIdLst):
        prs.slides._sldIdLst.remove(node)
    for node in ordered_nodes:
        prs.slides._sldIdLst.append(node)
    props = prs.core_properties
    props.title = f"Little Champs TV {VERSION} - UX Scenario DRAFT"
    props.subject = "LG template 4.3; updated owner-confirmed device evidence and explicit verification gaps"
    props.author = "Little Champs"
    props.last_modified_by = "Little Champs"
    props.keywords = "LG, webOS, UX scenario, DRAFT"
    props.created = datetime(2026, 10, 31, 8, 0, 0)
    props.modified = datetime.fromisoformat(DATE)
    target = OUT / f"Little_Champs_TV_{VERSION}_UX_Scenario_DRAFT.pptx"
    prs.save(target)
    return target


def readme(report):
    applicable = sum(row["result"] == "OPEN" for row in report if row["sheet"].startswith("Self-"))
    na = sum(row["result"] == "N/A" for row in report)
    value = f"""LITTLE CHAMPS TV {VERSION} — LG-QA-VORBEREITUNG
Stand: {DATE}. Diese Dateien sind Entwürfe, noch nicht zur Einreichung freigegeben.

NEUE VERSION OHNE FERNSEHER
- Kandidat {VERSION} wurde ohne neue Geräteprüfung vorbereitet.
- Alle früher bestätigten Gerätetests und alle 25 Fotos beziehen sich auf
  App {DEVICE['installed_app_version']} vom {DEVICE['confirmation_date']}, nicht auf diesen Kandidaten.
- Seitdem ergänzt: optionale Sieger-Medaille am Profil und Beitrags-/Punkteanzeige
  für familienweite, nicht zugewiesene tägliche Aufgaben. Am TV noch ungeprüft.
- Die neun Familienhandbücher sind von dieser LG-Unterlagenaktualisierung ausgenommen.
- Website nicht automatisch veröffentlichen und nichts automatisch bei LG einreichen.

REVIEWER-TESTFAMILIE — VOM NUTZER AM 20.11.2026 BESTÄTIGT
- Login funktioniert. Testfamilie mit zwei Eltern (Dad, Mum) und zwei Kindern
  (Child 1, Child 2) ist eingerichtet; LG muss keine neue Familie anlegen.
- Beide Eltern-PINs sind eingerichtet. Keine PIN-Werte in diesen Dateien.
- Dad und Child 1 haben jeweils 1.000 Startpunkte; Kontostände ändern sich beim Testen.
- Aufgaben: Einkaufsliste, normale/automatisch genehmigte Aufgabe, Fotoaufgabe,
  zweimal tägliches Zähneputzen sowie ein zukünftiger Zahnarzttermin.
- Belohnungen: Ice Cream Trip (100), Movie night with snacks (200), New toy (300).
- Screenshots zeigen die Begleit-App, keine neue Prüfung auf einem LG-Fernseher.
- Zugangsdaten und beide Eltern-PINs trägt der Anbieter in geschützte LG-Felder ein.
- Praktische TV-Kopplung, PIN-Bedienung und Berechtigungen bleiben gesondert offen.

DATEIEN
- Self_Checklist_DRAFT.xlsx: die originale LG-Excelvorlage 5.0 mit Kommentaren.
  Beide Originalblätter, Formatierungen und eingebetteten Bestandteile bleiben erhalten.
  {na} klar nicht zutreffende Hauptprüfpunkte sind mit N/A begründet.
  {applicable} Hauptprüfpunkte bleiben offen; kein Prüffall wurde als Pass erfunden.
  Auch die 51 „Other Check Points“ benötigen die abschließende Anbieterprüfung.
- UX_Scenario_DRAFT.pptx / .ppt: ausgefüllte Arbeitskopie der LG-Vorlage 4.3,
  mit konkreten TV-Abläufen statt LG-Beispielinhalten.
  Das alte .ppt-Original wurde für die Bearbeitung konvertiert.
  Alle 25 neu bereitgestellten TV-Fotos sind eingearbeitet und als Fotos gekennzeichnet.
  Punkt 1 steht zusammenhängend auf Seiten 6–10: aktuelle HEIC-Fotos IMG_3256–3260.
  Namen, Kopplungscode und private Fotobelege sind mit deckenden Flächen geschwärzt.
  EXIF-Metadaten sind entfernt; keine unveränderten Originalbilder sind eingebettet.
  Die sechs vereinbarten Bildgruppen sind vollständig abgedeckt.
  Skin-Details stehen links im Raster; Belohnungserfüllung bestätigt nur ein Elternteil.
  Startseiten-Schnellzugriffe und Fernbedienungs-Farbtasten sind erklärt:
  Rot = Aufgaben, Grün = Belohnungen, Gelb = Familienziele, Blau = Character Skins.
- UX_Scenario_DRAFT.pdf: Lese-/Kontrollfassung; kein Ersatz für das verlangte Editierformat.

BESTÄTIGTE GERÄTEDATEN ({DEVICE['confirmation_date']})
- Gerätename: {DEVICE['tv_name_shown']} (Foto IMG_3285).
- Bildschirmgröße: {DEVICE['screen_size_inches']} Zoll, vom Nutzer bestätigt.
- Firmware: {DEVICE['firmware']} (Foto IMG_3286; keine webOS-Versionsnummer).
- Installierte App: {DEVICE['installed_app_version']}, ausdrücklich vom Nutzer bestätigt.
  Die App-Version ist auf den Einstellungsfotos nicht sichtbar.
- Das Datum gilt für diese Bestätigung, nicht automatisch für jeden Funktionstest.

WAS NOCH FEHLT
1. Vollständige Modellkennung vom Typenschild und genaue webOS-Version
   sowie tatsächliche Ergebnisse/Datum der einzelnen Funktionstests.
2. Zuordnung der UX-Fotos zur final einzureichenden Fassung bestätigen.
   Fotoempfang und Versionsbestätigung sind kein pauschaler Testnachweis.
3. Reale Tests mit normaler Fernbedienung und Magic Remote, Back/Home, Neustart,
   Netzwerkunterbrechung, Sprache, Bestätigen/Abbrechen und Abmeldung.
4. Testfamilie ist eingerichtet; Login, zwei Eltern-PINs und Startguthaben
   sind vom Nutzer bestätigt (siehe oben). Noch zu prüfen sind praktische
   TV-Kopplung, Berechtigungsumfang und Eltern-PIN-Bedienung am Fernseher.
   Keine Kontokennung oder Zugangsdaten hier gespeichert.
   Zugangsdaten/PIN nur über die vorgesehenen sicheren LG-Felder bereitstellen.
   Keine privaten Haushaltskonten verwenden; keine Geheimnisse in diese Dateien schreiben.
5. Anbieterart: Individual Seller / Privatperson, vom Nutzer festgelegt.
   Registrierung sowie rechtlicher Anbietername/Kontakt direkt bei LG prüfen.
   Länderziel: weltweit, in allen für diese App bei LG auswählbaren Ländern.
   Tatsächliche Auswahl, regionale Anforderungen und Verfügbarkeit noch prüfen.
   Kategorie: Life, vom Nutzer festgelegt; endgültige Auswahl bei LG prüfen.
   Veröffentlichungsrechte für alle Inhalte: vom Nutzer ausdrücklich bestätigt,
   keine unabhängige Lizenz- oder Markenprüfung. Nachweise aufbewahren.
   Altersfreigabe und gesonderte Namens-/Markenkonfliktprüfung bleiben offen.
   Punkte gegen familieninterne Belohnungen nicht unbesehen als N/A für LG-Richtlinien werten.
6. Finale Store-Bilder gemäß den beim Upload angezeigten Anforderungen.
   Das schräge TV-Foto ist Dokumentationsmaterial, kein garantierter Store-Screenshot.

ERGEBNISSE VERVOLLSTÄNDIGEN
Gemeinsame Serverlogik und TV-Integration getrennt bewerten:
- Vorhandene Web-/App-Tests für dieselben Aufgaben-/Punkteregeln mit Quelle
  und Geltungsbereich übernehmen, nicht als am TV getestet ausgeben.
- Nicht jede Wiederholungs-, Team- und Berechnungsvariante am TV wiederholen.
  Am TV stehen Bedienung, ausgelöste Aktion, Anzeige und Plattformverhalten im Fokus.
- Der bestätigte Aufgabenablauf mit exakt +10 und Erhalt nach erneutem App-Start
  belegt die grundlegende TV-Integration, nicht automatisch jede Variante.
- Ohne konkreten Testnachweis bleibt ein Fall ungeprüft. Diese Scope-Änderung
  setzt keine zusätzlichen Ergebnisse auf Pass und begründet kein N/A.
In Blatt „Self-Checklist_Input Required“ stehen Ergebnisse in N und Kommentare in O.
In „Other Check Points“ stehen Ergebnisse in G und Kommentare in H.
Leere Ergebniszellen bedeuten OFFEN, nicht bestanden und auch nicht N/A.
Offene Ergebnis- und Kommentarzellen sind zusätzlich hellgelb hervorgehoben.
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
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ux-only", action="store_true", help="Update UX presentation without changing checklist outputs.")
    parser.add_argument("--output-dir", type=Path, help="Separate output folder; existing deliverables remain untouched.")
    args = parser.parse_args()
    if args.output_dir:
        OUT = args.output_dir.resolve()
        OUT.mkdir(parents=True, exist_ok=True)
    evidence.prepare_photos(OUT)
    if not args.ux_only:
        checklist, report = prepare_checklist()
    deck = prepare_presentation()
    print(deck)
    if not args.ux_only:
        readme(report)
        print(checklist)
        print(f"Checklist rows: {len(report)}; N/A: {sum(r['result'] == 'N/A' for r in report)}; Pass: 0")
