---
name: Originale generierter App-Bilder
description: Warum Referenzsuche und Prüfsummen allein nicht ausreichen, um ungenutzte Bildentwürfe zu erkennen.
---

`generated_images` enthält Originalquellen aktueller Skin-Bilder, auch wenn ihre Dateinamen nicht mehr im App-Code auftauchen. Einige aktive Hintergrundbilder sind zugeschnittene oder bearbeitete Fassungen dieser Quellen.

**Why:** Bei der vorsichtigen Bereinigungsprüfung wurden tatsächlich verwendete Quellen erst im visuellen Vergleich mit den ausgelieferten Bildern erkannt. Weder fehlende Code-Verweise noch abweichende Datei-Prüfsummen beweisen, dass ein Original ungenutzt ist.

**How to apply:** Direkte Imports aller App-Oberflächen und Skripte prüfen, danach die produktiven Bilder inhaltlich einschließlich Zuschnitt vergleichen. Aktuelle Originalquellen und unklare Fälle behalten. Nur eindeutig abgelöste Studien, Varianten und reine Vorschau-Montagen als Löschkandidaten behandeln.
