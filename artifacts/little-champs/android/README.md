# Little Champs für Android

Die App lädt wie iOS die veröffentlichte Oberfläche von https://littlechamps.net.
**Vor jedem Gerätetest muss dieser Stand veröffentlicht sein** (App und API).

## Einmalig einrichten

1. **Firebase:** Projekt anlegen, Android-App mit Paketname `app.littlechamps.com` hinzufügen.
   - `google-services.json` nach `android/app/` legen.
   - Dienstkonto-Schlüssel (JSON) in Replit als Secret `FIREBASE_SERVICE_ACCOUNT_JSON` speichern.
2. **Play Console:** App mit Paketname `app.littlechamps.com` anlegen (später nicht änderbar).
   Vier Abos mit je einem Basistarif anlegen, IDs exakt:
   `com.herokids.family.monthly`, `com.herokids.family.yearly`,
   `com.herokids.familypro.monthly`, `com.herokids.familypro.yearly`.
3. **RevenueCat:** Play-Store-App im bestehenden Projekt ergänzen, die vier Produkte den
   Berechtigungen `family` bzw. `family_pro` zuordnen. Den öffentlichen Android-SDK-Key
   (`goog_…`) als Umgebungsvariable `VITE_REVENUECAT_ANDROID_KEY` eintragen, dann veröffentlichen.
4. **Google-Anmeldung:** läuft über die Website, keine eigene Android-Client-ID nötig.

## App-Datei bauen (auf einem Rechner mit Android Studio, nicht in Replit)

1. Im Projektordner `pnpm install`, dann in `artifacts/little-champs`: `pnpm run android:prepare`.
2. Upload-Schlüssel erzeugen und `android/keystore.properties` anlegen (beide nie committen):

       storeFile=upload.jks
       storePassword=…
       keyAlias=upload
       keyPassword=…

3. In Android Studio `android/` öffnen → Build → Generate Signed Bundle (`.aab`).
4. Für jede neue Store-Version `versionCode` in `android/app/build.gradle` erhöhen.

## Links direkt in der App öffnen (optional)

SHA-256-Fingerabdruck aus Play Console → App-Signatur in
`public/.well-known/assetlinks.json` eintragen und veröffentlichen:

    [{"relation":["delegate_permission/common.handle_all_urls"],
      "target":{"namespace":"android_app","package_name":"app.littlechamps.com",
                "sha256_cert_fingerprints":["AA:BB:…"]}}]

## Vor der Einreichung am Gerät prüfen

Anmeldung (E-Mail und Google) und Sitzung nach Neustart, Zurück-Taste, Ränder oben/unten,
Tastatur in Formularen, Foto-Upload, Google Kalender, Push, Testkauf und Tarifwechsel,
Hell-/Dunkelmodus, Minispiele. **Auf dem iPhone:** Anmeldung, Push und Abo gegenprüfen.

Offen für die Store-Prüfung: AGB und Datenschutz nennen Google Play noch nicht.
