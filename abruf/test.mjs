// Prüft einmalig, ob sich die Angebotsseiten von GitHub aus abrufen lassen. Speichert nichts.
const KENNUNG = {'User-Agent': 'einkauf-privat/0.1 (+https://github.com/zampazino/einkauf)', 'Accept-Language': 'de'};
const warte = ms => new Promise(r => setTimeout(r, ms));
const hole = async u => { try { const r = await fetch(u, {headers: KENNUNG, signal: AbortSignal.timeout(20000)}); return {s: r.status, t: await r.text(), k: r.headers}; } catch (e) { return {s: 0, t: String(e.cause || e)}; } };
const klar = s => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;|\u00a0/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

console.log('== Rewe');
let gezeigt = false;
for (const k of ['topangebote', 'obst-und-gemuese', 'kuehlung', 'tiefkuehl', 'fruehstueck', 'kochen-und-backen', 'suesses-und-salziges', 'alkoholfreie-getraenke', 'bier', 'wein-und-spirituosen', 'drogerie', 'tier']) {
  const {s, t, k: kopf} = await hole(`https://www.rewe.de/angebote/nationale-angebote/${k}/`);
  const h = [...t.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>/g)].map(m => klar(m[1])).filter(x => /\d,\d\d\s*€/.test(x));
  console.log(k, 'Status', s, 'Zeichen', t.length, 'Angebote', h.length, '|', h.slice(0, 2).join(' | '));
  if (s !== 200) console.log('  ', kopf?.get('server'), kopf?.get('cf-mitigated'), klar(t).slice(0, 200));
  if (h.length && !gezeigt) { gezeigt = true; const i = t.search(/<article/); console.log('  Aufbau:', t.slice(i, i + 3500).replace(/\s+/g, ' ')); }
  await warte(4000);
}

console.log('== Aldi Süd');
const basis = 'https://prospekt.aldi-sued.de/kw53-26-op-mp';
const {s, t} = await hole(basis + '/spreads.json');
console.log('spreads Status', s, 'Zeichen', t.length, t.slice(0, 400));
await warte(1500);
for (const p of ['1', '2-3', '4-5']) {
  const r = await hole(`${basis}/page/${p}/hotspots_data.json`); let n = [];
  try { n = JSON.parse(r.t).flatMap(h => h.products || []).filter(x => x.price); } catch {}
  console.log('Seite', p, 'Status', r.s, 'Produkte', n.length, '|', n.slice(0, 3).map(x => `${x.title} ${x.discountedPrice || x.price} [${x.productType}]`).join(' | '));
  await warte(1500);
}
