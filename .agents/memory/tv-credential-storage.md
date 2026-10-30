---
name: Verschlüsselte TV-Anmeldung
description: Bestätigte Wahl dauerhafter Software-Verschlüsselung für das webOS-5-Ziel und Grenzen der Sicherheitszusage.
---

Die TV-Anmeldung soll dauerhaft erhalten bleiben und verschlüsselt gespeichert werden; keine routinemäßige erneute Handy-Freigabe nach jedem App-Start.

**Why:** Der Nutzer wählte ausdrücklich „Verschlüsselt dauerhaft speichern“, nachdem der Komfortverlust einer nur im Arbeitsspeicher gehaltenen Anmeldung erläutert wurde.

**How to apply:** Bestehende Kopplungen bei Umstellungen erhalten. Bisherige Klartext-Zugangsdaten erst nach erfolgreich gespeicherter und wieder entschlüsselter Migration löschen. Bei nicht unterstütztem oder defektem Speicher keinen stillen Klartext-Fallback und keinen automatischen Datenreset einbauen.

Software-Verschlüsselung auf webOS 5 ist keine Zusage hardwaregeschützter Schlüssel oder einer bereits bestandenen LG-Prüfung.

**Why:** LG dokumentiert Keymanager3 erst ab webOS 24. Der Nutzer akzeptierte die Software-Lösung für das bestehende webOS-5-Ziel unter dem ausdrücklich erläuterten Vorbehalt echter Gerätetests.

**How to apply:** Keine gemeinsamen, fest in die App eingebauten Schlüssel verwenden. Browserprüfungen und tatsächliche Geräteprüfung getrennt ausweisen; insbesondere Migration, Neustart und Abmeldung im lokal installierten Paket verifizieren.
