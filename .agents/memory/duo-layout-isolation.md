---
name: Isolierte Duo-Layoutkorrekturen
description: Verbindlicher Gerätescope für Duo-Optimierungen und unabhängiges Testen ohne Änderung der gemeinsamen Web-Oberfläche.
---

Duo-Optimierungen müssen von den vorhandenen Layouts getrennt bleiben. Für die erste Korrektur wurde ausschließlich der eingeklappte Chat auf Eltern- und Kinderboard freigegeben; andere iPhones, iPads, Web, TV, Themes und Funktionen bleiben unverändert.

**Why:** Nach dem erfolgreichen Duo-Simulatorstart ragte die eingeklappte Chatleiste weit in die Ansicht hinein. Der Nutzer bat ausdrücklich um getrennte Optimierung und bestätigte „Ja, nur den Duo-Chat“.

**How to apply:** Nicht allein über Fensterbreite oder Größenklasse aktivieren. Die gemeinsame Online-Oberfläche lädt auch im Simulator von der Produktionsadresse; eine Änderung nur im lokalen Web-Quelltext erscheint dort ohne Veröffentlichung nicht. Für isolierte native Layouttests ist ein eng begrenzter, gerätegeprüfter Zusatz sinnvoll. Unbekannte Geräte behalten unverändert das bisherige Verhalten. DOM-abhängige Selektoren gegen beide aktuellen Chat-Markups absichern; tatsächliches Layout auf beiden Duo-Displays und nach Drehung bestätigen.

Der Nutzer bestätigte die isolierte native Korrektur mit „Chat ist viel besser jetzt!!“ und zeigte die schmale Lasche im Duo-Simulator. Das ist eine Bestätigung der gezeigten Ansicht, keine pauschale Abnahme aller Displays, Ausrichtungen oder Rollen. Eine danach ausdrücklich für alle Geräte beauftragte Korrektur, etwa die Platzierung des Legacy-Finales, ist nicht auf Duo zu begrenzen.

Für das aufgeklappte Duo wurde anschließend ausdrücklich ein kompakterer Kopfbereich mit Profil, Logo und Punkten, kompaktere Aktionen und darunter eine zweispaltige Inhaltsansicht mit einem gemeinsamen Seiten-Scroll freigegeben. Die zugeklappte Ansicht bleibt unverändert; andere Geräte und die vorhandenen Theme-Farben bleiben ebenfalls unverändert.

**Why:** Im großen Innendisplay nahm die bisherige Handy-Anordnung viel Höhe für Motiv und breite Aktionen ein, während Aufgaben erst weiter unten erschienen. Der Nutzer beauftragte die vorgeschlagene Anpassung ausdrücklich nur für den aufgeklappten Zustand.

**How to apply:** Weiterhin zuerst das native Duo-Modell prüfen. Die zusätzliche Innendisplay-Erkennung muss beide Ausrichtungen berücksichtigen und darf die Querformat-Ansicht des Außendisplays nicht allein wegen ihrer Breite umstellen. Keine getrennt scrollenden Spalten einführen.

Auf dem aufgeklappten Elternboard bleiben alle sechs Aktionsbuttons als Zweier-Raster innerhalb der linken Inhaltsspalte. Die rechte Inhaltsspalte beginnt bündig mit der ersten Buttonreihe; die Punkte bleiben rechts im oberen Profilbereich.

**Why:** Der Nutzer lehnte nach dem Simulator-Test das über beide Inhaltsspalten laufende Dreier-Raster ab: Die nach rechts versetzten Buttons überzeugten nicht; stattdessen soll die Pinnwand höher stehen.

**How to apply:** Buttonblock und Aufgaben links an denselben Spaltenkanten ausrichten. Die rechte Spalte neben Buttons und Aufgaben führen, nicht erst darunter. Kopfbereich und Kinderboard dadurch nicht umgestalten.

Beim Drehen des aufgeklappten Duo soll die Kopfzeile nicht um eine zusätzliche obere Safe-Area-Zeile wachsen. Uhr und native Statussymbole müssen weiterhin sichtbar und von den App-Bedienelementen getrennt bleiben.

**Why:** Der Nutzer zeigte im gedrehten Innendisplay einen vergrößerten oberen Leerbereich und sagte, diese Erweiterung werde beim Duo nicht benötigt.

**How to apply:** Ausschließlich die offenen Duo-Boards anpassen; Headerhöhe und zugehörigen Inhaltsabstand gemeinsam berücksichtigen. Den globalen iPhone-Safe-Area-Cache nicht überschreiben, damit Zuklappen, andere Seiten und andere Geräte ihre normalen Insets behalten.

Der Nutzer hat die getrennten Duo-Anpassungen nach den Simulator-Korrekturen insgesamt abgenommen: „ich glaube das wäre es dann mit Duo. sieht alles gut aus“.

**Why:** Die native, gerätebegrenzte Anpassung der gemeinsamen Online-Oberfläche wurde im Simulator als passend bestätigt.

**How to apply:** Diese Duo-Anordnung als freigegebenen Stand behandeln und nicht ungefragt weiter umgestalten. Die Abnahme ist kein Nachweis eines Tests auf physischer Duo-Hardware und keine Freigabe zum Veröffentlichen oder Auslösen von Cloud-Builds.
