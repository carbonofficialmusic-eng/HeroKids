---
name: Minispiele-Produktplan
description: Freigegebene Produktregeln, Freischalt-Staffel, Kinderboard-Einbindung und Phasenplan für Little-Champs-Minispiele
---

Minispiele werden über bestehende Legacy-Sterne freigeschaltet, vergeben keine Aufgabenpunkte und bleiben über beide Einstiege im Kinderboard (kompakter Button neben dem Stern-Zähler + 3-Plätze-Box unter den Aufgaben) erreichbar.

**Why:** Der Nutzer hat den Plan schrittweise mit visueller Canvas-Vorschau abgestimmt, um die Punkte-Ökonomie sauber zu halten, das Kinderboard auch bei 10 Spielen übersichtlich zu belassen und 9 Sprachen ohne Reim-/Audio-Sonderaufwand zu bedienen.

**How to apply:**
- **Freischaltung:** Spiel 1 ab 1 Stern, danach alle 3 Sterne (`1, 4, 7, 10, 13, 16, 19, 22, 25, 28`). Sterne werden nie verbraucht; freigeschaltete Spiele bleiben dauerhaft spielbar.
- **Keine Aufgabenpunkte:** Spielen erzeugt keine Punkte im Punktekonto.
- **Admin-Feature-Flag (Rollout-Schutz):** Globaler Schalter `minigames_enabled` (Standard: AUS) im bestehenden Admin-Feature-Flags-Bereich (`/api/admin/feature-flags`), optional mit gezielter Freischaltung einzelner Test-Familien. Solange aus: nirgendwo sichtbar (kein Button, keine Box, kein Eltern-Schalter, Route leitet zurück).
- **Tarif & Steuerung:** Sobald per Admin-Flag aktiv, in allen Tarifen (inkl. Free) verfügbar, mit Eltern-Schalter in den Familieneinstellungen (Standard: An). Im Fokus-Modus ausgeblendet. Sichtbar für Kinder **und** Eltern (alle Familienmitglieder auf dem Aufgaben-Board); Einstellungstexte familienweit formulieren.
- **Kinderboard-Einbindung:** Kompakter Spiele-Button direkt neben dem Stern-Zähler plus kompakte Minispiele-Box mit konstant 3 Vorschau-Plätzen: solange Spiele gesperrt sind die 2 zuletzt freigeschalteten + das nächste gesperrte Spiel mit Stern-Fortschritt; wenn alle verfügbaren frei sind alle 3 (MVP) bzw. die 3 zuletzt gespielten als Schnellstart (bei 10 Spielen). Tipp öffnet die volle Übersicht.
- **MVP (Phase 1):** Nur die 3 fertigen Spiele sichtbar – 1. Was fehlt? (1 ⭐), 2. Mach die Reihe weiter (4 ⭐), 3. Genau genug (7 ⭐) – jeweils mit 5-Aufgaben-Runden, 3 Schwierigkeitsstufen (Leicht/Mittel/Knifflig) und kleinen, dezenten Mikro-Animationen (`prefers-reduced-motion` beachten).
- **Spiel 5:** Statt Reimdetektiv ein sprachneutrales visuelles Merkspiel („Leuchtfolge merken“).
- **Stufenweise Enthüllung (? -Karten):** Spiele 1–3 sind immer sichtbar; Spiele 4–6 erscheinen als unaufgedeckte Fragezeichen-Karten bis Spiel 1–3 freigespielt sind (7 ⭐); Spiele 7–10 erscheinen als Fragezeichen-Karten bis Spiel 4–6 freigespielt sind (16 ⭐).
