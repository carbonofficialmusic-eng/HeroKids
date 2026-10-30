---
name: Punkteprüfung beim Belohnungsbeitritt
description: Geteilten Belohnungen nur mit ausreichendem Guthaben für den aktuellen Anteil beitreten.
---

Ein neues Mitglied darf einer geteilten Belohnung nur beitreten, wenn sein verfügbares Guthaben für seinen Anteil nach diesem Beitritt ausreicht.

**Why:** Der Nutzer verlangt die Fehlermeldung bereits beim Beitrittsversuch statt erst beim späteren Abschluss durch den ursprünglichen Käufer. Ein fehlendes Guthaben ist kein Verbindungsfehler.

**How to apply:** Besitzer, vorhandene Teilnehmer und neuen Teilnehmer gemeinsam in die exakte, deterministische Punkteaufteilung einbeziehen. Kosten nicht für alle pauschal aufrunden. Die Prüfung serverseitig mit dem Beitritt atomar durchführen, damit gleichzeitige Beitritte den Anteil nicht verfälschen. Fehlgeschlagene Versuche dürfen keinen Teilnehmer anlegen.

Die Punkte werden weiterhin erst beim Abschluss abgebucht. Dort bleibt die erneute Guthabenprüfung erforderlich.

**Why:** Der Nutzer hat eine frühere Prüfung verlangt, nicht eine vorgezogene Abbuchung oder eine neue Reservierungsfunktion. Guthaben kann zwischen Beitritt und Abschluss ausgegeben werden.

**How to apply:** Bestehende Teilnahmen nicht automatisch löschen oder rückwirkend umbuchen. Wiederholte Beitrittsanfragen bleiben idempotent; ein tatsächlich neuer Beitritt unterliegt der aktuellen Guthabenprüfung.
