---
name: Minispiele-Produktplan
description: Freigegebene Produktregeln, Freischalt-Staffel, Kinderboard-Einbindung und Phasenplan für Little-Champs-Minispiele
---

Minispiele werden über bestehende Legacy-Sterne freigeschaltet, vergeben keine Aufgabenpunkte und bleiben über beide Einstiege im Kinderboard (kompakter Button neben dem Stern-Zähler + 3-Plätze-Box unter den Aufgaben) erreichbar.

**Why:** Der Nutzer hat den Plan schrittweise mit visueller Canvas-Vorschau abgestimmt, um die Punkte-Ökonomie sauber zu halten, das Kinderboard auch bei 10 Spielen übersichtlich zu belassen und 9 Sprachen ohne Reim-/Audio-Sonderaufwand zu bedienen.

**How to apply:**
- **Freischaltung:** 12 Spiele exakt passend zu den 48 Legacy-Sternen (`2, 4, 8, 12, 16, 20, 24, 28, 33, 38, 43, 48`). Sterne werden nie verbraucht; freigeschaltete Spiele bleiben dauerhaft spielbar.
- **Keine Aufgabenpunkte:** Spielen erzeugt keine Punkte im Punktekonto.
- **Admin-Feature-Flag (Rollout-Schutz):** Globaler Schalter `minigames_enabled` (Standard: AUS) im bestehenden Admin-Feature-Flags-Bereich (`/api/admin/feature-flags`), optional mit gezielter Freischaltung einzelner Test-Familien. Solange aus: nirgendwo sichtbar (kein Button, keine Box, kein Eltern-Schalter, Route leitet zurück).
- **Tarif & Steuerung:** Sobald per Admin-Flag aktiv, in allen Tarifen (inkl. Free) verfügbar, mit Eltern-Schalter in den Familieneinstellungen (Standard: An). Im Fokus-Modus ausgeblendet. Sichtbar für Kinder **und** Eltern (alle Familienmitglieder auf dem Aufgaben-Board); Einstellungstexte familienweit formulieren.
- **Board-Einbindung:** Kompakter Spiele-Button direkt neben dem Stern-Zähler plus kompakte Minispiele-Box mit konstant 3 Vorschau-Plätzen (sowohl im Kinderboard als auch im Elternboard); beide erscheinen erst ab dem ersten freigeschalteten Spiel (2 ⭐).
- **Stufenweise Enthüllung (? -Karten):** 4 3er-Stufen: Spiele 1–3 immer sichtbar; Spiele 4–6 ab 8 ⭐; Spiele 7–9 ab 20 ⭐; Spiele 10–12 ab 33 ⭐.
- **Finale (Spiele 11 & 12):** Spiel 11 = Helden-Sudoku (43 ⭐), Spiel 12 = Zahlen-Brücke (48 ⭐).
