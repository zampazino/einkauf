# Einkauf

Private Einkaufsliste als Web-App, ohne Werbung.

- `index.html`, `app.js`, `stil.css`, `katalog.js`, `symbole.js`: die App
- `angebote.js`: Angebote von Aldi Süd und Ebl, täglich erneuert durch `abruf/abruf.mjs`
- Einkaufslisten liegen nur auf dem jeweiligen Gerät, nicht in diesem Ordner

Symbole: Fluent Emoji von Microsoft (MIT-Lizenz). Schrift: Atkinson Hyperlegible Next (SIL Open Font License).

## Gemeinsam nutzen

`teilen.js` ist das gebündelte Firebase-Paket, die Quelle liegt in `quelle/teilen.js`. Der `apiKey` darin benennt nur das Projekt und ist bei Web-Apps öffentlich. Den Zugriff regeln die Anmeldung und die Firestore-Regeln.
