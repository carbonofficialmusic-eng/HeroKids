---
name: Fokus für betreute Einrichtungen
description: Vom Nutzer gewünschter optionaler Family-Pro-Modus; Produktgrenzen und Schutz vorhandener Funktionen.
---

„Fokus“ ist als zusätzlicher Family-Pro-Erscheinungsmodus für Wohngruppen und betreute Einrichtungen gewünscht, wählbar über die Familieneinstellungen und ausdrücklich nicht Teil des Skin-Kartenspiels. Nach der ersten Web-Umsetzung hat der Nutzer die Erweiterung auf die bestehende iOS-App ausdrücklich beauftragt. Die Funktion ist standardmäßig OFF und ausschließlich Family Pro vorbehalten.

Der Modus gilt ausdrücklich auch für Kinderprofile und verlinkte Funktionsansichten, nicht nur für die Betreuungsübersicht. Ein ruhiger Kopfbereich über ansonsten unveränderten Spielkarten erfüllt die Anforderung nicht.

**Why:** Der Nutzer beanstandete nach der ersten Umsetzung sowohl den Abstimmungslink zum alten Skin als auch weiterhin spielerisch dargestellte Kinderprofile.

**How to apply:** Bei Fokus-Änderungen die tatsächlichen Zielseiten und beide Rollen prüfen; Aufgaben, Belohnungen, Rangliste und Navigation müssen als dieselbe Erscheinungswelt erkennbar sein.

**Why:** Nach der ursprünglichen Planungsanfrage konkretisierte der Nutzer: „ja den plan bitte umsetzen für web erstmal“, „diese funktion gibt es nur im Family Pro abo“, „beim wechseln in das neue Skin und zurück bleiben alle Daten erhalten“ und „Das Skin ist standardmäßig auf OFF gestellt“.

**How to apply:** Fokus für Web und die bestehende native iOS-App anbieten; Android und TV ohne ausdrücklichen Auftrag unverändert lassen. Ruhiges Petrol, helle Flächen, klare Symbole und Initialen statt Comicfiguren verwenden; Betreuung, Mitglieder und Gruppenziele als kontextgerechte Begriffe vorsehen. Figuren und Sammelkarten werden verborgen, nicht gelöscht. Aufgaben, Routinen, Fotobelege, Freigaben, Punkte, Belohnungen, Ziele, Abstimmungen, Termine, Chat und Einkaufslisten bleiben erhalten. Der Designwechsel ist rein darstellerisch und darf keine Daten zurücksetzen. Die gelieferte Studie ist visuelle Orientierung mit Beispieldaten, kein Beleg für zusätzliche Funktionen.

## Eigenständiges iOS-Design

Die native iOS-App soll Fokus als vollständige eigene Erscheinungswelt erhalten, nicht nur als verkleinerte Webansicht. Auch dort darf keine interne Navigation im aktiven Modus zu Spielseiten führen.

**Why:** Der Nutzer beauftragte: „Jetzt setze den Fokus Mode bitte auch für iOS um. Auch hier als vollständiges eigenes Design, ohne dass man auf Seiten des Spielmodus landet.“ Das mitgelieferte Layout zeigt einen ruhigen Mitgliederstart mit Punktebereich und fünf Zielen: Heute, Aufgaben, Belohnungen, Gruppe, Mehr.

**How to apply:** Beide Rollen, sämtliche Unterseiten und Menüs einbeziehen. Die bestehenden nativen Funktionen, Bezahlschranken und Berechtigungen erhalten. Die iOS-spezifische Gestaltung von Web-Fokus und ausgeschaltetem Spielmodus isolieren; Geräteprüfungen nicht durch Browser-Simulationen als erledigt darstellen.

## Darstellungsisolation

Neue Fokus-Oberflächen dürfen bestehende Light-Regeln nicht global ändern; die Modusgrenze muss auch gegenüber spezifischen Light-Ausnahmen wirksam bleiben.

**Why:** Fokus nutzt eine helle Darstellung, während ältere Light-Oberflächen absichtlich weiße Überschriften und eigene Farbregeln haben. Neue Elementklassen isolieren nicht automatisch: globale Root-Abstände und an Test-IDs gebundene Spiel-Regeln können auch neue iOS-Flächen verändern. Ein erfolgreicher Build beweist deshalb weder ausreichenden Kontrast noch die Wirksamkeit des Fokus-Designs.

**How to apply:** Bei neuen oder geänderten Fokus-Bereichen tatsächlich berechnete Schriftgrößen und Farben sowie die Navigationsposition auf kleinen Displays prüfen. Den Platz für die untere Navigation einschließlich Safe Area genau einmal reservieren; der Chat-Eingabebereich muss darüber erreichbar bleiben. Korrekturen ausschließlich innerhalb des aktiven Modus vornehmen.

## Replit-Vorschau auf dem iPhone

Die im Replit-Browser auf einem iPhone geöffnete Vorschau ist auch eine relevante mobile Webansicht, nicht automatisch die native Capacitor-iOS-Ansicht.

**Why:** Nach erfolgreicher nativer iOS-Simulation zeigte der Nutzer in Replit nur die Betreuungskopfzeile und eine scheinbar leere Seite. Die separate mobile Webdarstellung war damit nicht abgedeckt.

**How to apply:** Bei Fokus-Korrekturen auf dem iPhone beide Plattformpfade unterscheiden. Native Simulationen nicht als Nachweis für die mobile Browser-Vorschau darstellen; bei horizontal scrollenden Menüs zusätzlich die tatsächliche Position des Inhalts innerhalb der Bildschirmbreite prüfen.

## Kinderboard als ruhiger Tagesstart

Die freigegebene Kinderboard-Vorlage priorisiert offene Aufgaben; eingereichte und genehmigte Aufgaben sind zunächst eingeklappt. Punkte und Filter bleiben kompakt. Die Navigation gliedert sich in „Mein Tag“, „Aufgaben“, „Belohnungen“ und „Gemeinschaft“.

„Mein Tag“ zeigt Termine oberhalb der Aufgaben. Dort keine zusätzlichen Vorschauen für gemeinsame Ziele oder Belohnungen anzeigen; diese gehören ausschließlich in die vorhandenen Bereiche für Gemeinschaft beziehungsweise Belohnungen.

**Why:** Der Nutzer bezeichnete diese Vorschauen ausdrücklich als redundant, weil ihre Inhalte bereits über die eigenen Bereiche erreichbar sind.

**Why:** Der Nutzer möchte ausdrücklich mehr Ruhe und Platz auf der Startseite, ohne Funktionen zu verlieren.

**How to apply:** Chat und Abstimmungen unter „Gemeinschaft“ zugänglich halten, dort keinen zusätzlichen Kalender-Link anzeigen: Termine sind unter „Aufgaben“ erreichbar. Auf ausdrücklichen Nutzerwunsch gehört die Pinnwand nur noch unten in „Mein Tag“, nicht zusätzlich unter „Gemeinsam“. Eigene und geteilte Belohnungen gehören unter „Belohnungen“. Vorlagenwerte und Namen sind Beispiele; Aufgabenzustände und Punkte stammen unverändert aus den echten Mitgliedsdaten.

## Aufgaben ohne Wechsel zur Spielansicht

Auch die kompakten Fokus-Ansichten zeigen Mitglieder bei Multi-Aufgaben und geteilten Belohnungen sowie die segmentierten grünen Fortschritts-Badges bei Mehrfachaufgaben.

**Why:** Der Nutzer hat diese im ersten Fokus-Layout fehlenden Informationen ausdrücklich eingefordert; die ruhigere Darstellung darf die Zusammenarbeit und den Fortschritt nicht verstecken.

**How to apply:** Für Kinder und Betreuung die tatsächlichen Teilnehmer und ihren jeweiligen Fortschritt erhalten; die bestehende Begrenzung auf drei sichtbare Teilnehmer mit Aufklappen beachten.

Aufgaben müssen direkt auf beiden Fokus-Dashboards ausführbar sein. „Aufgaben verwalten“ und „Alle Aufgaben ansehen“ führen zu vollständigen aktuellen Aufgabenlisten im gleichen ruhigen Listenstil, nicht zum Spiel-Dashboard.

**Why:** Der Nutzer beanstandete ausdrücklich, dass Aufgabenlinks aus der neuen Betreuungssicht zurück zur Spielansicht führten und die vollständige Kinderliste noch Spielkarten zeigte.

**How to apply:** Bei jeder Aufgaben-Navigation Zielseite, Listenstil und echte Aktionen für Betreuung und Kinder prüfen. Normale Abgabe, Fotobelege und Einkaufslisten innerhalb von Fokus erhalten; Ausführungs- und Bearbeitungsrechte niemals durch die Darstellung erweitern.

## Vollständige Fokus-Navigation

Eltern- und Kinderboard sollen dieselben vier Hauptbereiche **„Mein Tag“, „Aufgaben“, „Belohnungen“, „Gemeinschaft“ mit den jeweiligen Seiteninhalten** besitzen. Die Elternfunktionen kommen zusätzlich dazu, nicht als abweichende Hauptstruktur.

**Why:** Der Nutzer hat ausdrücklich die Vereinheitlichung einschließlich der Inhalte freigegeben; allein gleiche Menübezeichnungen reichen nicht.

**How to apply:** Den Tagesaufbau mit Terminen, Aufgaben und zuletzt Pinnwand teilen. Freigaben, Anlegen/Bearbeiten/Löschen, Punktevergabe und Belohnungsverwaltung für Eltern erhalten, ohne Kinderrechte zu erweitern. Auf mobilem Web vier untere Navigationseinträge statt einer horizontal scrollenden Elternnavigation verwenden; nativ dieselben vier Hauptbereiche wie beim Kinderboard verwenden, ergänzt um den direkten Chat-Tab statt Mehr.

Im iOS-Fokus-Modus ersetzt bei Eltern und Kindern ein direkter Chat-Tab das bisherige Mehr-Menü. Der Chat bleibt zusätzlich unter Gemeinschaft erreichbar.

**Why:** Nach Prüfung der doppelten Zugänge hat der Nutzer ausdrücklich entschieden: „Statt more platzieren wir dort einfach den Chat.“

**How to apply:** Den fünften Tab direkt zum Chat führen; kein zusätzliches Mehr-Menü wieder einführen. Die übrigen Funktionen bleiben in ihren vorhandenen Hauptbereichen beziehungsweise Profil- und Einstellungsmenüs erreichbar.

Auf beiden Fokus-Boards steht das runde Profilbild ganz links vor „Little Champs“ und öffnet direkt das Bearbeitungsfenster des aktiven Profils. Das Hamburger-Menü steht ganz rechts; die Benachrichtigungsglocke bleibt davor.

**Why:** Der Nutzer wünscht denselben direkten Bearbeitungszugang bei Eltern und Kindern und hat die ursprüngliche Position rechts vom Menü ausdrücklich auf links vor dem Markennamen geändert.

**How to apply:** Auch auf Fokus-Unterseiten beibehalten. Das Hamburger-Menü bleibt separat; Profilbearbeitung darf weder Mitgliederwechsel noch Rollenänderungen ermöglichen.

Eigene hochgeladene Profilfotos sind im Fokus-Modus erlaubt und sollen am Profilbutton sowie im User Switch sichtbar sein; Initialen sind der Ersatz ohne eigenes Foto, nicht ein grundsätzlicher Fotoausschluss.

**Why:** Der Nutzer erwartet nach dem Speichern sein Foto auf dem Board und beim erneuten Öffnen der Profilbearbeitung. Die ruhige Fokus-Gestaltung soll Comic-Skins ausblenden, nicht persönliche Profilfotos.

**How to apply:** Die gespeicherte Fotoauswahl und Fotopräferenz berücksichtigen; ein fehlgeschlagener Upload darf nicht als erfolgreicher Profilwechsel behandelt werden.

Im Profil-Bearbeitungsfenster bleiben die letzten drei eigenen Profilfotos sichtbar und erneut auswählbar, auch in Fokus.

**Why:** Der Nutzer hat den fehlenden Fotoverlauf ausdrücklich als verlorene bestehende Funktion beanstandet. Die Ausblendung von Comic-Skins darf persönliche Fotovorschauen nicht verbergen.

**How to apply:** Fotoverlauf nicht mit Skin-Auswahlen verdrängen; Wiederverwendung aktiviert das eigene Foto und benötigt keinen erneuten Upload.

Die Erstellaktion heißt wie gewohnt **„+ Belohnung“** und ist grün, auch auf „Mein Tag“; nicht ausgeschrieben „Belohnung erstellen“ und nicht mit Geschenk-Symbol. „Punkte senden“ steht nicht auf „Mein Tag“. Auf der Belohnungsseite stehen „+ Belohnung“ und „Punkte senden“ nebeneinander unter der Überschrift.

**Why:** Der Nutzer hat die ausgeschriebene Beschriftung ausdrücklich korrigiert: Der Button soll „wie immer + Belohnung heißen“ und grün sein. Die Punktevergabe hat er der Belohnungsseite zugeordnet.

**How to apply:** Diese Platzierung bei späteren Anpassungen der Eltern-Schnellaktionen erhalten; die bestehenden Dialoge und Rechte bleiben gleich.

Auf der Eltern-Aufgabenseite stehen „+ Aufgabe“ und „Freigaben“ nebeneinander direkt unter „Alle Aufgaben“, ohne Kalender-Button und ohne den Erklärungstext innerhalb der Aufgabenkarte.

**Why:** Der Nutzer hat diese kompaktere Anordnung ausdrücklich anhand der mobilen Ansicht vorgegeben.

**How to apply:** Nur diese Karten-Kopfzeile vereinfachen; Kalenderseite, Aufgabenfilter und Aufgabenaktionen erhalten.

Die linke Fokus-Navigation im Elternprofil zeigt keine eigenen Einträge für Einkaufsliste, Mitglieder oder Bonus-Belohnungen. Einkaufslisten gehören unter Aufgaben & Routinen, Mitglieder unter Familieneinstellungen und Bonus-Belohnungen ins Profil-Dropdown.

**Why:** Der Nutzer hat diese drei zusätzlichen Einträge ausdrücklich als redundant bezeichnet und ihre vorhandenen Zugangswege vorgegeben.

**How to apply:** Diese Funktionen und ihre Fokus-Zielseiten erhalten, aber nicht wieder als eigene Punkte in der linken Elternnavigation ergänzen. Das ist keine Vorgabe zum Entfernen aus nativen Mehr-Menüs.

Im iOS-Fokus-Menü entfallen außerdem die eigenen Einträge für Abstimmungen und Termine. Die Mitgliederliste entfällt auch in der Fokus-Elternübersicht.

**Why:** Der Nutzer möchte Abstimmungen über Gruppenziele, Termine über Aufgaben beziehungsweise bei heutigen Terminen über „Mein Tag“ und Mitglieder über Familieneinstellungen erreichen.

**How to apply:** Nur die redundanten Menüeinträge und die Mitglieder-Übersichtskarte entfernen; die bestehenden eingebetteten Inhalte, Zielseiten und Mitgliederfunktionen erhalten. Die Menüänderung ist iOS-spezifisch, die Elternübersicht wird gemeinsam für Web und iOS verwendet.

Bei aktivem Fokus müssen **alle** internen Seiten und Rückwege im Fokus-Layout bleiben. Das gilt für Betreuung und Kinder, einschließlich Profilmenüs, Einstellungen, Benachrichtigungslinks, Direktaufrufen und alten Dashboard-Aliasen.

**Why:** Der Nutzer wiederholte nach zwei Teilkorrekturen ausdrücklich: „Bei Fokus sollen alle Seiten im Fokus Design sein. Kein Link soll auf die Spiel Seiten führen.“ Einzelne angepasste Startseiten oder übermalte Spiel-Unterseiten erfüllen diese Anforderung nicht.

**How to apply:** Fokus als durchgängige Darstellungs- und Navigationsgrenze behandeln. Alle erreichbaren Ziele und Rücklinks prüfen, echte Funktionsinhalte in Fokus einbetten und doppelte Spiel-Kopfzeilen oder Sammel-Navigation verhindern. Außerhalb von Fokus die bisherigen Ansichten unverändert lassen.

## Aufgabenstatus auf einen Blick

Offene, auf Genehmigung wartende und erledigte Aufgaben sollen im Fokus-Design schon auf den ersten Blick unterscheidbar sein, ausdrücklich dezent im bestehenden Stil.

**Why:** Der Nutzer wünscht eine bessere visuelle Unterscheidung, ohne den ruhigen Fokus-Charakter zu verlieren.

**How to apply:** Status nicht ausschließlich durch Farbe vermitteln; klare Beschriftungen und Symbole beibehalten. Die Darstellung in Eltern- und Kinderansichten konsistent halten, ohne Abschluss- oder Genehmigungsregeln zu ändern.
