// Holt die Angebote von ALDI SÜD und ebl-naturkost und schreibt angebote.js.
// Gespeichert werden nur Name, Marke, Packungsgröße, Preis, Warengruppe und Zeitraum, keine Bilder und keine Beschreibungen.
// ALDI SÜD beschreibt die JSON-Dateien seines Prospekts selbst: https://www.aldi-sued.de/llms.txt
import fs from 'node:fs';
const DATEI = new URL('../angebote.js', import.meta.url);
const KENNUNG = {'User-Agent': 'einkauf-privat/1.0 (+https://github.com/zampazino/einkauf)', 'Accept-Language': 'de'};
const warte = ms => new Promise(r => setTimeout(r, ms));
const hole = async u => { const r = await fetch(u, {headers: KENNUNG, signal: AbortSignal.timeout(30000)}); if (!r.ok) throw Error(`${r.status} ${u}`); return r; };
const iso = d => d.toISOString().slice(0, 10);
const plus = (d, n) => new Date(d.getTime() + n * 864e5);
const zahl = t => +String(t).replace(',', '.');
const heute = new Date(new Date().toLocaleDateString('sv-SE', {timeZone: 'Europe/Berlin'}) + 'T00:00:00Z');
const montag = plus(heute, -((heute.getUTCDay() + 6) % 7));
const woche = mo => { const d = plus(mo, 3), j = d.getUTCFullYear(); return {kw: String(Math.ceil(((d - Date.UTC(j, 0, 1)) / 864e5 + 1) / 7)).padStart(2, '0'), jahr: String(j).slice(2)}; };

const titel = s => s.toLowerCase().replace(/(^|[\s\-/’'.&(])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()).replace(/([’'])(\p{Lu})(?=\s|$)/gu, (_, a, b) => a + b.toLowerCase()).replace(/ \/ /g, ', ').replace(/(?<!\p{L})\p{L}[bcdfghj-np-tvwxz]{1,3}(?!\p{L})/gu, w => w.toUpperCase());
// „je 2 x 75 g = 150- bzw. 2 x 125 g = 250-g-Packung“ wird „150 bzw. 250 g“, „je 6 x 0,75 l = 4,5-l-Flasche“ wird „6 x 0,75 l“
const menge = s => s.replace(/^je\s+/, '').replace(/(\d+ x [\d,]+ l) = [\d,]+-l-[\wäöüß]+/g, '$1').replace(/\d+ x [\d,]+ (?:k?g|m?l) = /g, '').replace(/-(k?g|m?l)-[\wäöüß]+/g, ' $1').replace(/(\d)-(?=[\s,])/g, '$1').trim();
// Die laufende Woche steht unter „op-mp“, die nächste unter „op“. Es gilt die erste erreichbare Fassung: Zurückgezogene liefern manche Zwischenspeicher noch aus
const aldiWoche = async (mo, endungen) => {
  const {kw, jahr} = woche(mo), liste = new Map(); let fehlt = 0, seiten = 0;
  for (const e of endungen) {
  const basis = `https://prospekt.aldi-sued.de/kw${kw}-${jahr}-${e}`; let spreads, s = 1;
  try { spreads = await (await hole(basis + '/spreads.json')).json(); } catch (f) { console.log(String(f)); await warte(1000); continue; }
  for (const sp of spreads) {
    const n = sp.pages.length, seite = n > 1 ? `${s}-${s + n - 1}` : `${s}`; s += n;
    await warte(700);
    let h;
    for (let v = 0; v < 3 && !h; v++) try { h = await (await hole(`${basis}/page/${seite}/hotspots_data.json`)).json(); } catch (f) { console.log(String(f)); await warte(3000); }
    seiten++; if (!h) { fehlt++; continue; }
    for (const p of h.flatMap(x => x.products || [])) {
      if (!p.price && !p.discountedPrice) continue;
      const [t, m] = (String(p.customLabel1 || '').match(/^(\d+)\.(\d+)\./) || []).slice(1).map(Number);
      let ab = mo; if (t) for (let i = -7; i < 7; i++) { const d = plus(mo, i); if (d.getUTCDate() === t && d.getUTCMonth() + 1 === m) ab = d; }
      const neu = zahl(p.discountedPrice || p.price), alt = p.discountedPrice ? zahl(p.price) : 0;
      const k = p.webshopIdentifier || p.title + neu; if (!liste.has(k)) liste.set(k, {m: 'aldi', n: p.title.replace(/®/g, '').trim(), ...(p.brand && !p.title.toLowerCase().includes(p.brand.toLowerCase()) ? {b: titel(p.brand)} : {}), g: menge(String(p.customLabel2 || (/^je (Stück|Paar|kg|Bund|Kiste)/.test(p.customLabel8) ? p.customLabel8 : /^kg-Preis/.test(p.customLabel9 || '') && zahl(p.customLabel9.match(/[\d.,]+/)?.[0]) === neu ? '1 kg' : p.description?.match(/z\. B\. ([\d.]+ k?g)/)?.[1].replace(/^/, 'ca. ') || ''))), p: neu, ...(alt > neu ? {a: alt} : {}), t: p.productType || '', ab: iso(ab), bis: iso(plus(mo, 5))});
    }
  }
  break;
  }
  console.log(`Aldi KW ${kw}: ${liste.size} Angebote auf ${seiten} Doppelseiten, ${fehlt} nicht lesbar`);
  return [...liste.values()];
};

const klar = s => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ').trim();
const ebl = async () => {
  const t = await (await hole('https://www.ebl-naturkost.de/angebote/aktuelle-ebl-wochen-angebote/')).text();
  const z = t.match(/vom\s+(\d\d)\.(\d\d)\.(\d\d)\s+bis\s+(?:zum\s+)?(\d\d)\.(\d\d)\.(\d\d)/); if (!z) throw Error('Ebl: Zeitraum nicht gefunden');
  const ab = `20${z[3]}-${z[2]}-${z[1]}`, bis = `20${z[6]}-${z[5]}-${z[4]}`;
  const liste = t.split(/<div class="card product-box/).slice(1).map(k => {
    const name = k.match(/class="product-name"[^>]*>([\s\S]*?)<\/a>/)?.[1] || '', marke = klar(name.match(/class="hersteller">([\s\S]*?)<\/div>/)?.[1] || '');
    const n = klar(name.replace(/<div class="hersteller">[\s\S]*?<\/div>/, '')), p = k.match(/class="product-price[^"]*">\s*(\d+,\d\d|\d+,–)/)?.[1];
    const g = klar(k.match(/class="price-unit-content">([\s\S]*?)<\/span>/)?.[1] || '').split(' / ')[0], a = k.match(/class="linethrough">\s*(\d+,\d\d|\d+,–)/)?.[1];
    const theke = klar(k.match(/((?:Bäckerei|Metzgerei|Käse)theke)/)?.[1] || (/tk-|tiefk/i.test(k.split('product-info')[0]) ? 'Tiefkühl' : ''));
    const w = x => zahl(x.replace('–', '00'));
    return n && p ? {m: 'ebl', n, ...(marke ? {b: marke} : {}), g, p: w(p), ...(a ? {a: w(a)} : {}), t: theke, ab, bis} : null;
  }).filter(Boolean);
  console.log(`Ebl: ${liste.length}, ${ab} bis ${bis}`);
  if (!liste.length) throw Error('Ebl: keine Angebote erkannt');
  return liste;
};

const alt = fs.existsSync(DATEI) ? JSON.parse(fs.readFileSync(DATEI, 'utf8').replace(/^[^{]*/, '').replace(/;\s*$/, '')) : {liste: []};
const versuche = async (m, f) => {
  // Schlägt ein Abruf fehl, bleiben die bisherigen Angebote dieses Markts bis zu ihrem Ablauf stehen
  try { const l = await f(); if (l.length) return l; } catch (e) { console.log(String(e)); process.exitCode = 0; }
  console.log(`${m}: bisherige Angebote bleiben`); return alt.liste.filter(x => x.m === m && x.bis >= iso(heute));
};
const liste = [
  ...await versuche('aldi', async () => [...await aldiWoche(montag, ['op-mp', 'op']), ...await aldiWoche(plus(montag, 7), ['op', 'op-mp'])]),
  ...await versuche('ebl', ebl)
];
const gleich = JSON.stringify(liste) === JSON.stringify(alt.liste);
fs.writeFileSync(DATEI, `const ABRUF = {"stand":"${gleich ? alt.stand : new Date().toISOString()}","liste":[\n${liste.map(x => JSON.stringify(x)).join(',\n')}\n]};\n`);
