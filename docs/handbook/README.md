# Deutsches Familienhandbuch

Die bestehende Anleitung wird in `handbuch.de.md` gezielt ergänzt, nicht neu
aufgebaut. `generate_pdf.py` erstellt die ergänzte Ausgabe:

```sh
python docs/handbook/generate_pdf.py
python -m unittest discover -s docs/handbook -p 'test_*.py'
```

Ausgabe: `generated-artifacts/handbook/Little-Champs-Familienhandbuch-DE-Legacy-Finale.pdf`.
Die vorhandene `Little-Champs-Familienhandbuch-DE.pdf` wird nicht überschrieben.
PDFs, Browserprofile und Kontrollbilder bleiben im ignorierten
`generated-artifacts/`-Verzeichnis, nicht in Git oder im Deployment.
Die ursprüngliche Handbuchquelle bleibt in der Versionsgeschichte erhalten.

## Abbildungen zum Legacy-Finale

```sh
node docs/handbook/capture_finale.mjs
```

Der Einmalprozess verwendet die aktuellen Originalkomponenten und deutschen
Übersetzungen aus `artifacts/little-champs`. Er startet einen lokalen,
isolierten Vite-Prozess auf Port 5199 und beendet ihn anschließend.
Die Fixtures ersetzen ausschließlich für diesen Prozess die Finale-Hooks.
Es werden **keine Anmeldungen, Familiendaten, Datenbankzugriffe oder
API-Schreiboperationen** verwendet. Mila, Datum und Hauptpreis sind synthetisch.
Das Profil verwendet einen Buchstaben statt eines echten Fotos.

Chromium nimmt fünf Komponentenansichten auf. Ein Zuschnitt entfernt nur
leere Ränder; die Oberfläche wird nicht nachgezeichnet oder retuschiert.
Die beschrifteten Ausschnitte liegen unter `images/legacy-finale/`;
das Profilbild ist ausdrücklich als Komponentendetail gekennzeichnet.
Bei Layoutänderungen Zuschnitte kontrollieren, bevor die PDF neu erzeugt wird.
Die Bilder dokumentieren den Arbeitsstand, nicht die Verfügbarkeit eines
veröffentlichten App- oder TV-Builds.

Voraussetzungen sind die vorhandenen Workspace-Abhängigkeiten, Chromium,
Python mit PyMuPDF (PDF) und Pillow (Bildzuschnitt).
