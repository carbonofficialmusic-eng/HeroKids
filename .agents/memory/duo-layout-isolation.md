---
name: Isolierte Duo-Layoutkorrekturen
description: Verbindlicher Gerätescope für Duo-Optimierungen und unabhängiges Testen ohne Änderung der gemeinsamen Web-Oberfläche.
---

Duo-Optimierungen müssen von den vorhandenen Layouts getrennt bleiben. Für die erste Korrektur wurde ausschließlich der eingeklappte Chat auf Eltern- und Kinderboard freigegeben; andere iPhones, iPads, Web, TV, Themes und Funktionen bleiben unverändert.

**Why:** Nach dem erfolgreichen Duo-Simulatorstart ragte die eingeklappte Chatleiste weit in die Ansicht hinein. Der Nutzer bat ausdrücklich um getrennte Optimierung und bestätigte „Ja, nur den Duo-Chat“.

**How to apply:** Nicht allein über Fensterbreite oder Größenklasse aktivieren. Die gemeinsame Online-Oberfläche lädt auch im Simulator von der Produktionsadresse; eine Änderung nur im lokalen Web-Quelltext erscheint dort ohne Veröffentlichung nicht. Für isolierte native Layouttests ist ein eng begrenzter, gerätegeprüfter Zusatz sinnvoll. Unbekannte Geräte behalten unverändert das bisherige Verhalten. DOM-abhängige Selektoren gegen beide aktuellen Chat-Markups absichern; tatsächliches Layout auf beiden Duo-Displays und nach Drehung bestätigen.

Der Nutzer bestätigte die isolierte native Korrektur mit „Chat ist viel besser jetzt!!“ und zeigte die schmale Lasche im Duo-Simulator. Das ist eine Bestätigung der gezeigten Ansicht, keine pauschale Abnahme aller Displays, Ausrichtungen oder Rollen. Eine danach ausdrücklich für alle Geräte beauftragte Korrektur, etwa die Platzierung des Legacy-Finales, ist nicht auf Duo zu begrenzen.
