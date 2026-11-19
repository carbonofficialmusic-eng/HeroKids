"""Build the German handbook using the workspace's existing PyMuPDF install."""
from __future__ import annotations

import html
import re
from pathlib import Path

import pymupdf as fitz

ROOT = Path(__file__).resolve().parents[2]
SOURCE = Path(__file__).with_name("handbuch.de.md")
OUTPUT = ROOT / "generated-artifacts/handbook/Little-Champs-Familienhandbuch-DE-Legacy-Finale.pdf"
SANS = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
NAVY = (0.07, 0.15, 0.23)
TEAL = (0.0, 0.40, 0.43)
MUTED = (0.37, 0.43, 0.48)
PAGE = fitz.Rect(0, 0, 595.276, 841.89)
BODY = fitz.Rect(46, 62, 549.276, 786)

CSS = """
body { font-family: sans-serif; font-size: 10pt; line-height: 1.43; color: #233544; }
h1 { font-size: 23pt; line-height: 1.15; color: #123846; margin: 0 0 18pt; page-break-after: avoid; }
h2 { font-size: 13pt; line-height: 1.2; color: #00676d; margin: 16pt 0 7pt; page-break-after: avoid; }
h3 { font-size: 10.5pt; color: #123846; margin: 13pt 0 5pt; page-break-after: avoid; }
p { margin: 0 0 8pt; }
ul, ol { margin: 3pt 0 10pt; padding-left: 19pt; }
li { margin-bottom: 5pt; }
table { border-collapse: collapse; width: 100%; margin: 8pt 0 12pt; font-size: 9pt; }
td, th { border: 0.5pt solid #d2e0e2; padding: 6pt; text-align: left; vertical-align: top; }
/* MuPDF repeats colored table-header backgrounds on subsequent pages even
   after the table ends. Bold, unfilled headers avoid those stray bands. */
th { color: #123846; font-weight: bold; }
blockquote { margin: 12pt 0; padding: 10pt 12pt; background-color: #eef5f4; border-left: 3pt solid #00838a; }
blockquote p { margin: 0; }
code { font-family: monospace; font-size: 8pt; }
a { color: #00676d; }
.figure { page-break-inside: avoid; margin: 12pt 0; text-align: center; }
.caption { font-size: 8pt; line-height: 1.3; color: #526773; margin: 5pt 0 0; }
"""


def inline(text: str) -> str:
    text = html.escape(text.replace("\u00ad", ""))
    text = re.sub(r"`([^`]+)`", r"<code>\1</code>", text)
    text = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", text)
    return text


def markdown(text: str) -> str:
    lines = text.splitlines()
    out: list[str] = []
    index = 0
    while index < len(lines):
        line = lines[index].strip()
        if not line:
            index += 1
            continue
        image = re.fullmatch(r"!\[([^]]+)\]\(([^)]+)\)", line)
        if image:
            asset = SOURCE.parent / image[2]
            if not asset.is_file():
                raise FileNotFoundError(asset)
            # Explicit dimensions keep screenshots readable without filling an
            # entire page. The medal is a compact detail, not a full screen.
            pix = fitz.Pixmap(asset)
            width = 110 if asset.stem == "medal" else 320
            height = width * pix.height / pix.width
            out.append(
                f'<div class="figure"><img src="{html.escape(image[2], quote=True)}" '
                f'style="width:{width}pt;height:{height:.2f}pt">'
                f'<p class="caption">{inline(image[1])}</p></div>'
            )
            index += 1
            continue
        heading = re.match(r"^(#{1,3}) (.+)$", line)
        if heading:
            level = len(heading[1])
            out.append(f"<h{level}>{inline(heading[2])}</h{level}>")
            index += 1
            continue
        if line.startswith("|"):
            rows = []
            while index < len(lines) and lines[index].strip().startswith("|"):
                cells = [c.strip() for c in lines[index].strip().strip("|").split("|")]
                if not all(re.fullmatch(r"[:\-\s]+", c) for c in cells):
                    rows.append(cells)
                index += 1
            out.append("<table>")
            for n, cells in enumerate(rows):
                tag = "th" if n == 0 else "td"
                out.append("<tr>" + "".join(f"<{tag}>{inline(c)}</{tag}>" for c in cells) + "</tr>")
            out.append("</table>")
            continue
        if line.startswith("> "):
            out.append(f"<blockquote><p>{inline(line[2:])}</p></blockquote>")
            index += 1
            continue
        ordered = bool(re.match(r"^\d+\. ", line))
        if ordered or line.startswith("- "):
            tag = "ol" if ordered else "ul"
            out.append(f"<{tag}>")
            pattern = r"^\d+\. " if ordered else r"^- "
            while index < len(lines) and re.match(pattern, lines[index].strip()):
                item = re.sub(pattern, "", lines[index].strip())
                out.append(f"<li>{inline(item)}</li>")
                index += 1
            out.append(f"</{tag}>")
            continue
        paragraph = []
        while index < len(lines) and lines[index].strip():
            current = lines[index].strip()
            if current.startswith(("#", "|", "> ", "- ")) or re.match(r"^\d+\. ", current):
                break
            paragraph.append(current)
            index += 1
        out.append("<p>" + inline(" ".join(paragraph)) + "</p>")
    return "<html><body>" + "\n".join(out) + "</body></html>"


def font(page: fitz.Page) -> None:
    page.insert_font(fontname="Guide", fontfile=SANS)
    page.insert_font(fontname="GuideBold", fontfile=BOLD)


def text(page: fitz.Page, x: float, y: float, value: str, size=10, bold=False, color=NAVY) -> None:
    page.insert_text((x, y), value, fontname="GuideBold" if bold else "Guide", fontsize=size, color=color)


def chapter_pdf(source: str) -> fitz.Document:
    def rectfn(_number, _filled):
        return PAGE, BODY, None

    rendered = markdown(source)
    heading_tags = {
        re.sub(r"\s+", " ", title): f"<h{len(marks)}>{inline(title)}</h{len(marks)}>"
        for marks, title in re.findall(r"(?m)^(#{2,3}) (.+)$", source)
    }
    # MuPDF honors explicit breaks but does not reliably keep headings with
    # their following paragraph. Move any isolated end-of-page heading.
    for _ in range(8):
        story = fitz.Story(html=rendered, user_css=CSS, archive=fitz.Archive(str(SOURCE.parent)))
        result = story.write_with_links(rectfn)
        isolated = []
        for page in result:
            blocks = [b for b in page.get_text("blocks") if b[1] >= BODY.y0 - 1]
            if blocks:
                last = re.sub(r"\s+", " ", blocks[-1][4]).strip()
                tag = heading_tags.get(last)
                if tag and tag in rendered:
                    isolated.append(tag)
        if not isolated:
            return result
        result.close()
        for tag in isolated:
            rendered = rendered.replace(tag, tag.replace(">", ' style="page-break-before: always">', 1), 1)
    raise RuntimeError("Unable to lay out chapter without an isolated heading")


def main() -> None:
    source = SOURCE.read_text()
    parts = re.split(r"(?m)(?=^# \d{2} · )", source)
    intro, chapters = parts[0], parts[1:]
    doc = fitz.open()
    cover = doc.new_page(width=PAGE.width, height=PAGE.height)
    font(cover)
    cover.draw_rect(fitz.Rect(0, 0, PAGE.width, 15), color=None, fill=TEAL)
    cover.draw_rect(fitz.Rect(46, 104, 112, 112), color=None, fill=(0.96, 0.64, 0.16))
    text(cover, 46, 164, "Little Champs", 35, True)
    text(cover, 46, 215, "Das Familienhandbuch", 25, True, TEAL)
    for n, value in enumerate([
        "Kinderboard und Elternboard",
        "Alle Menüs und Einstellungen",
        "Familien-TV und Google Kalender",
    ]):
        text(cover, 48, 276 + 29 * n, value, 14)
    cover.draw_rect(fitz.Rect(46, 398, 549, 587), color=None, fill=(0.93, 0.97, 0.96))
    cover.insert_textbox(
        fitz.Rect(64, 418, 530, 577),
        "Schritt für Schritt durch den Familienalltag\n\n"
        "Mit verständlichen Abläufen, Beispielen, Sicherheits-\n"
        "hinweisen und Lösungen für häufige Fragen.\n\n"
        "Für Eltern und zum gemeinsamen Lesen mit Kindern.",
        fontname="Guide", fontsize=12, lineheight=1.55, color=NAVY,
    )
    text(cover, 46, 660, "Aktualisiert: Familieneinstieg & Legacy-Finale", 12, True, TEAL)
    text(cover, 46, 690, "DEUTSCHE AUSGABE", 9, True, TEAL)
    text(cover, 46, 715, "Stand: 20. November 2026", 11)
    cover.insert_textbox(
        fitz.Rect(46, 737, 549, 795),
        "Beschreibt den bei der Erstellung vorhandenen Funktionsstand. "
        "Verfügbarkeit und Darstellung können je nach veröffentlichtem App-Stand, "
        "Gerät, Anmeldung und Familienpaket abweichen.",
        fontname="Guide", fontsize=8.5, color=MUTED,
    )
    contents = doc.new_page(width=PAGE.width, height=PAGE.height)
    font(contents)
    text(contents, 46, 88, "Inhalt", 27, True, TEAL)
    text(contents, 46, 115, "Kapitel anklicken oder die PDF-Lesezeichen verwenden.", 10, color=MUTED)
    entries = []
    for chapter in chapters:
        title = chapter.splitlines()[0][2:]
        start = doc.page_count
        section = chapter_pdf(chapter)
        doc.insert_pdf(section)
        entries.append((title, start))
        section.close()
    contents = doc[1]
    for number, (title, start) in enumerate(entries):
        y = 154 + number * 26.5
        text(contents, 46, y, title, 9.2)
        value = str(start + 1)
        width = fitz.get_text_length(value, fontsize=9.5)
        text(contents, 544 - width, y, value, 9.5, True, TEAL)
        contents.draw_line((46, y + 8), (549, y + 8), color=(0.88, 0.92, 0.92), width=0.4)
        contents.insert_link({"kind": fitz.LINK_GOTO, "from": fitz.Rect(43, y - 13, 552, y + 9), "page": start})
    outline = [[1, "Inhalt", 2]]
    outline += [[1, title, page + 1] for title, page in entries]
    doc.set_toc(outline)
    doc.set_metadata({
        "title": "Little Champs – Das Familienhandbuch",
        "author": "Little Champs",
        "subject": "Chronologischer Familieneinstieg, Paketauswahl und Legacy-Finale; Kinderboard, Elternboard, Einstellungen, TV und Google Kalender",
        "keywords": "Little Champs, Handbuch, Familie, Kinderboard, Elternboard, Google Kalender, LG TV",
    })
    doc.xref_set_key(doc.pdf_catalog(), "Lang", "(de-DE)")
    for page_number in range(1, doc.page_count):
        page = doc[page_number]
        font(page)
        current = next((title for title, start in reversed(entries) if start <= page_number), "Inhalt")
        text(page, 46, 35, "LITTLE CHAMPS", 8, True, TEAL)
        text(page, 180, 35, current[:71], 7.2, color=MUTED)
        page.draw_line((46, 44), (549, 44), color=(0.8, 0.87, 0.87), width=0.6)
        page.draw_line((46, 801), (549, 801), color=(0.8, 0.87, 0.87), width=0.6)
        text(page, 46, 820, "Familienhandbuch · Deutsch · 20.11.2026", 7.5, color=MUTED)
        text(page, 474, 820, f"{page_number + 1} / {doc.page_count}", 8, color=MUTED)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    doc.save(OUTPUT, garbage=4, deflate=True)
    print(f"Created {OUTPUT.relative_to(ROOT)}: {doc.page_count} pages; {len(entries)} chapters")
    for title, page in entries:
        print(f"  {page + 1:2d}  {title}")
    # Keep a compact visual QA sheet beside the generated PDF.
    for page_number in [0, 1, entries[7][1], entries[17][1], entries[18][1], doc.page_count - 1]:
        page = doc[page_number]
        page.get_pixmap(matrix=fitz.Matrix(1, 1), alpha=False).save(OUTPUT.parent / f"page-{page_number + 1:02d}.png")
    doc.close()


if __name__ == "__main__":
    main()
