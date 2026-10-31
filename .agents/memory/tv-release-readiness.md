---
name: TV-Release und Einreichungsbereitschaft
description: Produktion, Paketbau und echte LG-Freigabe nicht gleichsetzen.
---

Ein erfolgreich gebautes, auf Produktion gerichtetes TV-Paket ist noch nicht bereit für die LG-Prüfung. Die veröffentlichte Website allein beweist nicht, dass die benötigten Familien-TV-Funktionen bereits veröffentlicht sind.

**Why:** Bei der Release-Vorbereitung lief die öffentliche Haupt-App, während die neue Familien-TV-Schnittstelle noch nicht verfügbar war. Eine Installation hätte deshalb trotz gültigem Paket keine neue Familienkopplung ermöglichen können.

**How to apply:** Vor einer LG-Einreichung die tatsächlich veröffentlichten TV-Funktionen prüfen und die Kopplung am echten Gerät gegen Produktion bestätigen. In der Kommunikation Paketprüfung, Serververfügbarkeit, Gerätetest und LG-Freigabe getrennt benennen. Die Zustimmung zum Erstellen eines Release-Pakets ist keine Zustimmung zur Veröffentlichung der Website oder zur Einreichung bei LG.

Die vom Nutzer bereitgestellten TV-Fotos dienen der Vorbereitung der LG-Einreichung und der Dokumentation echter Gerätetests, nicht automatisch einem Redesign.

**Why:** Der Nutzer hat nach dem Foto-Upload ausdrücklich den gemeinsamen Zweck klargestellt: „wir wollen die App bei LG einreichen“.

**How to apply:** Bilder im Einreichungskontext bewerten. Fotos als tatsächliche Geräteansicht von sauberen Store-Abbildungen unterscheiden; aus einem Standbild keine vollständigen Funktionstests oder eine garantierte LG-Akzeptanz ableiten.

LG-QA-Unterlagen werden als bearbeitete Kopien der vom Nutzer bereitgestellten offiziellen Excel-/PowerPoint-Vorlagen vorbereitet, nicht als neu gestaltete Marketing-Präsentation.

**Why:** Der Nutzer hat die beiden Originale aus `documents_for_app_qa` bereitgestellt und ausdrücklich deren Vorbereitung bestätigt. Die Excel-Vorlage enthält eingebettete Bestandteile, die bei einem vollständigen Neuaufbau verloren gehen könnten.

**How to apply:** Originalstruktur und Vorlagenbestandteile erhalten. Reviewer-Texte auf Englisch; offene Nachweise ausdrücklich als Entwurf markieren. Leere Testergebnisfelder bedeuten ungeprüft; nur tatsächlich nicht angebotene Funktionen mit begründetem N/A versehen. Fotos mit privaten Profilnamen vor Einbettung sichtbar anonymisieren.

Legacy-Office-Konvertierung gilt erst nach erneutem Öffnen und visueller Kontrolle der exportierten Dateien als erfolgreich.

**Why:** Bei der alten LG-PowerPoint-Vorlage meldete der Konverter zunächst einen erfolgreichen Prozessabschluss, obwohl die nachbearbeitete Datei wegen Paket-Metadatenproblemen nicht geladen werden konnte.

**How to apply:** Nicht nur den Exitcode prüfen: erwartete Ausgabedateien, eindeutige ZIP-Teile und gerenderte Seiten kontrollieren. Dokumentierte Gerätebelege und Bilder nie allein wegen einer erfolgreichen Dateierzeugung als geprüft behandeln.

Die LG-Bilderliste muss die tatsächlich angebotenen TV-Abläufe dokumentieren, nicht zusätzliche Dialoge voraussetzen. Die Skin-Detailansicht links neben dem Kartenraster zählt als Detailansicht. Für die Belohnungserfüllung ist der Eltern-Dialog maßgeblich; keinen zusätzlichen Einlösen-Dialog aus der Kinder-Schatzkiste verlangen.

**Why:** Der Nutzer hat beide zusätzlichen Bildanforderungen korrigiert: Die Skin-Details waren bereits im Galeriefoto enthalten, und nur Eltern bestätigen, dass eine Belohnung erfüllt ist.

**How to apply:** Vor weiteren Bildanforderungen vorhandene Ansichten und Rollen prüfen. Eingebettete Detailbereiche anerkennen und keine Screenshots nicht existierender Dialoge anfordern.

Bei Testanleitungen die vom Nutzer genannten tatsächlichen Bedienelemente verwenden und Zurück vor einer Transaktion von einer späteren Stornierung mit Rückerstattung unterscheiden.

**Why:** In der Geräteprüfung wurde ein zusätzlicher „Abbrechen“-Button verlangt, obwohl der Nutzer für die Kaufbestätigung nur „Zurück“ und „Kauf bestätigen“ vorfand. Der zuvor gemeldete Rückfluss von Punkten gehörte zu einem bereits getätigten Kauf.

**How to apply:** Keine zusätzliche Abbruchaktion verlangen, wenn der vorhandene Zurück-Weg bereits bestätigt ist. Ergebnisse eng am beobachteten Ablauf dokumentieren; daraus keine separat nicht bestätigten numerischen Kontostände ableiten.

Den aktuellen Einstieg im LG-Bericht zusammenhängend als Willkommen → Kopplungscode → Familien-Startseite → Profilauswahl → Eltern-PIN zeigen und Fotos eindeutig zuordnen.

**Why:** Verstreute Einstiegsfotos wirkten für den Nutzer wie nicht verwendete aktuelle Bilder. Er hat den Plan bestätigt, die fünf Aufnahmen als zusammenhängenden Ablauf mit Fotonummern zu ordnen.

**How to apply:** Bei späteren Dokumentaktualisierungen diese Folge zusammenhalten; aktuelle Gerätefotos nicht durch alte Browseransichten ersetzen. Farbtasten-Zuordnung auf der Familien-Startseite mit erklären.

Die aktuelle Geräteprüfung erfolgt mit einer Tastenfernbedienung ohne Scrollrad; Magic-Remote-Zeiger und Scrollrad sind nicht als bestanden belegt.

**Why:** Am 2026-10-31 präzisierte der Nutzer „ich hab kein scrollrad - nur Tasten“, nachdem eine allgemeine Bestätigung irrtümlich als Zeigertest erfasst wurde.

**How to apply:** Bestätigte Tastenbedienung erhalten. Zeiger-/Radtests offen lassen, bis sie ausdrücklich mit geeigneter Hardware geprüft sind; fehlende Hardware rechtfertigt kein N/A.

Gemeinsame Aufgaben-/Punktelogik nicht für jede Variante erneut am TV abfragen. Vorhandene Web-/App-Testnachweise mit Quelle und Geltungsbereich übernehmen, wenn dieselbe Serverlogik und Anwendbarkeit feststehen; TV-Bedienung, ausgelöste Aktionen und Anzeige gesondert bewerten.

**Why:** Der Nutzer bestätigte die Trennung ausdrücklich, um die Geräteprüfung nicht durch wiederholte Prüfungen derselben gemeinsamen Berechnungen unnötig zu verlängern.

**How to apply:** Den bestätigten positiven TV-Aufgabenablauf als grundlegenden Integrationsnachweis verwenden. Weitere Gerätetests auf unterschiedliche TV-Interaktionen und Plattformrisiken konzentrieren. Die Scope-Vereinbarung selbst liefert keinen Testnachweis; keine pauschalen Pass-Ergebnisse und keine als Gerätetest umetikettierten Web-/App-Tests.

Das gewünschte LG-Veröffentlichungsgebiet für Little Champs TV ist weltweit, nicht nur der deutschsprachige Raum.

**Why:** Auf die Frage nach den gewünschten Ländern antwortete der Nutzer ausdrücklich „weltweit“.

**How to apply:** Alle für die App in der Seller Lounge auswählbaren Länder als Ziel vorbereiten; tatsächliche Auswahl, regionale Anforderungen und LG-Freigabe getrennt prüfen. Die Absicht ist keine bestätigte globale Verfügbarkeit.

Die gewünschte LG-Store-Kategorie ist Life.

**Why:** Der Nutzer hat Life als Kategorie für Little Champs TV ausdrücklich ausgewählt; Familienorganisation ist der Schwerpunkt.

**How to apply:** Life in Einreichungsentwürfen verwenden. Nicht ohne Rückfrage auf Education oder Game umstellen; die tatsächliche Auswahl im aktuellen LG-Formular bleibt zu bestätigen.
