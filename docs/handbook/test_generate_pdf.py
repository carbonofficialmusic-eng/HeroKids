"""Cheap document checks; no browser, database or application mutations."""
import hashlib
import re
import unittest
import unicodedata

import pymupdf as fitz

from generate_pdf import OUTPUT, ROOT, SOURCE, markdown


class HandbookTests(unittest.TestCase):
    def test_all_chapters_remain(self):
        source = SOURCE.read_text()
        self.assertEqual(
            re.findall(r"(?m)^# (\d{2}) · ", source),
            [f"{i:02d}" for i in range(1, 23)],
        )

    def test_screenshots_are_embedded_not_markdown_text(self):
        rendered = markdown(SOURCE.read_text())
        self.assertEqual(rendered.count("<img "), 5)
        self.assertNotIn("![", rendered)
        for image in re.findall(r'<img src="([^"]+)"', rendered):
            self.assertTrue((SOURCE.parent / image).is_file())

    def test_new_pdf_has_images_rules_and_navigation(self):
        self.assertTrue(OUTPUT.is_file(), "Generate the PDF before running validation")
        with fitz.open(OUTPUT) as doc:
            text = re.sub(r"\s+", " ", unicodedata.normalize("NFKC", " ".join(page.get_text() for page in doc)))
            for phrase in [
                "Winner-Modus", "Juhuuu!", "geräteübergreifend",
                "zwölf unterschiedlichen", "nicht rückwirkend",
                "140 Zeichen", "keine neue Runde", "Profilmedaille",
                "auch Eltern", "Bestenliste bleibt davon unberührt",
            ]:
                self.assertTrue(phrase in text, f"Missing PDF content: {phrase}")
            self.assertEqual(sum(len(page.get_images()) for page in doc), 5)
            outline = doc.get_toc()
            self.assertEqual(len(outline), 23)  # Contents + original 22 chapters.
            links = doc[1].get_links()
            self.assertEqual(len(links), 22)
            self.assertEqual([link["page"] + 1 for link in links], [row[2] for row in outline[1:]])
            for page in doc:
                for block in page.get_text("blocks"):
                    self.assertGreaterEqual(block[1], 0)
                    self.assertLessEqual(block[3], page.rect.height)

    def test_original_pdf_was_preserved(self):
        original = ROOT / "generated-artifacts/handbook/Little-Champs-Familienhandbuch-DE.pdf"
        # Baseline taken before the targeted extension; don't regenerate it.
        if not original.exists():
            self.skipTest("Original local PDF is not available in this checkout")
        self.assertNotEqual(original, OUTPUT)
        self.assertEqual(
            hashlib.sha256(original.read_bytes()).hexdigest(),
            "ee3d8d240c34779fb57e49ea512941197827f94debb3b1412b2ef427a5209d93",
        )


if __name__ == "__main__":
    unittest.main()
