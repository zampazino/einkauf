// Meldet einen Fehler, wenn ein Markt keine gültigen Angebote mehr hat. GitHub schickt dann eine E-Mail an den Besitzer.
import fs from 'node:fs';
const {liste} = JSON.parse(fs.readFileSync(new URL('../angebote.js', import.meta.url), 'utf8').replace(/^[^{]*/, '').replace(/;\s*$/, ''));
const heute = new Date().toLocaleDateString('sv-SE', {timeZone: 'Europe/Berlin'}), sonntag = new Date(heute + 'T12:00Z').getUTCDay() === 0;
const fehlt = ['aldi', 'ebl'].filter(m => !(m === 'aldi' && sonntag) && !liste.some(x => x.m === m && x.bis >= heute)); // Aldis Woche endet samstags
if (fehlt.length) { console.log(`::error::Keine gültigen Angebote mehr von: ${fehlt.join(', ')}. Vermutlich hat sich die Website geändert.`); process.exit(1); }
console.log('Alle Märkte haben gültige Angebote.');
