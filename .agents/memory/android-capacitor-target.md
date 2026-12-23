---
name: Android-Ziel (Capacitor)
description: Android ist ein zweites natives Ziel derselben Web-App, kein eigenes Artefakt; Regeln für Plattformweichen, Push, Abos und Bundle-Größe.
---

- `isNativePlatform()` heißt iOS **oder** Android. iOS-WebView-Workarounds und Apple-Funktionen ausdrücklich eingrenzen.
  **Why:** die native Oberfläche kommt online von der Website; jede ungegatete Änderung trifft auch ausgelieferte iPhones.
- Abo-Schutz unterscheidet Apple, Google Play und Stripe anhand des RevenueCat-Stores.
- Native Projekte nicht in Replit baubar (kein Android-SDK); kopierte Web-Assets danach entfernen und Skin-Medien nie bündeln (Play- und Deployment-Größenlimit).
