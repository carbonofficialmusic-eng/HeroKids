---
name: Orval-Namenskollision bei Pfad und Query
description: Gleichnamige Validator- und Typ-Exporte bei kombinierten Pfad- und Query-Parametern.
---

Bei Operationen mit Pfad- und Query-Parametern nach der Generierung auch die gemeinsamen Exporte prüfen, nicht nur den Erfolg von Orval selbst.

**Why:** Die verwendete Generierung kann sowohl den Zod-Pfadvalidator als auch den TypeScript-Querytyp `<Operation>Params` nennen. Beide gelangen über Stern-Exporte in denselben Barrel; erst TypeScript meldet dann TS2308.

**How to apply:** Niemals generierte Dateien von Hand reparieren. Eine dauerhafte Lösung muss aus Spezifikation oder Generierung entstehen. Für unterschiedliche Dokumentaktionen sind getrennte Ansichts- und Download-Ressourcen eine einfache Möglichkeit ohne Query-Kollision; nicht pauschal alle Query-Parameter vermeiden.
