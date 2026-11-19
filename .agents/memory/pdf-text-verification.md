---
name: PDF-Inhaltsprüfung
description: Verlässliche Textvergleiche bei der Prüfung des generierten Familienhandbuchs.
---

Vor automatisierten Inhaltsvergleichen den aus der PDF extrahierten Text mit Unicode-NFKC und vereinheitlichten Leerzeichen normalisieren; die gerenderten Seiten zusätzlich visuell prüfen.

**Why:** Die PDF-Schrift kann „fi“ als typografische Ligatur ausgeben. Dadurch kann eine vorhandene Überschrift beim direkten Zeichenvergleich fälschlich als fehlend gelten. Bloßes Vereinheitlichen von Zeilenumbrüchen reicht nicht.

**How to apply:** Bei der Prüfung generierter Handbuch-Ausgaben Textnormalisierung und visuelle Layoutkontrolle getrennt einsetzen. Nicht den korrekten Anleitungstext ändern, nur um einen Extraktionsvergleich zu erfüllen.
