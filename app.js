'use strict';
{
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => s.toLowerCase().replace(/\u00AD/g, '').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
const HAKEN = '<span class="h"><svg viewBox="0 0 24 24" class="z"><path d="m5 13 4.5 4.5L19 7.5"/></svg></span>';

/* ---------- Speicher ---------- */
const SCHLUESSEL = 'einkauf-1';
const probe = () => {
  const p = (m = '', z = '') => ({an: 1, m, z});
  const g = tage => ({an: 0, m: '', z: '', g: Date.now() - tage * 864e5});
  return {
    probe: 1, akt: 'markt', ordnung: null, eigene: {}, abt: {},
    listen: [{id: 'markt', name: 'Supermarkt'}, {id: 'drogerie', name: 'Drogerie'}, {id: 'baumarkt', name: 'Baumarkt'}],
    posten: {
      markt: {'bananen': p(), 'tomaten': p('500 g'), 'gurke': p(), 'zitronen': p('2'), 'brot': p('', 'geschnitten'), 'milch': p('2 l', 'laktosefrei'), 'eier': p('10'), 'joghurt': p('4'),
        'kaffee': p(), 'spaghetti': p('2 Packungen'), 'olivenoel': p(), 'mineralwasser': p('1 Kiste'), 'pizza': p('3'), 'toilettenpapier': p(),
        'aepfel': g(3), 'butter': g(3), 'kartoffeln': g(3), 'kaese': g(5), 'reis': g(5), 'karotten': g(6)},
      drogerie: {'zahnpasta': p('2'), 'geschirrspueltabs': p()}, baumarkt: {}
    }
  };
};
let S, speicherGeht = true;
// Auf der eigenen Adresse beginnt die App leer, die Beispiele gibt es nur in der Vorschau
const leer = () => ({akt: 'markt', ordnung: null, eigene: {}, abt: {}, listen: [{id: 'markt', name: 'Supermarkt'}, {id: 'drogerie', name: 'Drogerie'}, {id: 'baumarkt', name: 'Baumarkt'}], posten: {}});
const laden = () => { try { const t = localStorage.getItem(SCHLUESSEL); if (t) return JSON.parse(t); } catch { speicherGeht = false; } return location.hostname.endsWith('github.io') ? leer() : probe(); };
const sichern = () => { lokalSichern(); planeSchicken(); };
const lokalSichern = () => { try { localStorage.setItem(SCHLUESSEL, JSON.stringify(S)); } catch { speicherGeht = false; } };
S = laden(); S.bild ||= {}; S.seit ||= Date.now();
const neuling = () => Date.now() - S.seit < 7 * 864e5;
if (S.angebote?.rewe && !Array.isArray(S.angebote.rewe)) S.angebote.rewe = [S.angebote.rewe];

/* ---------- Artikel ---------- */
const FARBE = Object.fromEntries(ABTEILUNGEN.map(a => [a.id, a.farbe]));
const ABT = Object.fromEntries(ABTEILUNGEN.map(a => [a.id, a]));
const KAT = Object.fromEntries(ARTIKEL.map(a => [a.id, a]));
// Bild und Abteilung eines Angebots merkt sich die App unter seinem Namen, denn die nächste Aktion ist ein neuer Eintrag
const nachN = name => 'n:' + norm(name);
const artikel = id => { const a = KAT[id] || S.eigene[id], n = a?.angebot && nachN(a.name); return a && {...a, abt: S.abt[id] || S.abt[n] || a.abt, sym: S.bild[id] ?? S.bild[n] ?? a.sym}; };
const alle = () => [...ARTIKEL, ...Object.values(S.eigene).filter(a => !a.angebot)].map(a => artikel(a.id));
const ordnung = () => { const o = (S.ordnung || []).filter(i => ABT[i]); return [...o, ...ABTEILUNGEN.map(a => a.id).filter(i => !o.includes(i))]; };
const posten = () => S.posten[S.akt] ||= {};
const offene = (l = S.akt) => Object.entries(S.posten[l] || {}).filter(([i, p]) => p.an && artikel(i));

// Endungen, an denen sich die Abteilung eines unbekannten Artikels erkennen lässt
const ENDUNGEN = {obst: 'gemüse obst salat kohl beere beeren rübe rüben', brot: 'brot stangen kuchen gebäck weck', fleisch: 'fleisch wurst würste filet braten',
  milch: 'milch käse joghurt drink', fruehstueck: 'aufstrich', vorrat: 'konserve eintopf', wuerze: 'öl essig soße sauce gewürz salz', backen: 'zucker mehl aroma',
  suess: 'riegel schokolade bonbons pralinen kekse', getraenke: 'saft wasser wein bier schnaps likör sirup limo gin rum wodka',
  drogerie: 'salbe tabletten creme spray lotion maske watte tropfen pads', haushalt: 'reiniger beutel tabs tücher papier folie', tier: 'futter leckerli', bau: 'lack holz schraube kleber werkzeug'};
const stamm = w => w.length > 4 ? w.replace(/(en|er|n|e|s)$/, '') : w;
// Alle bekannten Namen mit Abteilung und Bild: Artikel, ihre Synonyme und die Sorten
const SORTE = SORTEN.flatMap(([art, abt, sym, namen]) => namen.split('|').map(name => ({name, n: norm(name), art, abt, sym})));
const BEKANNT = [...ARTIKEL.flatMap(a => [a.name, ...(a.auch || [])].map(x => ({n: norm(x), art: a.id, abt: a.abt, sym: a.sym}))), ...SORTE].map(x => ({...x, s: stamm(x.n)}));
// Kurze Sorten wie „Ente“ oder „Rum“ stecken zufällig in anderen Wörtern, sie zählen nur allein
const ENDEN = BEKANNT.filter(x => x.n.length > 4 || KAT[x.art]?.name && norm(KAT[x.art].name) === x.n || KAT[x.art]?.auch?.some(y => norm(y) === x.n));
const VOLL = new Map([...BEKANNT].reverse().flatMap(x => [[x.s, x], [x.n, x]])), MEHRWORT = BEKANNT.filter(x => /[\s-]/.test(x.n)).sort((a, b) => b.n.length - a.n.length);
const MARKEN = new Set('zewa tempo nivea milka haribo colgate elmex persil ariel somat finish frosch sagrotan kerrygold rama becel lindt katjes pampers hakle kleenex lenor pril fairy whiskas sheba felix leibniz nesquik ovomaltine maggi mondamin tuc corny actimel activia monte salakis exquisa almette buko geramont bresso boursin gerolsteiner volvic oatly philadelphia pringles tesa uhu fit mars oreo dany manner orbit nutella mccain'.split(' '));
const einordnen = name => {
  const n = norm(name);
  const nimm = x => ({abt: x.abt, sym: x.sym, art: x.art || undefined, wort: x.s}), ganz = VOLL.get(n) || VOLL.get(stamm(n)); if (ganz) return nimm(ganz);
  if (/^(tk|tiefkuhl)/.test(n)) return {abt: 'tk'};
  const teil = MEHRWORT.find(x => ` ${n} `.includes(` ${x.n} `)); if (teil) return nimm(teil);
  const woerter = n.split(/[\s-]+/).filter(Boolean);
  // Bei „Raclette-Kartoffeln“ entscheidet der hintere Teil
  // Bei „Zewa Toilettenpapier“ zählt die Ware, die Marke nur, wenn sonst nichts bekannt ist
  const folge = n.split(/\s+/).flatMap(x => x.split('-').reverse()).filter(Boolean);
  for (const w of [...folge.filter(x => !MARKEN.has(x)), ...folge.filter(x => MARKEN.has(x))]) { const t = VOLL.get(w) || VOLL.get(stamm(w)); if (t) return nimm(t); }
  for (const w of [...woerter].reverse()) {
    let best = null, l = 2;
    for (const x of ENDEN) for (const v of [x.n, x.s]) if (v.length > l && (w.endsWith(v) || stamm(w).endsWith(v))) { best = nimm(x); l = v.length; }
    for (const [abt, e] of Object.entries(ENDUNGEN)) for (const v of e.split(' ').map(norm)) if (v.length > l && w.endsWith(v) || v === 'ol' && !best && w.endsWith('ol')) { best = {abt}; l = v.length; }
    if (best) return best;
  }
  return {abt: 'sonst'};
};
const EINHEIT = 'kg|g|l|ml|cl|liter|gramm|kilo|x|st|stk|stück|pack|packung|packungen|pck|päckchen|dose|dosen|flasche|flaschen|glas|gläser|becher|bund|beutel|kiste|kisten|kasten|kästen|netz|tüte|tüten|rolle|rollen|tube|tuben|scheiben|köpfe|kopf';
const vorn = new RegExp(`^(\\d+(?:[.,/]\\d+)?)\\s*(${EINHEIT})?\\s+(.+)$`, 'i'), hinten = new RegExp(`^(.+?)\\s+(\\d+(?:[.,/]\\d+)?)\\s*(${EINHEIT})?$`, 'i');
const zerlegen = t => {
  t = t.trim().replace(/\s+/g, ' ');
  let m = t.match(vorn); if (m) return {menge: m[1] + (m[2] && m[2].toLowerCase() !== 'x' ? ' ' + m[2] : ''), name: m[3]};
  m = t.match(hinten); if (m) return {menge: m[2] + (m[3] && m[3].toLowerCase() !== 'x' ? ' ' + m[3] : ''), name: m[1]};
  return {menge: '', name: t};
};

// Zählt, was abgehakt wird. Ab zwei Käufen gehört der Artikel zu den Empfehlungen
const OFT = 2;
// Eigene Sorten wie „Tilsiter“ zählen unter ihrem Namen, Angebote für den Artikel, bei Fleisch und Käse ebenfalls unter ihrem Namen
const merkname = a => KAT[a.id] ? a.id : a.angebot && !['fleisch', 'milch'].includes(a.abt) && einordnen(a.name).art || 'n:' + norm(a.name);
const zaehleKauf = (id, d) => { const a = artikel(id); if (!a) return; const k = merkname(a), n = ((S.oft ||= {})[k] || 0) + d; if (n > 0) S.oft[k] = n; else delete S.oft[k]; merkeKauf(a, d); };
// Kaufzeiten je Liste. Angebote zählen für den Artikel, zu dem sie gehören („Bio-Vollmilch“ für Milch)
const merkeKauf = (a, d) => {
  const id = a.angebot ? einordnen(a.name).art : a.id; if (!id) return;
  const l = posten(), p = l[id] ||= {an: 0, m: '', z: ''};
  if (d < 0) { p.k?.pop(); return; }
  p.k = [...(p.k || (p.vor ? [p.vor] : [])), Date.now()].slice(-10);
};
// „Du brauchst vermutlich“: Der übliche Abstand zwischen den Käufen ist fast oder ganz vorbei
const TAG = 864e5;
const vermutlich = () => Object.entries(posten()).map(([id, p]) => {
  if (p.an || !p.k || !artikel(id)) return null;
  const t = p.k.filter((x, i) => !i || x - p.k[i - 1] > TAG / 2); if (t.length < 2) return null;
  const luecken = t.slice(1).map((x, i) => (x - t[i]) / TAG).sort((a, b) => a - b), abstand = Math.max(2, luecken[luecken.length >> 1]), her = (Date.now() - t.at(-1)) / TAG;
  return her < .8 * abstand || her > Math.max(4 * abstand, 30) ? null : [id, Math.min(her / abstand, 1.5) + t.length / 10];
}).filter(Boolean).sort((a, b) => b[1] - a[1]).map(x => x[0]);

/* ---------- Kacheln ---------- */
const euro = p => p.toFixed(2).replace('.', ',') + ' €';
const heute = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const preisschild = g => g.bis < heute() ? '<span class="preis alt">Angebot vorbei</span>' : `<span class="preis">${esc(g.markt)} ${euro(g.p).replace(' €', '')}</span>`;
const bild = a => a.sym && SYMBOLE[a.sym] ? `<svg viewBox="0 0 32 32" aria-hidden="true"><use href="#s-${a.sym}"/></svg>` : `<span class="b" aria-hidden="true">${esc([...a.name][0].toUpperCase())}</span>`;
const kachel = (a, kl = '') => {
  const p = posten()[a.id], an = !!p?.an, m = an ? [p.m, p.z].filter(Boolean).join(', ') : '';
  return `<button class="k ${an ? 'an' : ''} ${kl}" data-id="${esc(a.id)}" aria-pressed="${kl === 'fertig' || (kl !== 'offen' && an)}" style="--f:${FARBE[a.abt]}">${HAKEN}${bild(a)}<span class="n">${esc(a.trenn || a.name)}</span>${m ? `<span class="m">${esc(m)}</span>` : ''}${!an ? '' : a.angebot ? preisschild(a.angebot) : hinweisschild(a)}</button>`;
};
const nachName = (a, b) => a.name.localeCompare(b.name, 'de');

/* ---------- Ansicht Liste ---------- */
let ansicht = 'liste', fertig = new Set(), uhr = 0;
const zeigeListe = () => {
  const jetzt = posten(), da = Object.keys(jetzt).filter(i => artikel(i) && (jetzt[i].an || fertig.has(i))).map(artikel), n = offene().length;
  $('#listenname').textContent = S.listen.find(l => l.id === S.akt).name; zeigePunkt(); wachbleiben();
  $('#stand').textContent = !speicherGeht ? 'Dieser Browser speichert die Liste nicht.' : (n ? `${n} Artikel auf der Liste` : 'Nichts offen') + trennungHinweis();
  $('#weg').innerHTML = da.length ? `<div class="gitter">${ordnung().flatMap(i => da.filter(a => a.abt === i).sort(nachName)).map(a => kachel(a, fertig.has(a.id) ? 'fertig an' : 'offen')).join('')}</div>` + (neuling() ? '<p class="hinweis">Antippen hakt ab. Lange drücken öffnet Menge, Notiz, Bild und Abteilung.' + (S.probe ? ' Die Einträge sind Beispiele.' : '') + '</p>' : '<div class="luft"></div>') + verlauf()
  : '<div class="leer"><svg viewBox="0 0 32 32" aria-hidden="true"><use href="#s-basket"/></svg><h2>Die Liste ist leer</h2><p>Tippe unten auf „Artikel hinzufügen“.</p></div>' + verlauf();
};
// Zuletzt gekauft: aufklappbar unter der Liste, das Neueste zuerst
const wann = g => {
  const d = new Date(g), t = new Date(), tage = Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
  return tage < 1 ? d.toLocaleTimeString('de-DE', {hour: '2-digit', minute: '2-digit'}) : tage === 1 ? 'gestern' : `${d.getDate()}.${d.getMonth() + 1}.`;
};
const verlauf = () => {
  const l = Object.entries(posten()).filter(([i, p]) => p.g && !p.an && !fertig.has(i) && artikel(i)).sort((a, b) => b[1].g - a[1].g).slice(0, 40);
  if (!l.length) return '';
  return `<section id="verlauf"><button id="klappe" aria-expanded="${!!S.auf}" aria-controls="verlaufliste"><span>Zuletzt gekauft</span><svg viewBox="0 0 24 24" class="z"><path d="m6 9 6 6 6-6"/></svg></button>`
    + `<div id="verlaufliste" ${S.auf ? '' : 'hidden'}><div class="gitter">${l.map(([i, p]) => { const a = artikel(i); return `<button class="k" data-id="${esc(i)}" data-v aria-label="${esc(a.name)} wieder auf die Liste setzen">${bild(a)}<span class="n">${esc(a.trenn || a.name)}</span><span class="m">${wann(p.g)}</span></button>`; }).join('')}</div></div></section>`;
};
const zurueckholen = id => {
  const vorher = $('#klappe').getBoundingClientRect().top;
  setze(id); fertig.delete(id); zeigeListe(); raeumen();
  // Die Liste darüber wächst, der Verlauf bleibt unter dem Finger stehen
  const k = $('#klappe'); if (k) scrollBy(0, k.getBoundingClientRect().top - vorher);
  melde(`${artikel(id).name} wieder auf der Liste`, 'Menge, Notiz', () => oeffne(id));
};
const raeumen = sofort => {
  clearTimeout(uhr); if (!fertig.size) return;
  const weg = () => { fertig.clear(); if (ansicht === 'liste') zeigeListe(); };
  if (sofort) return weg();
  uhr = setTimeout(() => { document.querySelectorAll('#weg .fertig').forEach(k => k.classList.add('geht')); uhr = setTimeout(weg, 200); }, 1500);
};
const abhaken = id => {
  const p = posten()[id], a = artikel(id);
  if (fertig.has(id)) { fertig.delete(id); p.an = 1; p.g = p.vor; zaehleKauf(id, -1); meldungWeg(); }
  else { fertig.add(id); p.an = 0; p.vor = p.g; p.g = Date.now(); zaehleKauf(id, 1); melde(`${a.name} erledigt`, 'Rückgängig', () => { if (p.an) return; fertig.delete(id); p.an = 1; p.g = p.vor; zaehleKauf(id, -1); sichern(); zeigeListe(); }); }
  sichern();
  const k = document.querySelector(`#weg [data-id="${CSS.escape(id)}"]:not([data-v])`), f = fertig.has(id);
  k?.classList.toggle('fertig', f); k?.setAttribute('aria-pressed', f);
  const n = offene().length; $('#stand').textContent = (n ? `${n} Artikel auf der Liste` : 'Alles erledigt') + trennungHinweis();
  raeumen();
};

/* ---------- Ansicht Katalog ---------- */
let zuletzt = [], wohl = [];
const setze = (id, menge) => {
  const l = posten(), p = l[id] ||= {m: '', z: ''}, war = p.an;
  if (!war) { if (p.g > Date.now() - 432e5) { p.g = p.vor; zaehleKauf(id, -1); } else p.m = ''; } // Versehentlich abgehakt: Menge behalten
  if (!war) p.h = Date.now();
  p.an = 1; if (menge) p.m = menge;
  sichern(); return war;
};
// Beim Hinzufügen steht das Suchfeld im Mittelpunkt, der ganze Katalog geht nur auf Wunsch auf
let blaettern = false;
// Vorschläge zeigen erst acht Artikel, „Mehr“ klappt den Rest auf
const VORN = 8; let ganzOffen = new Set();
const zeigeKatalog = () => {
  const teile = [], a = alle(), kurz = (i, h) => ['wohl', 'zuletzt'].includes(i) && h.length > VORN && !ganzOffen.has(i);
  if (wohl.length) teile.push(['wohl', 'Du brauchst vermutlich', wohl.map(artikel).filter(Boolean)]);
  if (zuletzt.length) teile.push(['zuletzt', 'Zuletzt gekauft', zuletzt.map(artikel).filter(Boolean)]);
  if (blaettern) for (const i of ordnung()) { const h = a.filter(x => x.abt === i); if (h.length) teile.push([i, ABT[i].name, h]); }
  $('#regale').innerHTML = teile.map(([i, n, h]) => `<section id="r-${i}"><h2>${esc(n)}</h2><div class="gitter">${(kurz(i, h) ? h.slice(0, VORN) : h).map(x => kachel(x)).join('')}</div>${kurz(i, h) ? `<button type="button" class="mehr" data-mehr="${i}">Mehr anzeigen (${h.length - VORN})</button>` : ''}</section>`).join('') + (blaettern ? '' : '<button type="button" id="zutaten" class="umriss">Zutaten einfügen</button><button type="button" id="alleartikel" class="umriss">Alle Artikel durchblättern</button>');
  $('#sprung').innerHTML = teile.map(([i, n]) => `<button data-r="${i}">${esc(n)}</button>`).join('');
  $('#sprung').hidden = !blaettern; markiere();
};
const finde = q => {
  // Umlaute zählen beim Sortieren mit: „kä“ meint eher Käse als Kaffee. Häufig Gekauftes steht weiter vorn
  const n = norm(q), st = stamm(n), r = [], roh = q.toLowerCase();
  for (const a of alle()) {
    const namen = [a.name, ...(a.auch || [])].map(norm);
    const w = Math.min(...namen.map((x, i) => (x === n ? 0 : x.startsWith(n) ? 2 : n.length > 4 && stamm(x) === st ? 1 : x.split(/[\s-]/).some(y => y.startsWith(n)) ? 4 : n.length > 2 && x.includes(n) ? 6 : 99) + (i ? .5 : 0)));
    if (w < 99) r.push([w, a, w + (n === roh.trim() || a.name.toLowerCase().replace(/\u00ad/g, '').includes(roh) ? 0 : 1) + (n === roh.trim() && w >= 1 && ![a.name, ...(a.auch || [])].some(y => y.toLowerCase().includes(roh)) ? .4 : 0) - Math.min(S.oft?.[a.id] || 0, 6) * .05]);
  }
  return r.sort((x, y) => x[2] - y[2] || nachName(x[1], y[1]));
};
let treffer = null;
const suche = () => {
  const roh = $('#suche').value; $('#leeren').hidden = !roh;
  if (!roh.trim()) { treffer = null; zeigeKatalog(); return; }
  const {menge, name} = zerlegen(roh), t = finde(name), genau = t[0]?.[0] === 0, schoen = name[0].toUpperCase() + name.slice(1);
  // Sorten, die noch kein eigener Artikel sind, etwa „Tilsiter“
  const q = norm(name), schon = new Set(alle().map(a => norm(a.name))), sorten = q.length < 2 ? [] : SORTE.filter(x => !schon.has(x.n) && (x.n.startsWith(q) || q.length > 2 && x.n.split(/[\s-]/).some(y => y.startsWith(q)))).sort((a, b) => (b.n === q) - (a.n === q) || b.n.startsWith(q) - a.n.startsWith(q) || b.name.toLowerCase().startsWith(name.toLowerCase()) - a.name.toLowerCase().startsWith(name.toLowerCase()) || nachName(a, b)).slice(0, 12), sorte = sorten[0]?.n === q ? sorten[0].name : '';
  treffer = {menge, name: sorte || schoen, sorte, erste: t[0] && t[0][0] < (sorte ? 1 : 3) ? t[0][1].id : null};
  const neu = genau || sorte ? '' : `<button class="k neu ${t.some(x => x[0] < 3) || sorten.some(x => x.n.startsWith(q)) ? 'zart' : ''}" data-neu><span class="b" aria-hidden="true">+</span><span class="n">${esc(schoen)}</span><span class="m">neu eintragen</span></button>`;
  const k = t.slice(0, 24).map(([, a]) => kachel(a));
  k.splice(sorte ? 0 : t.filter(x => x[0] < 3).length, 0, ...sorten.map(x => `<button class="k" data-sorte="${esc(x.name)}" aria-label="${esc(x.name)} hinzufügen">${bild(x)}<span class="n">${esc(x.name)}</span></button>`));
  // Passt etwas, steht „neu eintragen“ am Ende der zweiten Reihe, sonst vorn
  k.splice(Math.min(7, t.filter(x => x[0] < 3).length + sorten.filter(x => x.n.startsWith(q)).length), 0, neu);
  $('#sprung').hidden = true;
  $('#regale').innerHTML = `<section><h2>${menge ? `Menge: ${esc(menge)}` : 'Treffer'}</h2><div class="gitter">${k.join('')}</div></section>`;
  scrollTo(0, 0);
};
const neuAnlegen = () => {
  const {name, menge} = treffer, basis = 'e-' + norm(name).replace(/[^a-z0-9]+/g, '-');
  const id = S.eigene[basis] || !basis.replace(/[e-]/g, '') ? basis + '-' + Date.now().toString(36) : basis;
  S.eigene[id] = {id, name, eigen: 1, ...einordnen(name)};
  setze(id, menge); return id;
};
const hinzu = (id, menge, neu) => {
  const war = !neu && setze(id, menge), a = artikel(id);
  if (neu && VOLL.get(norm(a.name)) === undefined) { zaehle(); return melde(`${a.name} eingetragen unter ${ABT[a.abt].name}`, 'Ändern', () => oeffne(id)); }
  melde(war ? (menge ? `${a.name}: ${menge}` : `${a.name} steht schon auf der Liste`) : `${a.name} hinzugefügt`, 'Menge, Notiz', () => oeffne(id));
  zaehle();
};
const antippen = id => {
  const p = posten()[id];
  if (treffer) { if (p?.an && !treffer.menge) herunter(id); else hinzu(id, treffer.menge); $('#suche').value = ''; suche(); return; }
  if (p?.an) herunter(id); else hinzu(id);
  document.querySelectorAll(`#regale [data-id="${CSS.escape(id)}"]`).forEach(k => k.outerHTML = kachel(artikel(id)));
};
const herunter = id => {
  const p = posten()[id]; p.an = 0; sichern(); zaehle();
  melde(`${artikel(id).name} von der Liste genommen`, 'Rückgängig', () => { p.an = 1; sichern(); neuZeichnen(); });
};
const zaehle = () => { const n = offene().length; $('#zaehler').textContent = n ? `${n} auf der Liste` : 'Liste leer'; zeigeStreifen(); };
// Der Einkaufszettel als Streifen unter der Suche, zuletzt Hinzugefügtes zuerst
const zeigeStreifen = () => {
  if (ansicht !== 'katalog') return;
  const l = posten(), rang = ordnung(), da = offene().map(([i]) => artikel(i)).sort((a, b) => (l[b.id].h || 0) - (l[a.id].h || 0) || rang.indexOf(a.abt) - rang.indexOf(b.abt) || nachName(a, b));
  const s = $('#streifen'), erste = s.dataset.erste;
  $('#zettel').hidden = !da.length;
  s.innerHTML = da.map(a => `<button data-id="${esc(a.id)}" style="--f:${FARBE[a.abt]}" aria-label="${esc([a.name, l[a.id].m].filter(Boolean).join(', '))}, bearbeiten">${bild(a)}<span>${esc(a.name)}</span></button>`).join('');
  if (da[0]?.id !== erste) s.scrollLeft = 0;
  s.dataset.erste = da[0]?.id || '';
};
const markiere = () => {
  if (ansicht === 'liste' || treffer) return;
  const kat = ansicht === 'katalog', n = $(kat ? '#sprung' : '#sprung2'), rand = $(`#${ansicht} .kopf`).getBoundingClientRect().bottom + 30; let akt = null;
  for (const s of document.querySelectorAll(kat ? '#regale section' : '#tafel section')) if (s.getBoundingClientRect().top <= rand || !akt) akt = s;
  const b = akt && n.querySelector(`[data-r="${akt.id.slice(2)}"]`);
  if (!b || b.ariaCurrent === 'true') return;
  n.querySelectorAll('button').forEach(x => x.setAttribute('aria-current', x === b));
  n.scrollTo({left: b.offsetLeft - n.offsetLeft - 16});
};

$('#regale').addEventListener('click', e => { const m = e.target.dataset.mehr; if (m) { ganzOffen.add(m); zeigeKatalog(); return; } if (e.target.id !== 'alleartikel') return; blaettern = true; $('#suche').blur(); zeigeKatalog(); scrollTo(0, 0); });
$('#streifen').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) oeffne(b.dataset.id); });

/* ---------- Ansicht Angebote ---------- */
const MAERKTE = {aldi: {name: 'Aldi Süd', kurz: 'Aldi'}, rewe: {name: 'Rewe', kurz: 'Rewe'}, ebl: {name: 'Ebl', kurz: 'Ebl'}};
let markt = 'alle', woche = 'jetzt';
// Warengruppen der Prospekte: [Muster, Abteilung, Symbol, falls der Name keins hergibt]
const GRUPPEN = [[/^TK |Tiefkühl/, 'tk'], [/^(Obst|Gemüse) - /, 'obst'], [/Riegel|^(Chips|Nüsse|Salzgeb|Gebäck|Schokolade|Bonbons)/i, 'suess'], [/^(Brot|Bake-Off)|Backwaren|Bäckerei/, 'brot'],
  [/^(Käse|Joghurt|Milch|Eier)|Käsetheke|^Gekühlte Feinkost/, 'milch'], [/fleisch|Wurst|Geflügel|Fisch|Metzgerei/i, 'fleisch'], [/Tee|Kaffee|Cerealien|Aufstrich/, 'fruehstueck'], [/Fruchtsäfte|getränke|Sekt|Wein|Bier|Spirit|Wasser/i, 'getraenke'],
  [/^Dressings|Gewürze/, 'wuerze'], [/^Backen|Backzutaten/, 'backen'], [/Nährmittel|Konserven|Teigwaren|Reis|Suppen|Fertiggerichte/, 'vorrat'], [/^(Wasch-|Folien|Papier)/, 'haushalt'], [/pflege|Kosmetik|Hygiene|Baby/i, 'drogerie'], [/^Tier|Hund|Katze/, 'tier'], [/^(Haushaltsartikel|Heimtex|Schuhe|Uhren|Brillen|Textil|Bekleidung|Elektro|Möbel|Spiel|Garten|Werkzeug)/, 'sonst']];
// Wörter in Angebotsnamen, die der Katalog nicht oder falsch einordnet
const WOERTER = [[/feuerwerk|raketen|wunderkerze|single-shots|(batterie|vulkan|sortiment) "/i, 'sonst', 'fireworks'], [/leuchte|station|lesehilfe|boots|matte\b|boxen\b|dosen-set|aufbewahrung|behälter/i, 'sonst', ''], [/radicchio/i, 'obst', 'um-8a3f86-leafy-green'], [/pastinake|steckrübe|petersilienwurzel/i, 'obst', 'basket'], [/passata|passiert|(gehackte|geschälte|stückige).*tomaten/i, 'vorrat', 'dose-c93a2e-tomato'], [/häppchen/i, 'milch', 'cheese-wedge'], [/antipasti|oliven\b/i, 'milch', 'olive'], [/kirschpaprika|peperoni/i, 'milch', 'hot-pepper'], [/ketchup/i, 'wuerze', 'flasche-c93a2e-tomato'], [/öl\b/i, 'wuerze', 'flasche-8a9a2e-olive'],
  [/nektar|saft\b/i, 'getraenke', 'tetra-f08a2e-tangerine'], [/eistee/i, 'getraenke', 'cup-with-straw'], [/\b(caps|tabs)\b/i, 'haushalt', 'karton-3f6fc6-sparkles'], [/säcke|müllbeutel/i, 'haushalt', 'wastebasket'], [/bürste|fleck/i, 'haushalt', 'sprueh-3c9a8b-bathtub'], [/berliner|krapfen|donut/i, 'brot', 'doughnut'], [/taco|wrap|tortilla(?! chips)/i, 'brot', 'flatbread'], [/salam[ei]/i, 'fleisch', 'block-b23b31-pizza'], [/tempeh/i, 'milch', 'block-8db36b-beans'], [/hummus/i, 'milch', 'becher-4c9a6a-herb'], [/schmelz\b/i, 'fruehstueck', 'glas-c98a2b-peanuts'],
  [/krunchy|crunchy|kleie/i, 'fruehstueck', 'beutel-c9a05a-bowl-with-spoon'], [/instant-kaffee/i, 'fruehstueck', 'glas-6b432c-chestnut'], [/tee\b(?!-)/i, '', 'karton-5e9e5a-teapot'], [/knäcke/i, 'brot', 'karton-c98a2b-bread'], [/mandel.*drink|hafer.*drink|soja.*drink/i, 'milch', 'tetra-d8b47a-sheaf-of-rice'],
  [/lachs-?(braten|fleisch)|(kasseler|kassler|lamm|schweine)-?\s?lachs/i, 'fleisch', 'meat-on-bone'], [/pulled|braten|filet|roulade|gulasch|kasse?ler|steak|kotelett|nacken|fondueschale/i, 'fleisch', 'cut-of-meat'], [/raclette-platte/i, 'fleisch', 'cut-of-meat'], [/chicken burger/i, 'fleisch', 'hamburger'], [/hähnchen|puten|chicken/i, 'fleisch', 'poultry-leg'], [/spritz\b|amaretto|mix-getränk|hugo\b|secco/i, 'getraenke', 'cocktail-glass'], [/chardonnay|merlot|pinot|riesling|rosé?\b|rouge|sauvignon|primitivo/i, 'getraenke', 'wine-glass'], [/\bshot\b/i, 'getraenke', 'flasche-f0c23c-lemon'],
  [/gurkinis/i, 'vorrat', 'glas-7fa85a-cucumber'], [/thunfisch/i, 'vorrat', 'dose-3f86c6-fish'], [/fusilli|penne|maccheroni|linguine|spaghett|tagliatelle|farfalle/i, 'vorrat', 'karton-d1a11e-spaghetti'], [/kokosmilch/i, 'vorrat', 'dose-5aa17f-coconut'], [/cashew|mandeln|nusskern|walnu/i, 'suess', 'peanuts'],
  [/knabber(?!.*kabanos)|erdnu[sß]|pretzel|cracker/i, 'suess', 'karton-c98a2b-pretzel'], [/chips|nachos|pom-bär|snack-spez/i, 'suess', 'beutel-d9552e-potato'], [/riegel|bueno|milk (jumbo|friends)|m&m/i, 'suess', 'chocolate-bar'], [/keks|biscott/i, 'suess', 'cookie'], [/gummi/i, 'suess', 'candy'], [/kabanos/i, 'fleisch', 'hot-dog'], [/pizza(?!teig)|piccolinis/i, '', 'pizza'],
  [/(müller|butter)milch|ayran|kefir/i, 'milch', 'becher-3f86c6-glass-of-milk'], [/froop|große bauer|monte|cremig & quark/i, 'milch', 'becher-8e6bbf-strawberry'], [/käse|babybel|buko/i, '', 'cheese-wedge'], [/butter/i, 'milch', 'butter'], [/skyr/i, 'milch', 'becher-3f86c6-glass-of-milk'], [/coca-cola|fanta/i, 'getraenke', 'cup-with-straw'], [/handschuh/i, 'haushalt', 'gloves'], [/baguette/i, '', 'baguette-bread'], [/bio-obst/i, '', 'beutel-5b8fd6-blueberries']];
const LEICHT = {fleisch: 'cut-of-meat', milch: 'cheese-wedge', brot: 'bread', suess: 'cookie', getraenke: 'cup-with-straw', obst: 'basket', vorrat: 'steaming-bowl', wuerze: 'herb', fruehstueck: 'bowl-with-spoon', tk: 'snowflake'};
const sortiert = new Map();
const einsortieren = x => {
  const k = [x.n, x.t, !!x.b, x.w, x.s].join('|'); if (sortiert.has(k)) return sortiert.get(k);
  if (x.w) { const e = einordnen(x.n), w = WOERTER.find(y => y[0].test(x.n)), r = {abt: x.w, sym: w && w[1] === x.w && w[2] || x.s || e.sym || LEICHT[x.w], art: e.art, wort: e.wort}; sortiert.set(k, r); return r; }
  // Obst mit Markennamen ist bei Ebl Tiefkühlware, frisches steht dort ohne Marke
  const e = einordnen(x.n), art = e.art, w = WOERTER.find(y => y[0].test(x.n)), g = !w && x.m === 'ebl' && x.b && e.abt === 'obst' && !x.t ? 'tk' : GRUPPEN.find(y => y[0].test(x.t || ''))?.[1];
  // Der Name schlägt eine unpassende Gruppe, etwa Butter unter „Waschmittel“
  const abt = g && !(g === 'haushalt' && !w && e.sym && !['haushalt', 'drogerie', 'sonst'].includes(e.abt)) && !(g === 'haushalt' && w?.[1] === 'milch') ? g : w?.[1] || e.abt;
  const sym = w ? w[2] : e.sym && (e.abt === abt || ['obst', 'tk'].includes(abt)) ? e.sym : /Tee/.test(x.t) ? 'karton-5e9e5a-teapot' : LEICHT[abt];
  const r = {abt, sym, art, wort: e.wort}; sortiert.set(k, r); return r;
};
const plusTage = (t, n) => { const d = new Date(t + 'T12:00'); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const sonntag = () => plusTage(heute(), (7 - new Date().getDay()) % 7);
const angebotId = x => 'a-' + norm([x.m, x.b, x.n, x.g, x.ab].join(' ')).replace(/[^a-z0-9]+/g, '-');
const KREUZ = '<svg viewBox="0 0 24 24" class="z"><path d="M12 5v14M5 12h14"/></svg>', OK = '<svg viewBox="0 0 24 24" class="z"><path d="m5 13 4.5 4.5L19 7.5"/></svg>';
// Aldi und Ebl kommen aus angebote.js (täglicher Abruf), Rewe aus dem Kurzbefehl
const angeboteAller = () => [...(typeof ABRUF === 'undefined' ? [] : ABRUF.liste), ...(S.angebote?.rewe || []).flatMap(a => a.liste.map(x => ({...x, ab: a.ab, bis: a.bis})))];
const quelle = () => angeboteAller().filter(x => x.bis >= heute() && (markt === 'alle' || x.m === markt));
const spaeter = x => x.ab > sonntag();
const gueltig = () => quelle().filter(x => spaeter(x) === (woche === 'danach')).map(x => ({...x, id: angebotId(x), name: x.n, ...einsortieren(x)})).map(x => { const n = nachN(x.n); return S.bild[n] == null && !S.abt[n] ? x : {...x, sym: S.bild[n] ?? x.sym, abt: S.abt[n] || x.abt}; });
// Empfohlen: Grundnahrungsmittel und Dinge des täglichen Bedarfs. [Abteilung, Muster, gemeinsamer Name für gleich teure Sorten]
const BASIS = [['obst', /äpfel|(?<!granat)apfel|banane|birne|orange|mandarine|clementine|zitrone|traube|erdbeer|heidelbeer|himbeer|kiwi|avocado|tomate|gurke|(?<!kirsch)paprika|karotte|möhre|kartoffel|zwiebel|lauch|porree|knoblauch|(kopf|eisberg|römer|feld|romana)-?salat|romana|br[oc]+k?[ck]*oli|blumenkohl|zucchini|champignon|spinat|kohlrabi|suppengrün/i],
  ['brot', /brot|brötchen|toast|baguette|semmel/i], ['fleisch', /hackfleisch|(hähnchen|puten|geflügel)-?\s?(brust|innen)-?filet|schweine-?schnitzel|gulasch\b|kochschinken|wiener(?! art)|salam[ei]|aufschnitt|(?<!schwein[- ])lachsfilet|räucherlachs|bio-lachs/i],
  ['milch', /(voll|weide|h-|land|heu|alpen|butter|frisch)-?milch|\bmilch\b|butter\b|kerrygold(?!.*(cheddar|käse))|jogh?urt|skyr|quark\b|sahne|schmand|crème fra|frischkäse|hüttenkäse|buko|philadelphia|gouda|emmentaler|edamer|butterkäse|schnittkäse|käsescheiben|reibekäse|mozzarella|zottarella|\bfeta|hirtenkäse|parmesan|grana padano|hafer.*drink/i],
  ['fruehstueck', /haferflocken|müsli|kaffee|honig\b|(schwarz|grün|kräuter|früchte|pfefferminz|kamillen)-?(er )?tee\b|marmelade|konfitüre|cornflakes|krönung|prodomo|lavazza/i],
  ['vorrat', /nudeln|pasta\b|spaghett|fusilli|penne|ma[ck]+aroni|maccheroni|linguine|farfalle|rigatoni|tagliatelle|barilla/i, 'Nudeln'], ['vorrat', /reis\b|passata|polpa|passierte|tomaten|linsen|kidney|bohnen|kichererbsen|(gold|gemüse|zucker|dosen)mais|thunfisch|(gewürz|essig)gurken|pesto|brühe|bouillon/i],
  ['wuerze', /(oliven|raps|sonnenblumen)-?öl|essig|senf\b|tomatenmark|brühe|bouillon|\bsalz\b|pfeffer\b|ketchup|pesto/i], ['backen', /mehl|zucker|hefe|backpulver|haselnüsse|mandeln/i], ['tk', /spinat|gemüse|erbsen|beeren|brokkoli|fischstäbchen/i],
  ['getraenke', /kiste.*mineralwasser/i, 'Kiste Mineralwasser'], ['getraenke', /mineralwasser/i, 'Mineralwasser'], ['getraenke', /(apfel|orangen)-?saft/i]];
// Auch diese immer, unabhängig von der Abteilung und von „vegan“ im Namen
const IMMER = /tofu|hum+us|tempeh|oliven\b|sauerkraut|nüsse|nusskern|cashew|mandeln|walnu[sß]|haselnuss?kern|pistazien|kürbiskerne|sonnenblumenkerne|pinienkerne|couscous|bulgur|gurkinis|cornichons|(gewürz|essig)gurken|sojaso(ß|ss|uc)e|sojasauce|gewürzmischung|paprikapulver|\bwraps?\b|kokosmilch|studentenfutter|\btee\b|[a-zäöü]{4,}tee\b/i;
const IMMER_NICHT = /schoko|gebrannt|wasabi|teigmantel|creme|öl\b|\beis\b|jogh?urt|drink|riegel|müsli|muskat|kokosnüsse|eistee|eis-tee|kuchen|traum|aufstrich|schmelz|milchreis|likör/i;
// Besonderes und Zubereitetes empfiehlt die App erst, wenn ihr es selbst kauft
const NICHT = /schoko|choco|kakao|vanille|kuchen|keks|chips|snack|riegel|crunch|raclette(?!-kartoffel|«)|fondue|platte|pizza|burger|pudding|dessert|frucht|pfirsich|cordon|paniert|nuggets|mayo|spätzle|gnocchi|\beier|\bei\b|(kräuter|salz|knoblauch|erdnuss)-?butter|knoblauch(salami|brot|baguette)|meggle|block house|müllermilch|milch(reis|shake|schnitte)|eiskaffee|cappuccino|instant|graved|bbq mini|salat-?(kit|bowl|mix)|fertig|suppe\b|eintopf|ramen|pasta pot|frischkäsecreme|ziegen|schafs?(käse|milch)|kalbs|lamm|strohschwein|wagyu|iberico|trüffel|vegan|veggie|pflanzlich|(?<!sonnen)blume(?!nkohl)|strauß|orchidee|kalanchoe|\btopf|tulpe|\brosen\b|pflanze|smoothie/i;
const BEDARF = [0, /seife|dusch|shampoo|spülung|zahn(pasta|creme|bürste|seide)|mundspül|\bdeo|rasier|(hand|körper|gesichts)-?creme|bodylotion|sonnen(creme|milch)|watte|binden\b|tampons|slipeinlagen|pflaster|windeln|pampers|feucht(tücher|es)|taschentücher|toilettenpapier|klopapier|küchen(rolle|tücher|papier)|haushaltstücher|waschmittel|waschpulver|weichspüler|spülmittel|klarspüler|spülmaschine|geschirr|\b(tabs|caps|pods)\b|reiniger|schwämme|schwammtücher|müllbeutel|säcke|alufolie|frischhaltefolie|gefrierbeutel|backpapier|batterien\b|glühbirne|leuchtmittel|led-lampe|filtertüten|servietten|entkalker|colgate|elmex|zewa|tempo\b|persil|ariel|somat|finish|pril\b|fairy|lenor/i];
const KEIN_BEDARF = /gallseife|fleck|parfüm|parfum|make-?up|spender|halter|handtuch|geschirrset|-set\b/i;
const EI = /\beier|\bei\b|spätzle|mayo/i, ALKOHOL = /wein|bier|pils|radler|sekt|champagner|prosecco|secco|spritz|likör|\brum\b|\bgin\b|wodka|vodka|whisk|schnaps|amaretto|hugo|merlot|chardonnay|pinot|riesling|mix-getränk/i;
// Gelernt: etwas, das schon zweimal abgehakt wurde. Bei Fleisch und Käse muss auch der Name passen, sonst zöge „Käse“ jede Spezialität nach
const passt = (k, x, n) => {
  if (k.startsWith('n:')) return k.length > 5 && (n.includes(k.slice(2)) || n.includes(stamm(k.slice(2))));
  if (k !== x.art) return false;
  const a = KAT[k]; return !['fleisch', 'milch'].includes(x.abt) || [a.name, ...(a.auch || [])].some(y => n.includes(stamm(norm(y))));
};
const gelernt = (x, w) => {
  if (x.abt === 'suess' || EI.test(w) || x.abt === 'getraenke' && ALKOHOL.test(w)) return false;
  const n = norm(w);
  return Object.entries(S.oft || {}).some(([k, z]) => z >= OFT && passt(k, x, n) && (k.startsWith('n:') || !NICHT.test(w) || NICHT.test(KAT[k].name)));
};
// Abgewählt: ein einzelner Name („n:…“) oder eine ganze Art (Artikel des Katalogs)
// Dazugenommen (S.immer) funktioniert genauso. Der einzelne Name schlägt die ganze Art
const abgewaehlt = x => { const n = 'n:' + norm(x.n); return !!S.nie?.[n] || !S.immer?.[n] && !!x.art && !!S.nie?.[x.art]; };
const dazu = x => !!S.immer?.['n:' + norm(x.n)] || !!x.art && !!S.immer?.[x.art];
const basis = x => {
  if (abgewaehlt(x)) return false;
  const w = `${x.b || ''} ${x.n}${/Tee/.test(x.t || '') ? ' Tee' : ''}`;
  if (['drogerie', 'haushalt'].includes(x.abt) && BEDARF[1].test(w) && !KEIN_BEDARF.test(w)) return BEDARF;
  if (IMMER.test(w) && !IMMER_NICHT.test(w) && !['getraenke', 'drogerie', 'haushalt', 'tier', 'bau', 'sonst'].includes(x.abt)) return [0, 0, /tempeh/i.test(w) ? 'Tempeh' : /hum+us/i.test(w) ? 'Hummus' : ''];
  const y = NICHT.test(w) ? null : BASIS.filter(y => y[0] === x.abt && y[1].test(w)).sort((a, b) => !!b[2] - !!a[2])[0];
  return y || (dazu(x) || gelernt(x, w)) && [0, 0];
};
const empfohlen = l => {
  const da = new Map();
  for (const x of l) { const y = basis(x); if (!y) continue; const k = y[2] ? [y[2], x.m, x.b, x.g, x.p].join('|') : x.id, z = da.get(k); z ? z.push(x) : da.set(k, Object.assign([x], {titel: y[2]})); }
  return [...da.values()].map(z => { if (z.length < 2) return z[0]; const x = {...z[0], n: z.titel, name: z.titel, sorten: z.length}; return {...x, id: angebotId(x)}; }).map(x => gelernt(x, `${x.b || ''} ${x.n}`) ? {...x, oft: 1} : x);
};
// Vergleichspreis je kg, Liter oder Stück. Für Obst und Gemüse nach Stück hilft ein übliches Gewicht, angezeigt mit „ca.“
const GEWICHT = {zitronen: .12, limetten: .07, orangen: .2, 'gurke': .4, blumenkohl: 1, brokkoli: .5, kiwis: .09, avocado: .18, salat: .35, mango: .35, paprika: .18, zucchini: .25, aubergine: .3, knoblauch: .06, aepfel: .18, birnen: .18, bananen: .17};
const vergleich = x => {
  const s = (x.g || '').toLowerCase().replace(/(\d),(\d)/g, '$1.$2').replace('×', 'x');
  if (/bzw|,|oder/.test(s)) return null;
  const m = s.match(/^(ca\. )?(?:(\d+) x )?(\d+(?:\.\d+)?) (kg|g|l|ml|cl)\b/);
  if (m) { const n = (+m[2] || 1) * m[3] * {kg: 1, g: .001, l: 1, ml: .001, cl: .01}[m[4]]; return n > 0 ? {p: x.p / n, e: /g/.test(m[4]) ? 'kg' : 'l', ca: !!m[1], n} : null; }
  const st = s.match(/^(?:je |(\d+) )?(stück|st)\b/); if (!st) return null;
  const p = x.p / (+st[1] || 1), w = GEWICHT[x.art] && !/mini|bund/i.test(x.n) && GEWICHT[x.art];
  return w ? {p: p / w, e: 'kg', ca: true, geschaetzt: true} : {p, e: 'Stück'};
};
// Gleiches steht untereinander, das Günstigste zuerst. Austauschbares vergleicht die App über Sorten hinweg (alle Tomaten, alle Nudeln), sonst nur dieselbe Sorte (Gouda neben Gouda)
const TAUSCH = new Set('aepfel birnen orangen mandarinen zitronen limetten trauben erdbeeren tomaten gurke paprika kartoffeln zwiebeln champignons salat nudeln spaghetti dosentomaten thunfisch dosenmais ketchup mineralwasser milch butter hackfleisch quark skyr joghurt frischkaese mozzarella reibekaese olivenoel oel mehl zucker salz haferflocken waschmittel toilettenpapier taschentuecher kuechenrolle geschirrspueltabs'.split(' '));
const PLATZ = Object.fromEntries(ARTIKEL.map((a, i) => [a.id, i]));
const platz = x => KAT[x.art]?.abt === x.abt ? PLATZ[x.art] : 999;
const geordnet = l => {
  const gruppen = new Map();
  for (const x of l) { const v = vergleich(x), k = x.abt + '|' + (TAUSCH.has(x.art) ? x.art === 'spaghetti' ? 'nudeln' : x.art : x.art || x.wort ? (x.art || '') + '|' + (x.wort || '') : 'n|' + norm(x.n)), y = {...x, v}; gruppen.has(k) ? gruppen.get(k).push(y) : gruppen.set(k, [y]); }
  return [...gruppen.values()].map(g => {
    g.sort((a, b) => !a.v - !b.v || (a.v && b.v ? (a.v.e > b.v.e) - (a.v.e < b.v.e) || a.v.p - b.v.p : a.p - b.p));
    if (g.length > 1 && new Set(g.map(x => x.m)).size > 1 && g.every(x => x.v && x.v.e === g[0].v.e && !x.v.geschaetzt) && g[1].v.p - g[0].v.p > .004) g[0].best = 1;
    return g;
  }).sort((a, b) => platz(a[0]) - platz(b[0]) || (a[0].wort || a[0].n).localeCompare(b[0].wort || b[0].n, 'de')).flat();
};
// Laufende Angebote zu einem Artikel auf dem Zettel, das günstigste zuerst
let ablage = {k: ''};
const laufende = () => {
  const k = heute() + (S.angebote?.rewe || []).map(a => a.ab + a.liste.length).join();
  if (ablage.k !== k) ablage = {k, je: new Map(), l: angeboteAller().filter(x => x.bis >= heute() && x.ab <= heute()).map(x => ({...x, ...einsortieren(x), w: `${x.b || ''} ${x.n}`}))};
  return ablage;
};
// „Nudeln“ meint auch Spaghetti, „Saft“ auch Apfelsaft
const VERWANDT = {nudeln: ['spaghetti'], saft: ['apfelsaft', 'orangensaft'], oel: ['olivenoel'], fisch: ['lachs'], salat: ['feldsalat', 'rucola'], nuesse: ['walnuesse', 'haselnuesse', 'mandeln'], bier: ['alkoholfreies-bier']};
// Märkte sortieren manches anders ein als die App, etwa Klopapier unter Haushalt
const NACHBARN = [['drogerie', 'haushalt'], ['vorrat', 'wuerze', 'backen', 'fruehstueck'], ['fleisch', 'milch'], ['brot', 'fruehstueck'], ['suess', 'backen']];
const nah = (a, b) => a === b || NACHBARN.some(n => n.includes(a) && n.includes(b));
const angeboteFuer = a => {
  const {je, l} = laufende(); if (je.has(a.id)) return je.get(a.id);
  const e = KAT[a.id] ? {art: a.id} : einordnen(a.name), k = KAT[e.art], n = norm(a.name);
  // Allgemeines wie „Käse“ passt zu allem, was so heißt. „Tilsiter“ passt nur zu Tilsiter
  const allgemein = k && (KAT[a.id] || [k.name, ...(k.auch || [])].some(y => stamm(norm(y)) === e.wort));
  const eng = s => norm(s).replace(/[\s-]+/g, '');
  const r = geordnet(l.filter(x => ['drogerie', 'haushalt'].includes(x.abt) && KEIN_BEDARF.test(x.w) && !KEIN_BEDARF.test(a.name) ? false : allgemein ? nah(x.abt, k.abt) && (VERWANDT[k.id]?.includes(x.art) || passt(k.id, x, norm(x.w))) && (!NICHT.test(x.w) || NICHT.test(k.name)) : e.wort && x.wort === e.wort && nah(x.abt, e.abt) || n.length > 3 && eng(x.w).includes(eng(a.name)) && (!e.abt || e.abt === 'sonst' || nah(x.abt, e.abt))));
  const z = r.length > 1 && r.every(x => x.v) ? [...r].sort((x, y) => (x.v.e > y.v.e) - (x.v.e < y.v.e) || x.v.p - y.v.p) : r;
  je.set(a.id, z); return z;
};
const hinweisschild = a => { const l = angeboteFuer(a); return l.length ? `<span class="preis tipp2" aria-label="Im Angebot bei ${esc([...new Set(l.map(x => MAERKTE[x.m].name))].join(', '))}">${esc(MAERKTE[l[0].m].kurz)} ${euro(l[0].p).replace(' €', '')}</span>` : ''; };
let asuch = null; // null: Suche zu, sonst der Suchtext
const nurBasis = () => S.tipps !== 0 && asuch === null;
const trifft = x => { const q = norm(asuch), a = KAT[x.art]; return !q || norm(`${x.b || ''} ${x.n}`).includes(q) || !!a && [a.name, ...(a.auch || [])].some(y => norm(y).startsWith(q)) || Object.entries(VERWANDT).some(([k, v]) => v.includes(x.art) && norm(KAT[k].name).startsWith(q)); };
const sichtbar = () => geordnet(nurBasis() ? empfohlen(gueltig()) : asuch ? gueltig().filter(trifft) : gueltig());
// Zahl und Einheit bleiben in einer Zeile
const fest = g => (g || '').replace(/(\d) (?=[a-zäöü])/gi, '$1\u00a0');
const zeile = x => { const an = !!posten()[x.id]?.an;
  return `<button class="z2 ${an ? 'an' : ''}" data-a="${x.id}" aria-pressed="${an}" style="--f:${FARBE[x.abt]}">${bild(x)}<span class="t"><span class="n">${esc(x.n)}</span><span class="u">${esc([markt === 'alle' && MAERKTE[x.m].kurz, x.b, fest(x.g), x.sorten && `${x.sorten} Sorten`, x.oft && 'kauft ihr oft', woche === 'jetzt' && x.ab > heute() && 'ab ' + tag(x.ab)].filter(Boolean).join(', '))}</span>${x.v && (x.v.n !== 1 || x.best) && x.v.e !== 'Stück' || x.best ? `<span class="u gp">${x.v.ca ? 'ca. ' : ''}${euro(x.v.p)}${x.v.e === 'Stück' ? ' pro Stück' : '/' + x.v.e}${x.best ? ' <b>am günstigsten</b>' : ''}</span>` : ''}</span><span class="schild">${x.a ? `<s>${euro(x.a)}</s>` : ''}${euro(x.p)}</span><span class="ring" aria-hidden="true">${an ? OK : KREUZ}</span></button>`; };
const tag = t => { const [, m, d] = t.split('-'); return `${+d}.${+m}.`; };
const HOLEN = '<button type="button" id="holen">Rewe einfügen</button>';
// Erinnerung, wenn die Rewe-Angebote dieser Woche fehlen. Nur für alle, die sie schon einmal eingefügt haben
const montag = () => plusTage(heute(), -((new Date().getDay() + 6) % 7));
const reweFehlt = () => !!S.angebote?.rewe?.length && S.reweAus !== montag() && !S.angebote.rewe.some(a => a.ab <= heute() && a.bis >= heute());
const zeigePunkt = () => { const f = reweFehlt(), b = $('#zuangeboten'); b.classList.toggle('punkt', f); f ? b.setAttribute('aria-label', 'Angebote, die Rewe-Angebote dieser Woche fehlen noch') : b.removeAttribute('aria-label'); };
const erinnerung = () => woche === 'jetzt' && asuch === null && ['alle', 'rewe'].includes(markt) && reweFehlt() ? '<div class="erinnerung"><p>Die Rewe-Angebote dieser Woche fehlen noch.</p><button type="button" id="holen">Einfügen</button><button type="button" id="reweaus">Diese Woche nicht</button></div>' : '';
const zeigeAngebote = () => {
  const kommt = quelle().some(spaeter); if (!kommt) woche = 'jetzt';
  const alles = gueltig(), tipps = empfohlen(alles), g = sichtbar(), teile = ordnung().map(i => [i, g.filter(x => x.abt === i)]).filter(t => t[1].length), da = Object.keys(MAERKTE).filter(i => g.some(x => x.m === i));
  $('#ziel').innerHTML = S.listen.map(l => `<option value="${esc(l.id)}" ${l.id === S.akt ? 'selected' : ''}>${esc(l.name)}</option>`).join('');
  $('#maerkte').innerHTML = [['alle', 'Alle'], ...Object.entries(MAERKTE).map(([i, m]) => [i, m.name])].map(([i, n]) => `<button data-m="${i}" aria-pressed="${i === markt}">${n}</button>`).join('');
  $('#wochen').hidden = !kommt; $('#wochen').innerHTML = [['jetzt', 'Diese Woche'], ['danach', 'Nächste Woche']].map(([i, n]) => `<button data-w="${i}" aria-pressed="${i === woche}">${n}</button>`).join('');
  $('#auswahl').innerHTML = [[1, 'Empfohlen', tipps.length], [0, 'Alle Angebote', alles.length]].map(([i, n, z]) => `<button data-e="${i}" aria-pressed="${!!i === nurBasis()}">${n} <small>${z}</small></button>`).join('') + '<button type="button" id="alupe" aria-label="Angebote durchsuchen"><svg viewBox="0 0 24 24" class="z"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg></button>';
  $('#auswahl').hidden = asuch !== null; $('#asuchform').hidden = asuch === null;
  $('#sprung2').hidden = nurBasis() || !!asuch;
  $('#sprung2').innerHTML = teile.map(([i]) => `<button data-r="${i}">${esc(ABT[i].name)}</button>`).join('');
  const mahnung = erinnerung(), holen = !mahnung && (markt === 'alle' || markt === 'rewe') ? HOLEN : ''; zeigePunkt();
  $('#tafel').innerHTML = mahnung + (teile.length ? `<div class="zeit"><span>${woche === 'danach' ? 'Ab' : 'Bis'}: ${da.map(i => { const l = g.filter(x => x.m === i), ab = l.map(x => x.ab).sort()[0]; return `${MAERKTE[i].kurz} ${woche === 'danach' ? tag(ab) : tag(l.map(x => x.bis).sort().at(-1))}`; }).join(', ')}</span>${holen}</div>`
    + (neuling() && asuch === null ? `<p class="tipp">${nurBasis() ? 'Lange drücken blendet eine Empfehlung dauerhaft aus.' : 'Lange drücken nimmt ein Angebot in die Empfehlungen auf.'}</p>` : '')
    + teile.map(([i, h]) => `<section id="o-${i}"><h2>${esc(ABT[i].name)}</h2>${h.map(zeile).join('')}</section>`).join('')
    + (nurBasis() && Object.keys(S.nie || {}).length ? '<button type="button" id="nieliste">Ausgeblendete Empfehlungen</button>' : '')
    : asuch ? `<div class="leer"><h2>Nichts gefunden</h2><p>Zu „${esc(asuch)}“ gibt es ${markt === 'alle' ? 'gerade kein Angebot' : `bei ${MAERKTE[markt].name} gerade kein Angebot`}.</p></div>`
    : alles.length ? `<div class="leer"><h2>Keine Empfehlungen</h2><p>Unter den aktuellen Angeboten ist hier nichts für den täglichen Bedarf.</p>${holen}</div>`
    : `<div class="leer"><h2>Gerade keine Angebote</h2><p>${markt === 'rewe' ? 'Öffne deine Rewe-Angebotsseite in Safari, starte den Kurzbefehl und füge das Ergebnis hier ein.' : 'Neue Angebote erscheinen hier, sobald der Markt sie veröffentlicht.'}</p>${holen}</div>`);
  markiere();
};
// Setzt ein Angebot auf den Zettel. Steht der Artikel dort schon, tritt das Angebot an seine Stelle
const nimmAngebot = (x, alt) => {
  const l = posten(), id = x.id || angebotId(x), e = alt && l[alt];
  S.eigene[id] = {id, name: x.n, eigen: 1, abt: x.abt, sym: x.sym, angebot: {markt: MAERKTE[x.m].kurz, p: x.p, bis: x.bis}};
  l[id] = {an: 1, m: e?.m || x.g || '', z: e?.z || '', h: Date.now(), ...(e ? {statt: alt} : {})};
  if (e) { e.an = 0; fertig.delete(alt); melde(`${artikel(alt).name}: Angebot von ${MAERKTE[x.m].name} übernommen`, 'Beides behalten', () => { e.an = 1; delete l[id].statt; sichern(); neuZeichnen(); }); }
  else melde(`${x.n}: auf „${S.listen.find(y => y.id === S.akt).name}“ gesetzt`, 'Menge, Notiz', () => oeffne(id));
  sichern();
};
const stehtSchon = x => offene().map(([i]) => i).find(i => !S.eigene[i]?.angebot && angeboteFuer(artikel(i)).some(y => y.m === x.m && y.p === x.p && (angebotId(y) === x.id || x.sorten && y.art === x.art)));
const angebotTippen = id => {
  const x = sichtbar().find(y => y.id === id); if (!x) return;
  const l = posten(), p = l[id];
  if (p?.an) { const e = l[p.statt]; p.an = 0; if (e) e.an = 1; melde(`${x.n} von der Liste genommen`, 'Rückgängig', () => { p.an = 1; if (e) e.an = 0; sichern(); neuZeichnen(); }); }
  else nimmAngebot(x, stehtSchon(x));
  sichern(); zaehle(); const alt = document.querySelector(`#tafel [data-a="${id}"]`), f = document.activeElement === alt; alt.outerHTML = zeile(x); if (f) document.querySelector(`#tafel [data-a="${id}"]`).focus({preventScroll: true});
};
$('#tafel').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) angebotTippen(b.dataset.a); });
// Langes Drücken: eine Empfehlung künftig ausblenden, jedes andere Angebot künftig empfehlen
let nieX = null, nieUhr = 0, nieStart = null, nieLang = false;
const nieFragen = id => {
  nieX = sichtbar().find(y => y.id === id); if (!nieX) return;
  if (!basis(nieX)) return immerFragen();
  const a = KAT[nieX.art]; $('#dn-name').textContent = nieX.n;
  $('#dn-nur').hidden = !!nieX.sorten; $('#dn-art').hidden = !a || !nieX.sorten && norm(a.name) === norm(nieX.n); $('#dn-art').textContent = a ? `${a.name} gar nicht mehr empfehlen` : '';
  $('#d-nie').showModal();
};
// Beide Merklisten widersprechen sich nie: Was in die eine kommt, verschwindet aus der anderen
const merken = (wohin, k, name, satz) => {
  const vorher = JSON.stringify([S.nie || {}, S.immer || {}]), gegen = wohin === 'nie' ? 'immer' : 'nie';
  (S[wohin] ||= {})[k] = name; if (S[gegen]) { delete S[gegen][k]; delete S[gegen]['n:' + norm(nieX.n)]; }
  sichern(); document.querySelectorAll('dialog[open]').forEach(d => d.close()); zeigeAngebote();
  melde(satz, 'Rückgängig', () => { [S.nie, S.immer] = JSON.parse(vorher); sichern(); zeigeAngebote(); });
};
const nieSetzen = (k, name) => merken('nie', k, name, `${name} wird nicht mehr empfohlen`);
const immerSetzen = (k, name) => merken('immer', k, name, `${name} wird jetzt empfohlen`);
const immerFragen = () => {
  const a = KAT[nieX.art], gleich = !!a && norm(a.name) === norm(nieX.n);
  $('#di-name').textContent = nieX.n; $('#di-nur').textContent = gleich ? 'Empfehlen' : 'Nur dieses empfehlen';
  $('#di-art').hidden = !a || gleich || !nah(a.abt, nieX.abt); $('#di-art').textContent = a ? `${a.name} immer empfehlen` : '';
  $('#d-immer').showModal();
};
$('#di-nur').onclick = () => { const a = KAT[nieX.art]; a && norm(a.name) === norm(nieX.n) ? immerSetzen(nieX.art, a.name) : immerSetzen('n:' + norm(nieX.n), nieX.n); };
$('#di-art').onclick = () => immerSetzen(nieX.art, KAT[nieX.art].name);
$('#dn-nur').onclick = () => nieSetzen('n:' + norm(nieX.n), nieX.n);
$('#dn-art').onclick = () => nieSetzen(nieX.art, KAT[nieX.art].name);
const zeigeNie = () => { const l = Object.entries(S.nie || {}).sort((a, b) => a[1].localeCompare(b[1], 'de')); $('#dw-liste').innerHTML = l.map(([k, n]) => `<li><span>${esc(n)}</span><button type="button" data-k="${esc(k)}">Wieder zeigen</button></li>`).join('') || '<li>Nichts ausgeblendet</li>'; };
$('#dw-liste').addEventListener('click', e => { const k = e.target.dataset.k; if (k) { delete S.nie[k]; sichern(); zeigeNie(); } });
$('#d-wieder').addEventListener('close', () => { if (ansicht === 'angebote') zeigeAngebote(); });
$('#tafel').addEventListener('click', e => { if (e.target.id === 'reweaus') { S.reweAus = montag(); sichern(); zeigeAngebote(); } });
$('#tafel').addEventListener('click', e => { if (e.target.id === 'nieliste') { zeigeNie(); $('#d-wieder').showModal(); } });
$('#tafel').addEventListener('pointerdown', e => { nieLang = false; clearTimeout(nieUhr); const b = e.target.closest('[data-a]'); if (!b) return; nieStart = [e.clientX, e.clientY]; nieUhr = setTimeout(() => { nieLang = true; navigator.vibrate?.(12); nieFragen(b.dataset.a); }, 480); });
$('#tafel').addEventListener('pointermove', e => { if (nieStart && Math.hypot(e.clientX - nieStart[0], e.clientY - nieStart[1]) > 8) clearTimeout(nieUhr); });
for (const x of ['pointerup', 'pointercancel', 'pointerleave']) $('#tafel').addEventListener(x, () => clearTimeout(nieUhr));
$('#tafel').addEventListener('contextmenu', e => { if (e.target.closest('[data-a]')) e.preventDefault(); });
document.addEventListener('pointerdown', () => { if (nieLang && document.querySelector('#d-nie[open], #d-immer[open]')) nieLang = false; }, true);
document.addEventListener('click', e => { if (nieLang) { nieLang = false; e.stopPropagation(); e.preventDefault(); } }, true);
$('#maerkte').addEventListener('click', e => { const m = e.target.dataset.m; if (m) { markt = m; zeigeAngebote(); scrollTo(0, 0); } });
$('#auswahl').addEventListener('click', e => { if (e.target.closest('#alupe')) { asuch = ''; $('#asuche').value = ''; zeigeAngebote(); scrollTo(0, 0); $('#asuche').focus({preventScroll: true}); return; } const b = e.target.closest('[data-e]'); if (b) { S.tipps = +b.dataset.e; sichern(); zeigeAngebote(); scrollTo(0, 0); } });
$('#asuche').oninput = () => { asuch = $('#asuche').value.trim(); zeigeAngebote(); scrollTo(0, 0); };
$('#asuchform').onsubmit = e => { e.preventDefault(); $('#asuche').blur(); };
$('#azu').onclick = () => { asuch = null; zeigeAngebote(); scrollTo(0, 0); };
$('#wochen').addEventListener('click', e => { const w = e.target.dataset.w; if (w) { woche = w; zeigeAngebote(); scrollTo(0, 0); } });
$('#ziel').onchange = e => { S.akt = e.target.value; sichern(); meldungWeg(); zeigeAngebote(); zaehle(); };
/* Ergebnis des Kurzbefehls lesen: [Kategorie, Überschrift, ganzer Text] je Angebot */
const REWE_ABT = [[/obst|gemüse/i, 'obst'], [/bedientheke/i, 'fleisch', ['fleisch', 'milch']], [/kühlung/i, 'milch', ['milch', 'fleisch']], [/schnell/i, 'vorrat', ['vorrat', 'tk', 'fleisch', 'brot']], [/tiefkühl/i, 'tk'],
  [/frühstück/i, 'fruehstueck', ['fruehstueck', 'brot']], [/kochen|backen/i, 'vorrat', ['vorrat', 'wuerze', 'backen']], [/süßes/i, 'suess'], [/getränke|bier|wein/i, 'getraenke'], [/haushalt/i, 'haushalt'], [/drogerie/i, 'drogerie'], [/tier/i, 'tier'], [/freizeit/i, 'sonst']];
const zahl = t => +t.replace('.', '').replace(',', '.');
const reweAngebot = ([kat, kopf, text]) => {
  const m = kopf.match(/^(.*?),?\s*(?:[A-ZÄÖÜa-zäöü]*preis\s*)?(\d+,\d\d)\s*€(?:\s*statt\s*(\d+,\d\d)\s*€)?/);
  let n = kopf, p, a;
  if (m) { n = m[1]; p = zahl(m[2]); a = m[3] && zahl(m[3]); }
  else {
    const z = [...text.replace(/\([^)]*=[^)]*\)|Niedrigster Preis[^€]*€|\+\s*\d+,\d\d\s*€|zzgl\.[^€]*€/g, ' ').matchAll(/(\d+,\d\d)\s*€/g)].map(x => zahl(x[1]));
    if (!z.length) return null;
    p = Math.min(...z); a = z.length > 1 && Math.max(...z) > p ? Math.max(...z) : 0;
  }
  const g = text.match(/\bje\s+(\d+\s*x\s*)?(\d+(?:,\d+)?)[\s-]*(kg|g|ml|cl|l|St)(?![a-zäöü])/), st = /\bje (St|Bund)\b/.exec(text);
  const e = einordnen(n), r = REWE_ABT.find(x => x[0].test(kat));
  const w = !r ? e.abt : r[2]?.includes(e.abt) ? e.abt : r[1];
  return {m: 'rewe', n: n.replace(/\s*Fußnote.*$/, '').trim(), g: g ? `${g[1] ? g[1].trim() + ' ' : ''}${g[2]} ${g[3] === 'St' ? 'Stück' : g[3]}` : st ? (st[1] === 'St' ? '1 Stück' : '1 Bund') : '', p, ...(a ? {a} : {}), w, ...(e.sym ? {s: e.sym} : {}), fest: !!r};
};
const lies = roh => {
  const d = JSON.parse(roh.slice(roh.indexOf('{'), roh.lastIndexOf('}') + 1)); if (!d.rewe || !Array.isArray(d.a)) throw 0;
  const l = d.a.map(reweAngebot).filter(x => x && x.n), da = new Map();
  // Aktionsblöcke wiederholen Artikel. Die Fassung mit echter Kategorie gewinnt
  for (const x of [...l.filter(x => x.fest), ...l.filter(x => !x.fest)]) { const s = norm(x.n + x.g + x.p); if (!da.has(s)) da.set(s, x); }
  const t = [...(d.woche || '').matchAll(/(\d+)\.(\d+)\./g)].map(x => [+x[2], +x[1]]), j = new Date().getFullYear(), mon = new Date().getMonth() + 1;
  const iso = ([m, tg]) => `${mon > 10 && m < 3 ? j + 1 : mon < 3 && m > 10 ? j - 1 : j}-${String(m).padStart(2, '0')}-${String(tg).padStart(2, '0')}`;
  if (t.length < 2 || !da.size) throw 0;
  return {ab: iso(t[0]), bis: iso(t[1]), offen: d.offen || 0, liste: [...da.values()].map(({fest, ...x}) => x)};
};
$('#tafel').addEventListener('click', e => { if (e.target.id !== 'holen') return; $('#dh-text').value = ''; $('#dh-meldung').textContent = ''; $('#d-holen').showModal(); });
$('#dh-text').oninput = () => {
  const roh = $('#dh-text').value; if (!roh.trim()) return;
  try {
    const {offen, ...a} = lies(roh); S.angebote = {rewe: [...(S.angebote?.rewe || []).filter(x => x.ab !== a.ab && x.bis >= heute()), a]}; woche = a.ab > sonntag() ? 'danach' : 'jetzt'; sichern();
    $('#dh-meldung').textContent = `${a.liste.length} Angebote übernommen (gültig bis ${tag(a.bis)})` + (offen ? `. Noch nicht geladen: ${offen}. Scrolle die Rewe-Seite langsam bis unten und starte den Kurzbefehl noch einmal.` : '');
  } catch { $('#dh-meldung').textContent = 'Das ist nicht das Ergebnis des Kurzbefehls. Kopiere es bitte noch einmal.'; }
  $('#dh-text').value = '';
};
$('#d-holen').addEventListener('close', () => { if (ansicht === 'angebote') zeigeAngebote(); });
// Früher Eingetipptes, das die App inzwischen kennt, bekommt Bild und Abteilung nachträglich
for (const a of Object.values(S.eigene)) if (!a.angebot && a.abt === 'sonst' && !a.sym && !S.abt[a.id] && VOLL.has(norm(a.name))) Object.assign(a, einordnen(a.name));
// Schon früher gewählte Bilder und Abteilungen von Angeboten gelten ebenfalls für den Namen
for (const a of Object.values(S.eigene)) if (a.angebot) for (const o of [S.bild, S.abt]) if (o[a.id] != null) o[nachN(a.name)] ??= o[a.id];
// Erledigte oder entfernte Angebote nach einem Tag vergessen
for (const [id, a] of Object.entries(S.eigene)) if (a.angebot && !Object.values(S.posten).some(l => l[id] && (l[id].an || l[id].g > Date.now() - 864e5))) { delete S.eigene[id]; delete S.abt[id]; delete S.bild[id]; for (const l of Object.values(S.posten)) delete l[id]; }

/* ---------- Wechsel der Ansichten, auch über die Zurück-Taste ---------- */
let tief = false, listeOben = 0;
const zeige = was => {
  if (was === ansicht) return;
  const kat = was === 'katalog', neben = was !== 'liste';
  if (ansicht === 'liste') listeOben = scrollY;
  ansicht = was; if (neben) { raeumen(true); schlafen(); }
  if (kat) { wohl = vermutlich(); zuletzt = Object.entries(posten()).filter(([i, p]) => !wohl.includes(i) && p.g && !p.an && !S.eigene[i]?.angebot).sort((a, b) => b[1].g - a[1].g).map(x => x[0]); }
  for (const a of ['liste', 'katalog', 'angebote']) $('#' + a).hidden = a !== was;
  $('#zaehler').hidden = !neben; $('#zuangeboten').hidden = neben;
  $('#haupt').textContent = neben ? 'Fertig' : 'Artikel hinzufügen';
  meldungWeg();
  if (kat) { blaettern = false; ganzOffen.clear(); $('#suche').value = ''; suche(); zaehle(); scrollTo(0, 0); markiere(); } else if (neben) { treffer = null; asuch = null; zeigeAngebote(); zaehle(); scrollTo(0, 0); markiere(); } else { treffer = null; zeigeListe(); scrollTo(0, listeOben); }
};
const neuZeichnen = () => { if (ansicht === 'liste') zeigeListe(); else if (ansicht === 'angebote') { zeigeAngebote(); zaehle(); } else { treffer ? suche() : zeigeKatalog(); zaehle(); } };
$('#haupt').onclick = () => {
  if (ansicht === 'liste') { zeige('katalog'); tief = true; location.hash = 'hinzufuegen'; $('#suche').focus({preventScroll: true}); }
  else { zeige('liste'); if (tief) { tief = false; history.back(); } }
};
$('#zuangeboten').onclick = () => { zeige('angebote'); tief = true; location.hash = 'angebote'; };
addEventListener('hashchange', () => {
  const r = uebergabe(); if (r) { history.replaceState(null, '', location.pathname + location.search); document.querySelectorAll('dialog[open]').forEach(d => d.close()); zeige('katalog'); return oeffneRezept(r); }
  const z = {'#hinzufuegen': 'katalog', '#angebote': 'angebote'}[location.hash] || 'liste'; if (z === 'liste') tief = false; zeige(z); });

/* ---------- Meldung ---------- */
let mUhr = 0;
const melde = (text, knopf, tu) => {
  clearTimeout(mUhr); const m = $('#meldung'); m.hidden = false; m.firstElementChild.textContent = text;
  const b = m.lastElementChild; b.textContent = knopf; b.onclick = () => { meldungWeg(); tu(); };
  mUhr = setTimeout(meldungWeg, 5000);
};
const meldungWeg = () => { clearTimeout(mUhr); $('#meldung').hidden = true; };

/* ---------- Tippen und langes Drücken ---------- */
let lang = false, druck = 0, start = null;
for (const wo of ['#weg', '#regale']) {
  const el = $(wo);
  el.addEventListener('pointerdown', e => {
    lang = false; clearTimeout(druck); const k = e.target.closest('.k[data-id]'); if (!k) return;
    start = [e.clientX, e.clientY]; druck = setTimeout(() => { lang = true; navigator.vibrate?.(12); oeffne(k.dataset.id); }, 480);
  });
  el.addEventListener('pointermove', e => { if (start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 10) clearTimeout(druck); });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(t, () => clearTimeout(druck));
  el.addEventListener('contextmenu', e => { const k = e.target.closest('.k[data-id]'); if (!k) return; e.preventDefault(); clearTimeout(druck); if (!$('#d-artikel').open) { lang = true; oeffne(k.dataset.id); } });
  el.addEventListener('click', e => {
    const k = e.target.closest('.k'); if (!k) return;
    if ('v' in k.dataset) return zurueckholen(k.dataset.id);
    if (wo === '#weg') return abhaken(k.dataset.id);
    if (k.dataset.sorte) treffer.name = k.dataset.sorte;
    if (k.dataset.sorte || 'neu' in k.dataset) { hinzu(neuAnlegen(), '', true); $('#suche').value = ''; suche(); return; }
    antippen(k.dataset.id);
  });
}
$('#weg').addEventListener('click', e => { if (!e.target.closest('#klappe')) return; S.auf = !S.auf; sichern(); $('#klappe').setAttribute('aria-expanded', S.auf); $('#verlaufliste').hidden = !S.auf; if (S.auf) $('#verlauf').scrollIntoView({block: 'nearest'}); });
// Der Klick, der auf ein langes Drücken folgt, zählt nicht
document.addEventListener('pointerdown', () => { if (lang && $('#d-artikel').open) lang = false; }, true);
document.addEventListener('click', e => { if (lang) { lang = false; e.stopPropagation(); e.preventDefault(); } }, true);
$('#suche').addEventListener('input', suche);
$('#leeren').onclick = () => { $('#suche').value = ''; suche(); $('#suche').focus(); };
$('#suchform').addEventListener('submit', e => {
  e.preventDefault(); if (!treffer) { $('#suche').blur(); return; }
  if (treffer.erste) hinzu(treffer.erste, treffer.menge); else hinzu(neuAnlegen(), '', true);
  $('#suche').value = ''; suche();
});
$('#sprung').addEventListener('click', e => { const r = e.target.dataset.r; if (r) scrollTo({top: $('#r-' + r).getBoundingClientRect().top + scrollY - $('#katalog .kopf').offsetHeight}); });
$('#sprung2').addEventListener('click', e => { const r = e.target.dataset.r, k = $('#angebote .kopf'); if (r) scrollTo({top: $('#o-' + r).getBoundingClientRect().top + scrollY - k.offsetHeight - parseFloat(getComputedStyle(k).top)}); });
// Beim Scrollen nach unten macht sich der Kopf der Angebote klein, beim Scrollen nach oben ist er wieder da
let zuletztOben = 0;
addEventListener('scroll', () => {
  if (ansicht === 'angebote') {
    const k = $('#angebote .kopf'), d = scrollY - zuletztOben;
    k.style.setProperty('--weg', `${$('#maerkte').offsetTop - 4}px`);
    if (scrollY < 120 || d < -12) k.classList.remove('schmal'); else if (d > 12 && asuch === null) k.classList.add('schmal');
    if (Math.abs(d) > 12) zuletztOben = scrollY;
  }
  markiere();
}, {passive: true});

/* ---------- Dialog Artikel ---------- */
let dran = null;
const EINHEITEN = ['Stück', 'g', 'kg', 'l', 'Packung', 'Flasche', 'Dose', 'Bund', 'Kiste'];
const MEHRZAHL = {Packung: 'Packungen', Flasche: 'Flaschen', Dose: 'Dosen', Kiste: 'Kisten'};
const EINZAHL = Object.fromEntries(Object.entries(MEHRZAHL).map(([a, b]) => [b, a]));
const messe = t => { const m = t.trim().match(/^(\d+(?:[.,]\d+)?)?\s*(.*)$/); return {n: m[1] ? +m[1].replace(',', '.') : null, e: m[2]}; };
const fasse = (n, e) => n == null || n <= 0 ? '' : `${String(Math.round(n * 100) / 100).replace('.', ',')}${e ? ' ' + (n > 1 && MEHRZAHL[e] || n <= 1 && EINZAHL[e] || e) : ''}`;
const oeffne = id => {
  dran = id; const a = artikel(id), p = posten()[id];
  zeigeBild();
  const l = a.angebot ? [] : angeboteFuer(a);
  $('#da-angebote').hidden = !l.length; $('#da-angebote').innerHTML = `<h3>Gerade im Angebot</h3>${l.slice(0, 3).map((x, i) => `<button type="button" data-i="${i}" aria-label="${esc(`Angebot übernehmen: ${MAERKTE[x.m].name}, ${x.n}, ${euro(x.p)}`)}"><b>${esc(MAERKTE[x.m].name)}</b><span>${esc([x.n, x.b, fest(x.g)].filter(Boolean).join(', '))}${x.v && x.v.n !== 1 && x.v.e !== 'Stück' ? `<br>${x.v.ca ? 'ca. ' : ''}${euro(x.v.p)}/${x.v.e}` : ''}</span><b>${euro(x.p)}</b>${KREUZ}</button>`).join('')}${l.length > 3 ? `<p>und ${l.length - 3} weitere unter „Angebote“</p>` : ''}`;
  $('#da-name').textContent = a.name; $('#da-menge').value = p?.an ? p.m : ''; $('#da-notiz').value = p?.z || '';
  $('#da-abt').innerHTML = ordnung().map(i => `<option value="${i}" ${i === a.abt ? 'selected' : ''}>${esc(ABT[i].name)}</option>`).join('');
  $('#da-listefeld').hidden = !p?.an || S.listen.length < 2;
  $('#da-liste').innerHTML = S.listen.map(l => `<option value="${esc(l.id)}" ${l.id === S.akt ? 'selected' : ''}>${esc(l.name)}</option>`).join('');
  $('#da-weg').textContent = p?.an ? 'Entfernen' : a.eigen ? 'Artikel löschen' : 'Schließen';
  einheit(); meldungWeg(); $('#d-artikel').showModal(); $('#da-name').tabIndex = -1; $('#da-name').focus({preventScroll: true});
};
$('#da-angebote').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; const id = dran, x = angeboteFuer(artikel(id))[b.dataset.i]; $('#d-artikel').close(); nimmAngebot(x, posten()[id]?.an ? id : ''); neuZeichnen(); });
const einheit = () => { const e = messe($('#da-menge').value).e; $('#da-einheiten').innerHTML = EINHEITEN.map(x => `<button type="button" aria-pressed="${x === e || MEHRZAHL[x] === e}">${x}</button>`).join(''); };
const uebernimm = () => {
  const m = $('#da-menge').value.trim(), z = $('#da-notiz').value.trim(); let p = posten()[dran];
  if (!p && !m && !z) return;
  if (!p?.an && (m || z !== (p?.z || ''))) { setze(dran); p = posten()[dran]; fertig.delete(dran); $('#da-weg').textContent = 'Entfernen'; }
  p.m = m; p.z = z; sichern();
};
$('#da-menge').oninput = () => { einheit(); uebernimm(); }; $('#da-notiz').oninput = uebernimm;
const setzeMenge = t => { $('#da-menge').value = t; einheit(); uebernimm(); };
$('#d-artikel .menge').addEventListener('click', e => {
  const s = +e.target.dataset?.s; if (!s) return; const {n, e: eh} = messe($('#da-menge').value);
  const schritt = /^(g|ml)$/.test(eh) ? (n > 100 || s > 0 && n >= 100 ? 100 : 50) : /^(kg|l)$/.test(eh) ? .5 : 1;
  setzeMenge(fasse((n ?? (s > 0 ? 1 : 0)) + (n == null && s > 0 ? (eh ? 0 : 1) : s * schritt), eh));
});
$('#da-einheiten').addEventListener('click', e => { if (e.target.tagName !== 'BUTTON') return; const {n, e: alt} = messe($('#da-menge').value), neu = e.target.textContent, klein = /^(g|ml)$/;
  setzeMenge(alt === neu || MEHRZAHL[neu] === alt ? fasse(n, '') : fasse(n == null || klein.test(neu) !== klein.test(alt) && (klein.test(neu) || klein.test(alt)) ? (neu === 'g' ? 500 : 1) : n, neu)); });
$('#da-abt').onchange = e => { S.abt[dran] = e.target.value; if ((KAT[dran] || S.eigene[dran]).abt === e.target.value) delete S.abt[dran]; const a = S.eigene[dran]; if (a?.angebot) S.abt[nachN(a.name)] = e.target.value; sichern(); };
// Verschieben zählt nicht als Kauf. Menge und Notiz ziehen mit
$('#da-liste').onchange = e => {
  const id = dran, ziel = S.posten[e.target.value] ||= {}, p = posten()[id], vorher = ziel[id] && {...ziel[id]}, da = ziel[id]?.an ? ziel[id] : null, name = S.listen.find(l => l.id === e.target.value).name;
  ziel[id] = {...ziel[id], an: 1, m: p.m || da?.m || '', z: p.z || da?.z || '', h: Date.now()};
  p.an = 0; fertig.delete(id); sichern(); $('#d-artikel').close();
  melde(`${artikel(id).name} auf „${name}“ verschoben`, 'Rückgängig', () => { p.an = 1; if (vorher) ziel[id] = vorher; else delete ziel[id]; sichern(); neuZeichnen(); });
};
$('#da-weg').onclick = () => {
  const id = dran, p = posten()[id];
  if (p?.an) { $('#d-artikel').close(); fertig.delete(id); herunter(id); neuZeichnen(); }
  else if (S.eigene[id]) { delete S.eigene[id]; delete S.abt[id]; delete S.bild[id]; for (const l of Object.values(S.posten)) delete l[id]; fertig.delete(id); sichern(); $('#d-artikel').close(); neuZeichnen(); }
  else $('#d-artikel').close();
};
$('#d-artikel').addEventListener('close', neuZeichnen);

/* ---------- Dialog Bild ---------- */
const zeigeBild = () => { const a = artikel(dran); $('#da-bild').innerHTML = a.sym && SYMBOLE[a.sym] ? bild(a) : `<span class="lit">${esc([...a.name][0].toUpperCase())}</span>`; };
// Jedes Bild einmal, mit allen Namen, unter denen man es finden kann
const BILDLISTE = (() => {
  const m = new Map();
  for (const x of [...BILDER.slice(0, 11), ...ARTIKEL, ...BILDER.slice(11)]) { const e = m.get(x.sym) || {sym: x.sym, name: x.name, worte: []}; e.worte.push(x.name, ...(x.auch || [])); m.set(x.sym, e); }
  return [...m.values()].map(e => ({...e, worte: e.worte.map(norm)}));
})();
const zeigeBilder = () => {
  const q = norm($('#db-suche').value), a = artikel(dran), t = BILDLISTE.filter(e => !q || e.worte.some(w => w.includes(q)));
  $('#db-gitter').innerHTML = (q ? '' : `<button type="button" data-b="" aria-pressed="${!a.sym}" aria-label="Anfangsbuchstabe"><span class="lit">${esc([...a.name][0].toUpperCase())}</span></button>`)
    + t.map(e => `<button type="button" data-b="${e.sym}" aria-pressed="${e.sym === a.sym}" aria-label="${esc(e.name)}">${bild(e)}</button>`).join('') + (t.length ? '' : '<p>Kein passendes Bild gefunden.</p>');
};
$('#da-bild').onclick = $('#da-bildtext').onclick = () => { $('#db-suche').value = ''; zeigeBilder(); $('#d-bild').showModal(); $('#d-bild').scrollTop = 0; $('#db-t').tabIndex = -1; $('#db-t').focus({preventScroll: true}); };
$('#db-suche').oninput = zeigeBilder;
$('#db-gitter').onclick = e => { const b = e.target.closest('[data-b]'); if (!b) return; S.bild[dran] = b.dataset.b; const a = S.eigene[dran]; if (a?.angebot) S.bild[nachN(a.name)] = b.dataset.b; sichern(); zeigeBild(); $('#d-bild').close(); };

/* ---------- Dialog Listen ---------- */
let umbenennen = false, sicher = '';
const zeigeListen = () => {
  $('#dl-liste').innerHTML = S.listen.map(l => { const n = offene(l.id).length; return `<button type="button" data-l="${esc(l.id)}" aria-current="${l.id === S.akt}"><span>${esc(l.name)}</span><span>${n || ''}</span></button>`; }).join('');
  $('#dl-diese').textContent = S.listen.find(l => l.id === S.akt).name;
  $('#dl-loesch').hidden = S.listen.length < 2; $('#dl-alle').hidden = !offene().length;
  $('#dl-loesch').textContent = sicher === 'loesch' ? 'Liste mit allen Einträgen wirklich löschen?' : 'Liste löschen';
  $('#dl-loesch').className = sicher === 'loesch' ? 'sicher' : '';
  $('#dl-name').placeholder = umbenennen ? 'Neuer Name' : 'Neue Liste'; $('#dl-neu .rund').textContent = umbenennen ? '✓' : '+';
  $('#dl-neu .rund').ariaLabel = umbenennen ? 'Namen übernehmen' : 'Liste anlegen';
};
$('#listenknopf').onclick = () => { raeumen(true); umbenennen = false; sicher = ''; $('#dl-name').value = ''; zeigeListen(); $('#d-listen').showModal(); $('#dl-t').tabIndex = -1; $('#dl-t').focus(); };
$('#dl-liste').onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; S.akt = b.dataset.l; sichern(); listeOben = 0; $('#d-listen').close(); scrollTo(0, 0); };
$('#dl-neu').onsubmit = e => {
  e.preventDefault(); const n = $('#dl-name').value.trim(); if (!n) return;
  if (umbenennen) S.listen.find(l => l.id === S.akt).name = n; else { const id = 'l' + Date.now().toString(36); S.listen.push({id, name: n}); S.posten[id] = {}; S.akt = id; }
  umbenennen = false; $('#dl-name').value = ''; sichern(); zeigeListen();
};
$('#dl-um').onclick = () => { umbenennen = true; zeigeListen(); $('#dl-name').value = $('#dl-diese').textContent; $('#dl-name').focus(); };
$('#dl-alle').onclick = () => {
  const l = offene(), jetzt = Date.now(); for (const [id, p] of l) { p.an = 0; p.vor = p.g; p.g = jetzt; zaehleKauf(id, 1); }
  sichern(); $('#d-listen').close(); melde(`${l.length} Artikel erledigt`, 'Rückgängig', () => { for (const [id, p] of l) { p.an = 1; p.g = p.vor; zaehleKauf(id, -1); } sichern(); neuZeichnen(); });
};
$('#dl-loesch').onclick = () => { if (sicher !== 'loesch') { sicher = 'loesch'; return zeigeListen(); } S.listen = S.listen.filter(l => l.id !== S.akt); delete S.posten[S.akt]; S.akt = S.listen[0].id; sicher = ''; sichern(); zeigeListen(); };
$('#d-listen').addEventListener('close', neuZeichnen);

/* ---------- Dialog Reihenfolge ---------- */
const zeigeOrdnung = () => { $('#do-liste').innerHTML = ordnung().map(i => `<li data-a="${i}" style="--f:${FARBE[i]}"><span>${esc(ABT[i].name)}</span><button type="button" aria-label="${esc(ABT[i].name)} verschieben, auch mit den Pfeiltasten"><svg viewBox="0 0 24 24" class="z"><path d="M5 9h14M5 15h14"/></svg></button></li>`).join(''); };
const merkeOrdnung = () => { S.ordnung = [...document.querySelectorAll('#do-liste li')].map(l => l.dataset.a); sichern(); };
$('#dl-ordnung').onclick = () => { $('#d-listen').close(); zeigeOrdnung(); $('#d-ordnung').showModal(); $('#d-ordnung').scrollTop = 0; };
$('#do-zurueck').onclick = () => { S.ordnung = null; sichern(); zeigeOrdnung(); };
let zug = null;
$('#do-liste').addEventListener('pointerdown', e => {
  const g = e.target.closest('button'); if (!g) return; e.preventDefault(); g.setPointerCapture(e.pointerId);
  zug = {li: g.closest('li'), y: e.clientY}; zug.li.classList.add('zieht');
  const lauf = () => { if (!zug) return; const d = $('#d-ordnung'), r = d.getBoundingClientRect(), v = zug.y < r.top + 90 ? -7 : zug.y > r.bottom - 90 ? 7 : 0; if (v) { d.scrollTop += v; rueck(); } requestAnimationFrame(lauf); }; lauf();
});
// Verschoben werden die Nachbarn, damit der Finger die gegriffene Zeile nicht verliert
const rueck = () => {
  const {li, y} = zug, vor = li.previousElementSibling, nach = li.nextElementSibling;
  if (vor && y < vor.getBoundingClientRect().top + 24) li.after(vor); else if (nach && y > nach.getBoundingClientRect().top + 24) li.before(nach); else return;
  rueck();
};
$('#do-liste').addEventListener('pointermove', e => { if (zug) { zug.y = e.clientY; rueck(); } });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('#do-liste').addEventListener(t, () => { if (zug) { zug.li.classList.remove('zieht'); zug = null; merkeOrdnung(); } });
$('#do-liste').addEventListener('keydown', e => {
  const li = e.target.closest('li'), d = {ArrowUp: 'previousElementSibling', ArrowDown: 'nextElementSibling'}[e.key]; if (!d) return; e.preventDefault();
  const n = li[d]; if (!n) return; e.key === 'ArrowUp' ? n.before(li) : n.after(li); e.target.focus(); merkeOrdnung();
});
$('#d-ordnung').addEventListener('close', neuZeichnen);
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) d.close(); } }));

/* ---------- Zutaten einfügen ---------- */
// Liest eine kopierte Zutatenliste. Alles nach festen Regeln auf dem Gerät, nichts verlässt das Handy
const BRUCH = {'½': .5, '¼': .25, '¾': .75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': .125};
const EINHEITEN2 = {g: 'gramm|gr|g', kg: 'kilogramm|kilo|kg', ml: 'milliliter|ml', l: 'liter|l', cl: 'cl', dl: 'dl', EL: 'esslöffel|eßlöffel|el', TL: 'teelöffel|tl', Prise: 'prisen|prise|pr', Msp: 'messerspitzen|messerspitze|msp', Zehe: 'zehen|zehe', Bund: 'bund|bd', Dose: 'dosen|dose|ds',
  Packung: 'packungen|packung|päckchen|pckg|pck|pkt|pkg|paket|pakete|tüten|tüte', Becher: 'becher', Glas: 'gläser|glas', Scheibe: 'scheiben|scheibe', Stück: 'stück|stücke|stk|st', Stange: 'stangen|stange', Zweig: 'zweige|zweig|stiele|stiel|stängel', Blatt: 'blätter|blatt', Handvoll: 'handvoll|hand voll', Tasse: 'tassen|tasse',
  Würfel: 'würfel', Kopf: 'köpfe|kopf', Knolle: 'knollen|knolle', Spritzer: 'spritzer', Schuss: 'schuss', Flasche: 'flaschen|flasche', Beutel: 'beutel', Tropfen: 'tropfen', cm: 'cm', Kugel: 'kugeln|kugel', Kiste: 'kisten|kiste', Rolle: 'rollen|rolle'};
const EINH = Object.values(EINHEITEN2).join('|'), einheitVon = s => Object.entries(EINHEITEN2).find(([, r]) => r.split('|').includes(s.toLowerCase()))?.[0] || '';
const KUECHE = new Set(['EL', 'TL', 'Prise', 'Msp', 'Zehe', 'Zweig', 'Blatt', 'Handvoll', 'Spritzer', 'Schuss', 'Tropfen', 'cm', 'Tasse']);
const MEHR2 = {Dose: 'Dosen', Packung: 'Packungen', Glas: 'Gläser', Scheibe: 'Scheiben', Stange: 'Stangen', Kopf: 'Köpfe', Flasche: 'Flaschen', Kugel: 'Kugeln', Kiste: 'Kisten', Rolle: 'Rollen'};
const Z = '\\d+\\s+\\d\\/\\d|\\d+\\/\\d|\\d+(?:[.,]\\d+)?\\s?[½¼¾⅓⅔⅛]|\\d+(?:[.,]\\d+)?|[½¼¾⅓⅔⅛]';
const VORN2 = new RegExp(`^(${Z})(?:\\s*(?:-|–|—|bis)\\s*(${Z}))?\\s*(?:(?:(?:kleine|große|mittelgroße|mittlere|kl|gr|gestrichene?|gehäufte?)[rsn]?\\.?\\s+)?(${EINH})(?=[\\s.)]|$)\\.?)?\\s*(.*)$`, 'i');
const HINTEN2 = new RegExp(`^(.*?[a-zäöüß)])[\\s:–—|-]*\\(?(?:ca\\.?\\s*)?(${Z})\\s*(${EINH})?\\.?\\)?$`, 'i');
const wert = s => { let m = s.match(/^(\d+)\s+(\d)\/(\d)$/); if (m) return +m[1] + m[2] / m[3]; m = s.match(/^(\d+)\/(\d+)$/); if (m) return m[1] / m[2]; m = s.match(/^(\d+(?:[.,]\d+)?)?\s?([½¼¾⅓⅔⅛])?$/); return (m?.[1] ? +m[1].replace(',', '.') : 0) + (BRUCH[m?.[2]] || 0); };
const BEIWORT = /^(frisch|gehackt|gerieben|klein|gro(ß|ss)|mittelgroß|mittler|getrocknet|gemahlen|geschält|gewürfelt|geschnitten|weich|kalt|warm|lauwarm|heiß|flüssig|zerlassen|reif|fein|grob|dick|dünn|ganz|gekocht|gut|neutral|beliebig|etwas|wenig|evtl\.?|eventuell|ggf\.?|optional|einig|ein|gestrichen|gehäuft|gepresst|gehobelt|geröstet|unbehandelt|festkochend|entsteint|tiefgekühlt|tk|bio)(e|er|es|en|em|n)?$/i;
const SONDER = {ei: 'Eier', eigelb: 'Eier', eigelbe: 'Eier', eidotter: 'Eier', eiweiss: 'Eier', eiweisse: 'Eier', knoblauchzehe: 'Knoblauch', knoblauchzehen: 'Knoblauch', zitronenschale: 'Zitronen', zitronenabrieb: 'Zitronen', paprikaschote: 'Paprika', paprikaschoten: 'Paprika', lorbeerblatt: 'Lorbeerblätter', suppengemuse: 'Suppengrün', butterflocken: 'Butter', speiseol: 'Öl', pflanzenol: 'Öl', nudeln: 'Nudeln'};
const DAHEIM = new Set(['salz', 'pfeffer', 'zucker', 'mehl', 'oel', 'olivenoel', 'gewuerze']);
const KEINE = /^((leitungs|nudel|koch|salz|eis)?wasser|zahnstocher|alufolie|backpapier|küchengarn|fett für die form)$/i;
const NEBENHER = /\b(minuten?|min\.?|stunden?|std\.?|kcal|kalorien|kj|schwierigkeit|niveau|ober-?\/?unterhitze|umluft|°c?|vorbereitungszeit|arbeitszeit|gesamtzeit|zubereitungszeit|kochzeit|backzeit|nährwerte?|eiweiß pro|bewertung)\b/i;
const bekannt = name => { const n = norm(name); return VOLL.get(n) || VOLL.get(stamm(n)); };
const saeubern = s => {
  let n = s.replace(/\([^)]*\)/g, ' ').replace(/[*_`#]/g, '').replace(/\s+/g, ' ').trim();
  const saft = n.match(/^(?:der |den )?(?:saft|abrieb|schale)(?: und (?:abrieb|schale|saft))? (?:von |einer |eines |aus )+(?:(?:einer|1|½|halben) )*(.+)$/i); if (saft) n = saft[1];
  n = n.split(/,|;| oder | bzw\.? | \/ /)[0].replace(/\s(als|zum|zur|für|nach|à|je|aus dem|in|mit|ohne|plus|n\. ?b\.).*$/i, m => bekannt(n) ? m : '').replace(/^(von|vom|der|die|das|den|dem)\s+/i, '').replace(/[\s.:–-]+$/, '').trim();
  while (n.includes(' ') && !bekannt(n) && BEIWORT.test(n.split(' ')[0])) n = n.slice(n.indexOf(' ') + 1);
  // „Zwiebeln gewürfelt“, „Hackfleisch gemischt“
  while (n.includes(' ') && !bekannt(n) && /^[a-zäöü]/.test(n.split(' ').at(-1))) n = n.slice(0, n.lastIndexOf(' '));
  return n;
};
const zutat = z => {
  const roh = z.replace(/\s+/g, ' ').trim(); let t = roh.replace(/^(ca\.?|etwa|circa|rund|evtl\.?|eventuell|optional:?|nach belieben|etwas)\s+/i, ''), n = null, e = '', name = t;
  let m = t.match(VORN2);
  if (m && m[4]) { n = wert((m[2] || m[1]).trim()); e = m[3] ? einheitVon(m[3]) : ''; name = m[4].replace(/^(?:\)|von|vom|an)\s+/i, ''); }
  else if (m = t.match(HINTEN2)) { n = wert(m[2].trim()); e = m[3] ? einheitVon(m[3]) : ''; name = m[1]; }
  else if (m = t.match(new RegExp(`^(?:eine?n?|1)\\s+(${EINH})\\s+(.+)$`, 'i'))) { n = 1; e = einheitVon(m[1]); name = m[2]; }
  // „1 Dose Tomaten (400 g)“ bleibt eine Dose
  name = saeubern(name); if (!name || !/[a-zäöü]{2}/i.test(name)) return null;
  const k = norm(name); if (KEINE.test(name)) return null;
  if (/^knoblauchzehen?$/.test(k)) e = 'Zehe';
  name = SONDER[k] || name;
  if (e === 'Dose') { if (/tomaten?$/i.test(name) && !/passiert|gehackt|geschält|stückig/i.test(name)) name = 'Dosentomaten'; else if (/^mais$/i.test(name)) name = 'Dosenmais'; }
  let zusatz = ''; const kart = name.match(/^((?:vorwiegend )?(?:fest|mehlig)kochend)e[rn]? kartoffeln?$/i), rot = /^rote zwiebeln?$/i.test(name); if (kart) { zusatz = kart[1].toLowerCase(); name = 'Kartoffeln'; } else if (rot) { zusatz = 'rot'; name = 'Zwiebeln'; }
  const v = bekannt(name), o = einordnen(name), id = v && !v.name ? v.art : ''; name = v ? v.name || KAT[v.art].name : name[0].toUpperCase() + name.slice(1);
  return {roh, n, e, name, id, abt: v ? v.abt : o.abt, sym: v ? v.sym : o.sym, art: v ? v.art : o.art, sicher: !!v || n != null || o.abt !== 'sonst', zusatz, zahl: n != null};
};
const leseRezept = text => {
  let t = text.replace(/\r/g, '').replace(/\u00a0/g, ' ').replace(/\u00ad/g, '').replace(/\((n|en|er|e|s)\)/g, '$1').replace(/([a-zäöü])\/(n|en|er|e)\b/g, '$1$2'), portionen = 0;
  const p = t.match(/(?:für|ergibt|portionen:?|personen:?)?\s*(\d+)\s*(?:[-–]\s*\d+\s*)?(?:personen|portionen|person|portion|port\.)/i) || t.match(/(?:portionen|personen)\s*:?\s*(\d+)/i) || t.match(/zutaten\s+für\s+(\d+)/i); if (p) portionen = +p[1];
  let z = t.split('\n').map(x => x.replace(/^\s*\|/, '').replace(/\|\s*$/, '').replace(/\s*[|\t]\s*/g, ' ').replace(/^\s*(?:[-–—•·*▪◦‣☐☑✓✔]|\[[ x]?\]|\d+[.)](?=\s))+\s*/i, m => /\d/.test(m) ? '\u0001' : '').replace(/\*\*|__/g, '').trim()).filter(x => x && !/^[-:\s|]+$/.test(x));
  // Bei einem ganzen Rezept zählt nur der Teil zwischen „Zutaten“ und „Zubereitung“
  const von = z.findIndex(x => /^\u0001?#*\s*zutaten\b/i.test(x)); if (von >= 0) z = z.slice(von).map((x, i) => i ? x : x.replace(/^\u0001?#*\s*zutaten(liste)?\b[^:]*:?/i, '')).filter(Boolean);
  const bis = z.findIndex(x => /^\u0001?#*\s*(\d+\.\s*)?(zubereitung|anleitung|so geht|so wird|arbeitsschritte|schritte?\b|zubereiten|nährwerte|tipps?\b|serviervorschlag|hinweise?\b)/i.test(x)); if (bis > 0) z = z.slice(0, bis);
  // Alles in einer Zeile: „500 g Mehl, 2 Eier, 250 ml Milch“
  z = z.flatMap(x => { const s = x.split(/[,;]\s+/); return s.length > 1 && (s.filter(y => /^\u0001?\s*[\d½¼¾⅓⅔]/.test(y)).length > 1 || z.length === 1) ? s : [x]; });
  // Menge und Name in getrennten Zeilen
  const nurMenge = new RegExp(`^(?:ca\\.?\\s*)?(?:${Z})\\s*(?:${EINH})?\\.?$`, 'i'), zeilen = [];
  for (let i = 0; i < z.length; i++) zeilen.push(nurMenge.test(z[i]) && z[i + 1] && !nurMenge.test(z[i + 1]) ? z[i] + ' ' + z[++i] : z[i]);
  const l = [];
  zeilen.forEach((x, i) => {
    const nummer = x.startsWith('\u0001'); x = x.replace(/^\u0001/, '').replace(/^#+\s*/, '');
    if (/:$/.test(x) || /^(für (den|die|das|dem)|zum|außerdem|sonstiges)\b/i.test(x) && !/\d/.test(x) || /^(\d+\s*(-\s*\d+\s*)?)?(personen|portionen|person|portion)\b|^für \d+/i.test(x) || NEBENHER.test(x)) return;
    const w = x.split(/\s+/).length; if (nummer && w > 5 || w > 7 && /[.!]$/.test(x) || w > 14) return;
    if (/^(menge|zutat(en)?|einheit)( (menge|zutat(en)?|einheit))*$/i.test(x)) return;
    // „Salz, Pfeffer und Muskatnuss“ sind drei
    const reihe = /\d/.test(x) ? [] : x.split(/,\s*| und | & | sowie /i).filter(Boolean), teile = reihe.length > 1 && reihe.filter(y => bekannt(saeubern(y))).length > reihe.length / 2 ? reihe : [x];
    for (const y of teile) { const a = zutat(y); if (a) { if (!i && !a.zahl && zeilen.length > 3) a.sicher = false; l.push(a); } }
  });
  // Dasselbe zweimal, etwa Butter für Teig und Belag
  const da = new Map();
  for (const a of l) { const k = a.id || norm(a.name), b = da.get(k); if (!b) da.set(k, a); else { const s = summe([b.n, b.e], [a.n, a.e]); if (s) [b.n, b.e] = s; else b.dazu = [...(b.dazu || []), [a.n, a.e]]; b.roh += ' + ' + a.roh; b.sicher ||= a.sicher; } }
  return {portionen, l: [...da.values()]};
};
// Mengen zusammenzählen, wo es geht
const GRUND = {g: ['g', 1], kg: ['g', 1000], ml: ['ml', 1], l: ['ml', 1000], cl: ['ml', 10], dl: ['ml', 100], '': ['', 1], Stück: ['', 1]};
const summe = ([a, x], [b, y]) => { if (a == null && b == null) return [null, '']; if (a == null || KUECHE.has(x)) return [b, y]; if (b == null || KUECHE.has(y)) return [a, x]; if (x === y) return [a + b, x]; const p = GRUND[x], q = GRUND[y]; return p && q && p[0] === q[0] ? [a * p[1] + b * q[1], p[0]] : null; };
const kaufmenge = (n, e, f = 1) => {
  if (n == null || KUECHE.has(e)) return ''; n *= f;
  if (GRUND[e] && GRUND[e][0]) { n *= GRUND[e][1]; e = GRUND[e][0]; if (n >= 1000) { n /= 1000; e = e === 'g' ? 'kg' : 'l'; n = Math.ceil(n * 20 - .001) / 20; } else n = n < 20 ? Math.ceil(n - .001) : Math.ceil(n / 5 - .001) * 5; }
  else n = Math.ceil(n - .01);
  return `${String(Math.round(n * 100) / 100).replace('.', ',')}${e ? ' ' + (n > 1 && MEHR2[e] || e) : ''}`;
};
let rz = null; // {portionen, ziel, l}
const rzName = a => a.id || 'n:' + norm(a.name), rzMenge = a => [kaufmenge(a.n, a.e, rz.ziel / (rz.portionen || 1)), ...(a.dazu || []).map(([n, e]) => kaufmenge(n, e, rz.ziel / (rz.portionen || 1)))].filter(Boolean).join(' + ');
const lies2 = text => {
  const r = leseRezept(text); rz = {...r, ziel: r.portionen || 1};
  for (const a of rz.l) { const g = S.daheim?.[rzName(a)]; a.ja = a.sicher && (g == null ? !DAHEIM.has(a.id || a.art) && !(a.art === 'kraeuter' && ['TL', 'Prise', 'Msp'].includes(a.e)) : !g); }
  zeigeRezept();
};
const zeigeRezept = () => {
  const l = rz?.l || [], sicher = l.filter(a => a.sicher), rest = l.filter(a => !a.sicher), n = l.filter(a => a.ja).length, leer = !$('#dr-text').value.trim();
  $('#dr-eingabe').hidden = l.length > 0 && !$('#d-rezept').classList.contains('bearbeiten'); $('#dr-vorschau').hidden = !l.length;
  $('#dr-meldung').textContent = !leer && !l.length ? 'Darin habe ich keine Zutaten gefunden. Am besten klappt es mit einer Zutat pro Zeile.' : '';
  $('#dr-portionen').textContent = rz?.portionen ? `${rz.ziel} ${rz.ziel === 1 ? 'Portion' : 'Portionen'}` : rz ? (rz.ziel === .5 ? 'Halbe Menge' : rz.ziel === 1 ? 'Menge wie im Rezept' : `${rz.ziel}-fache Menge`) : '';
  const zeile2 = a => { const m = rzMenge(a), i = l.indexOf(a), p = posten()[a.id || eigenId(a.name)]; return `<button type="button" class="rz ${a.ja ? 'an' : ''}" data-z="${i}" aria-pressed="${a.ja}" style="--f:${FARBE[a.abt]}">${bild(a)}<span class="t"><b>${esc(a.name)}</b><span>${esc([a.roh === a.name ? '' : a.roh, p?.an && 'steht schon auf der Liste'].filter(Boolean).join(', '))}</span></span><span class="rm">${esc(m)}</span><span class="ring" aria-hidden="true">${a.ja ? OK : KREUZ}</span></button>`; };
  $('#dr-liste').innerHTML = sicher.map(zeile2).join('') + (rest.length ? `<h3>Nicht sicher erkannt</h3>${rest.map(zeile2).join('')}` : '');
  $('#dr-los').textContent = n ? `${n} auf die Liste` : 'Nichts gewählt'; $('#dr-los').disabled = !n; $('#dr-los').hidden = !l.length;
};
const eigenId = name => Object.values(S.eigene).find(a => !a.angebot && norm(a.name) === norm(name))?.id;
const oeffneRezept = text => { rz = null; $('#dr-text').value = text || ''; $('#d-rezept').classList.remove('bearbeiten'); $('#dr-t').textContent = `Zutaten auf „${S.listen.find(l => l.id === S.akt).name}“`; if (text) lies2(text); else zeigeRezept(); $('#suche').blur(); $('#d-rezept').showModal(); $('#d-rezept').scrollTop = 0; };
$('#dr-text').oninput = e => { if (e.inputType === 'insertFromPaste' || !$('#d-rezept').classList.contains('bearbeiten')) $('#d-rezept').classList.toggle('bearbeiten', e.inputType !== 'insertFromPaste'); lies2($('#dr-text').value); };
$('#dr-holen').onclick = async () => { try { const t = await navigator.clipboard.readText(); if (!t.trim()) throw 0; $('#dr-text').value = t; $('#d-rezept').classList.remove('bearbeiten'); lies2(t); } catch { $('#dr-meldung').textContent = 'Das hat nicht geklappt. Tippe lange in das Feld und wähle „Einsetzen“.'; } };
$('#dr-aendern').onclick = () => { $('#d-rezept').classList.add('bearbeiten'); zeigeRezept(); $('#dr-text').focus(); };
$('#dr-weniger').onclick = () => { rz.ziel = rz.portionen ? Math.max(1, rz.ziel - 1) : rz.ziel <= 1 ? .5 : rz.ziel - 1; zeigeRezept(); };
$('#dr-mehr').onclick = () => { rz.ziel = rz.ziel < 1 ? 1 : rz.ziel + 1; zeigeRezept(); };
$('#dr-liste').addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (!b) return; const a = rz.l[b.dataset.z]; a.ja = !a.ja; a.selbst = 1; const oben = $('#d-rezept').scrollTop; zeigeRezept(); $('#d-rezept').scrollTop = oben; document.querySelector(`#dr-liste [data-z="${b.dataset.z}"]`).focus({preventScroll: true}); });
$('#dr-los').onclick = () => {
  const l = posten(), vorher = JSON.stringify([l, S.eigene]), liste = S.akt; let n = 0;
  for (const a of rz.l) {
    // Was du ab- oder anwählst, merkt sich die App für das nächste Rezept
    if (a.selbst) (S.daheim ||= {})[rzName(a)] = !a.ja;
    if (!a.ja) continue; n++;
    let id = a.id || eigenId(a.name);
    if (!id) { id = 'e-' + norm(a.name).replace(/[^a-z0-9]+/g, '-'); if (S.eigene[id]) id += '-' + Date.now().toString(36); S.eigene[id] = {id, name: a.name, eigen: 1, abt: a.abt, sym: a.sym, ...(a.art ? {art: a.art} : {})}; }
    // Steht statt des Artikels schon ein Angebot auf der Liste, kommt die Menge dort dazu
    const ziel = l[id]?.an ? id : Object.keys(l).find(i => l[i].an && l[i].statt === id) || id, m = rzMenge(a), war = l[ziel]?.an ? l[ziel].m : null;
    if (war == null) { setze(id, m); if (a.zusatz) l[id].z = a.zusatz; } else { const x = messe(war), ex = einheitVon(x.e) || x.e, y = messe(m), ey = einheitVon(y.e) || y.e, s = m && !m.includes('+') && !war.includes('+') && x.n != null && y.n != null && summe([x.n, ex], [y.n, ey]); l[ziel].m = !m ? war : !war ? m : s ? kaufmenge(...s) : `${war} + ${m}`; l[ziel].h = Date.now(); }
  }
  sichern(); $('#d-rezept').close(); neuZeichnen();
  melde(`${n} ${n === 1 ? 'Zutat' : 'Zutaten'} auf der Liste`, 'Rückgängig', () => { [S.posten[liste], S.eigene] = JSON.parse(vorher); sichern(); neuZeichnen(); });
};
// Mehrere Zeilen ins Suchfeld eingesetzt: gleich als Zutatenliste lesen
$('#suche').addEventListener('paste', e => { const t = e.clipboardData?.getData('text/plain') || ''; if (t.trim().split('\n').filter(x => x.trim()).length > 1) { e.preventDefault(); oeffneRezept(t); } });
$('#regale').addEventListener('click', e => { if (e.target.id === 'zutaten') oeffneRezept(''); });

/* ---------- Bildschirm bleibt im Laden an ---------- */
// Gilt, solange der Zettel offen ist und noch etwas daraufsteht. Nach zehn Minuten ohne Berührung darf das Handy wieder sperren
let wach = null, wachUhr = 0, wachHolt = false;
const schlafen = () => { clearTimeout(wachUhr); wach?.release().catch(() => {}); wach = null; };
const wachbleiben = async () => {
  if (!navigator.wakeLock) return;
  if (ansicht !== 'liste' || document.hidden || !offene().length) return schlafen();
  clearTimeout(wachUhr); wachUhr = setTimeout(schlafen, 6e5);
  if (wach || wachHolt) return;
  wachHolt = true;
  try { const w = await navigator.wakeLock.request('screen'); w.addEventListener('release', () => { if (wach === w) wach = null; }); wach = w; if (ansicht !== 'liste' || document.hidden) schlafen(); } catch {}
  wachHolt = false;
};
for (const x of ['pointerdown', 'scroll']) addEventListener(x, () => { if (ansicht === 'liste') wachbleiben(); }, {passive: true});
addEventListener('visibilitychange', wachbleiben);

/* ---------- Gemeinsam nutzen ---------- */
// Der Zustand zerfällt in kleine Einträge (Dokument, Schlüssel, Wert). Abgeglichen wird jeder für sich, so stören sich zwei Handys nicht.
// B ist der letzte gemeinsame Stand. Was hier davon abweicht, schickt die App. Was auf dem Server davon abweicht, übernimmt sie
const BASIS_SCHLUESSEL = 'einkauf-basis', DOKUMENTE = ['listen', 'posten', 'eigene', 'rest', 'oft', 'rewe'], RESTE = ['abt', 'bild', 'nie', 'immer', 'daheim'];
const leereBasis = () => Object.fromEntries(DOKUMENTE.map(d => [d, {}]));
let B = null, angemeldet = null, verbunden = false, getrenntSeit = 0, unterwegs = false, gesehen = false, geladen = false, stau = null, finger = false, schickUhr = 0, zuletztGleich = 0, tFehler = '', abhoeren = null;
const geteilt = () => { try { return !!localStorage.getItem('einkauf-geteilt'); } catch { return false; } };
const merkeBasis = () => { try { localStorage.setItem(BASIS_SCHLUESSEL, JSON.stringify(B)); } catch {} };
const blaetter = () => {
  const b = leereBasis();
  S.listen.forEach((l, i) => { b.listen[l.id] = JSON.stringify({name: l.name, i}); for (const [id, p] of Object.entries(S.posten[l.id] || {})) b.posten[l.id + '/' + id] = JSON.stringify(p); });
  for (const [id, a] of Object.entries(S.eigene)) b.eigene[id] = JSON.stringify(a);
  for (const r of RESTE) for (const [k, v] of Object.entries(S[r] || {})) b.rest[r + '/' + k] = JSON.stringify(v);
  for (const r of ['ordnung', 'reweAus']) if (S[r]) b.rest[r] = JSON.stringify(S[r]);
  Object.assign(b.oft, S.oft);
  for (const a of S.angebote?.rewe || []) if (a.bis >= heute()) b.rewe[a.ab] = JSON.stringify(a);
  return b;
};
const setzeBlatt = (d, k, t) => {
  const w = t === undefined ? undefined : d === 'oft' ? t : JSON.parse(t), in_ = (o, s) => { if (w === undefined) delete o[s]; else o[s] = w; }, i = k.indexOf('/');
  if (d === 'posten') {
    const l = S.posten[k.slice(0, i)] ||= {}, id = k.slice(i + 1); if (w === undefined) { delete l[id]; fertig.delete(id); return; }
    // Dasselbe Objekt weiterverwenden, weil „Rückgängig“ noch darauf zeigen kann
    const p = l[id] ||= {}; for (const s of Object.keys(p)) delete p[s]; Object.assign(p, w); if (p.an && k.slice(0, i) === S.akt) fertig.delete(id);
  } else if (d === 'rest') { if (i < 0) { if (w === undefined) S[k] = null; else S[k] = w; } else if (RESTE.includes(k.slice(0, i))) in_(S[k.slice(0, i)] ||= {}, k.slice(i + 1)); }
  else if (d === 'rewe') { const r = (S.angebote?.rewe || []).filter(a => a.ab !== k); S.angebote = {rewe: w === undefined ? r : [...r, w]}; }
  else if (d !== 'listen') in_(S[d] ||= {}, k);
};
const bewegt = p => Math.max(p.h || 0, p.g || 0);
// M: Stand des Servers. Gibt zurück, ob sich hier etwas geändert hat
const abgleichen = M => {
  const erst = !B, listen = {}; let neu = false; B ||= leereBasis();
  // Beim ersten Anmelden verschwinden leere Listen, die es beim anderen nicht gibt
  if (erst && Object.keys(M.listen || {}).length) S.listen = S.listen.filter(l => M.listen[l.id] || offene(l.id).length);
  const L = blaetter();
  for (const d of DOKUMENTE) {
    const s = M[d] || {}, b = B[d] ||= {}, h = L[d];
    for (const k of new Set([...Object.keys(h), ...Object.keys(b), ...Object.keys(s)])) {
      if (d === 'oft') { const m = Math.max(0, +s[k] || 0), a = +b[k] || 0, l = +h[k] || 0; if (m !== a) { const n = Math.max(0, m + l - a); if (n !== l) { setzeBlatt(d, k, n || undefined); neu = true; } b[k] = m; } continue; }
      const m = s[k], l = h[k]; let w = l;
      if (m !== b[k]) {
        if (l === b[k] || l === undefined) w = m;
        else if (l !== m) {
          // Beide haben denselben Eintrag geändert: Beim Zettel gilt die jüngere Änderung, sonst der Server
          const x = JSON.parse(l), y = m === undefined ? null : JSON.parse(m);
          if (d !== 'posten') w = m; else if (!y) w = x.an ? l : m;
          else { const k2 = [...new Set([...(x.k || []), ...(y.k || [])])].sort((p, q) => p - q).slice(-10), v = bewegt(x) > bewegt(y) ? x : y; if (k2.length) v.k = k2; w = JSON.stringify(v); }
        }
        if (m === undefined) delete b[k]; else b[k] = m;
      }
      if (w !== l) { setzeBlatt(d, k, w); neu = true; }
      if (d === 'listen' && w !== undefined) listen[k] = JSON.parse(w);
    }
  }
  const ids = Object.keys(listen).sort((x, y) => listen[x].i - listen[y].i || (x < y ? -1 : 1));
  if (ids.length) { S.listen = ids.map(id => ({id, name: listen[id].name})); for (const id of Object.keys(S.posten)) if (!listen[id]) delete S.posten[id]; }
  if (!S.listen.some(l => l.id === S.akt)) { S.akt = S.listen[0].id; neu = true; }
  // Steht etwas auf dem Zettel, darf sein Artikel nicht fehlen
  for (const l of Object.values(S.posten)) for (const [id, p] of Object.entries(l)) if (p.an && !KAT[id] && !S.eigene[id]) { const a = M.eigene?.[id] || L.eigene[id]; if (a) { S.eigene[id] = JSON.parse(a); neu = true; } }
  return neu;
};
const unterschiede = () => {
  const L = blaetter(), r = {}; let n = 0;
  for (const d of DOKUMENTE) for (const k of new Set([...Object.keys(L[d]), ...Object.keys(B[d])])) {
    const l = L[d][k], b = B[d][k]; if (d === 'oft' ? (+l || 0) === (+b || 0) : l === b) continue;
    (r[d] ||= {})[k] = d === 'oft' ? {plus: (+l || 0) - (+b || 0)} : l === undefined ? null : l; n++;
  }
  return n ? [r, L] : null;
};
const schicke = async () => {
  if (!angemeldet || !verbunden || !geladen || unterwegs) return;
  // Wartet noch ein neuer Stand, kommt der zuerst dran, sonst überschriebe die App Jüngeres
  if (stau) return verarbeite();
  const u = unterschiede(); if (!u) { zuletztGleich = Date.now(); return zeigeTeilen(); }
  const vorher = B; B = u[1]; unterwegs = true; gesehen = false; stau = null;
  try { await TEILEN.schreibe(u[0]); merkeBasis(); tFehler = ''; unterwegs = false; verarbeite(); }
  catch (e) { B = vorher; unterwegs = false; tFehler = e?.code === 'permission-denied' ? 'regeln' : 'senden'; zeigeTeilen(); clearTimeout(schickUhr); schickUhr = setTimeout(schicke, 3e4); }
};
const planeSchicken = () => { if (!angemeldet) return; clearTimeout(schickUhr); schickUhr = setTimeout(schicke, 250); };
// Solange ein Fenster offen ist oder der Finger aufliegt, wartet der neue Stand. Sonst verrutschen die Kacheln beim Tippen
const verarbeite = () => {
  if (unterwegs) return; if (!stau) return schicke();
  if (finger || document.querySelector('dialog[open]:not(#d-teilen)')) return;
  const M = stau; stau = null; geladen = true;
  const neu = abgleichen(M); lokalSichern(); merkeBasis();
  if (neu) { if (ansicht === 'katalog' && !treffer) wohl = wohl.filter(i => !posten()[i]?.an); neuZeichnen(); }
  schicke();
};
const beiStand = (M, {wartet, alt}) => {
  if (verbunden === alt) { verbunden = !alt; getrenntSeit = alt ? Date.now() : 0; setTimeout(zeigeVerbindung, alt ? 8500 : 0); }
  if (alt) return; tFehler = '';
  if (wartet) { gesehen = true; stau = null; return; }
  if (unterwegs && !gesehen) return;
  stau = M; verarbeite();
};
const lausche = () => { abhoeren?.(); geladen = false; verbunden = false; getrenntSeit = Date.now(); setTimeout(zeigeVerbindung, 8500); abhoeren = TEILEN.horche(beiStand, e => { abhoeren = null; verbunden = false; tFehler = e?.code === 'permission-denied' ? 'regeln' : 'senden'; zeigeTeilen(); }); };
const trennungHinweis = () => !geteilt() ? '' : angemeldet === false ? ', nicht angemeldet' : angemeldet && !verbunden && Date.now() - getrenntSeit > 8e3 ? ', offline' : '';
const zeigeVerbindung = () => { if (ansicht === 'liste') { const s = $('#stand'); s.textContent = s.textContent.replace(/, (offline|nicht angemeldet)$/, '') + trennungHinweis(); } zeigeTeilen(); };
let laedt = null;
const ladeTeilen = () => laedt ||= new Promise((gut, schlecht) => {
  const s = document.createElement('script'); s.src = 'teilen.js'; s.onerror = () => { laedt = null; s.remove(); schlecht(new Error('laden')); };
  s.onload = () => { TEILEN.beiAnmeldung(ja => {
    angemeldet = ja; if (ja) { try { localStorage.setItem('einkauf-geteilt', '1'); B = JSON.parse(localStorage.getItem(BASIS_SCHLUESSEL)) || null; } catch {} if (B) B = {...leereBasis(), ...B}; lausche(); } else { abhoeren?.(); abhoeren = null; verbunden = false; }
    zeigeVerbindung(); gut();
  }); };
  document.head.append(s);
});
const zeigeTeilen = () => {
  const an = angemeldet === true; $('#dl-teilen').textContent = an ? 'Gemeinsam genutzt' : 'Gemeinsam nutzen'; if (!$('#d-teilen').open) return;
  $('#dt-form').hidden = an || angemeldet === null; $('#dt-an').hidden = !an;
  $('#dt-stand').textContent = tFehler === 'regeln' ? 'Firebase lässt diesen Zugang nicht an die Liste. Prüfe die Zugriffsregeln.' : tFehler ? 'Das Abgleichen hat gerade nicht geklappt. Die App versucht es weiter.' : !verbunden ? 'Gerade keine Verbindung. Änderungen gleicht die App ab, sobald du wieder Empfang hast.'
    : zuletztGleich ? `Alles abgeglichen, zuletzt um ${new Date(zuletztGleich).toLocaleTimeString('de-DE', {hour: '2-digit', minute: '2-digit'})} Uhr.` : 'Wird abgeglichen …';
};
$('#dl-teilen').onclick = async () => {
  $('#d-listen').close(); $('#dt-meldung').textContent = ''; $('#d-teilen').showModal(); zeigeTeilen();
  if (angemeldet === null) { $('#dt-meldung').textContent = 'Wird geladen …'; try { await ladeTeilen(); $('#dt-meldung').textContent = ''; } catch { $('#dt-meldung').textContent = 'Dafür brauchst du eine Internetverbindung.'; } zeigeTeilen(); }
};
const FEHLER = {'auth/invalid-credential': 'E-Mail-Adresse oder Passwort stimmt nicht.', 'auth/wrong-password': 'E-Mail-Adresse oder Passwort stimmt nicht.', 'auth/user-not-found': 'E-Mail-Adresse oder Passwort stimmt nicht.', 'auth/invalid-email': 'Die E-Mail-Adresse ist unvollständig.', 'auth/too-many-requests': 'Zu viele Versuche. Warte ein paar Minuten.', 'auth/network-request-failed': 'Gerade keine Verbindung.', 'auth/operation-not-allowed': 'Die Anmeldung mit Passwort ist bei Firebase noch nicht eingeschaltet.'};
const tMeldung = e => { $('#dt-meldung').textContent = FEHLER[e?.code] || `Das hat nicht geklappt (${e?.code || e?.message || 'unbekannt'}).`; };
$('#dt-form').onsubmit = async e => {
  e.preventDefault(); const k = $('#dt-los'); k.disabled = true; $('#dt-meldung').textContent = 'Anmeldung läuft …';
  try { await TEILEN.anmelden($('#dt-mail').value.trim(), $('#dt-wort').value); $('#dt-wort').value = ''; $('#dt-meldung').textContent = ''; } catch (x) { tMeldung(x); } k.disabled = false;
};
$('#dt-vergessen').onclick = async () => { const m = $('#dt-mail').value.trim(); if (!m) { $('#dt-meldung').textContent = 'Trag zuerst deine E-Mail-Adresse ein.'; return; } try { await TEILEN.vergessen(m); $('#dt-meldung').textContent = 'Firebase schickt dir eine E-Mail zum Zurücksetzen. Schau auch im Spam-Ordner nach.'; } catch (x) { tMeldung(x); } };
$('#dt-ab').onclick = async () => { await TEILEN.abmelden(); try { localStorage.removeItem('einkauf-geteilt'); } catch {} zeigeTeilen(); };
$('#d-teilen').addEventListener('close', neuZeichnen);
document.addEventListener('close', () => setTimeout(verarbeite), true);
addEventListener('pointerdown', () => { finger = true; }, true);
// Erst nach dem Klick, der auf das Loslassen folgt
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => setTimeout(() => { finger = false; if (stau) verarbeite(); }, 60), true);
addEventListener('offline', () => { if (angemeldet && verbunden) { verbunden = false; getrenntSeit = Date.now(); setTimeout(zeigeVerbindung, 8500); } });
const auffrischen = () => { if (!geteilt()) return; if (!laedt) return ladeTeilen().catch(() => {}); if (angemeldet) abhoeren ? TEILEN.auffrischen().catch(() => {}) : lausche(); };
addEventListener('online', auffrischen);
let versteckt = 0;
addEventListener('visibilitychange', () => { if (document.hidden) { versteckt = Date.now(); if (angemeldet) { clearTimeout(schickUhr); schicke(); } } else { finger = false; if (Date.now() - versteckt > 2e4) auffrischen(); } });

/* ---------- Start ---------- */
$('#sprite').innerHTML = Object.entries(SYMBOLE).map(([k, v]) => `<symbol id="s-${k}" viewBox="0 0 32 32">${v}</symbol>`).join('');
// Das Lesezeichen für Android übergibt Zutaten in der Adresse: …/#rezept=Text. Auf die Liste kommt erst etwas, wenn du die Vorschau bestätigst
const uebergabe = () => {
  if (!location.hash.startsWith('#rezept=')) return '';
  try { return decodeURIComponent(location.hash.slice(8)).slice(0, 12000); } catch { return ''; }
};
const mitgebracht = uebergabe();
if (location.hash) try { history.replaceState(null, '', location.pathname + location.search); } catch {}
$('#haupt').textContent = 'Artikel hinzufügen';
zeigeListe();
if (geteilt()) ladeTeilen().catch(() => {});
if (mitgebracht) { zeige('katalog'); oeffneRezept(mitgebracht); }
if (location.hostname.endsWith('github.io')) {
  navigator.serviceWorker?.register('sw.js').catch(() => {});
  navigator.storage?.persist?.().catch(() => {});
  // Das Handy hält die App tagelang offen. Nach drei Stunden im Hintergrund lädt sie neu, damit die Angebote stimmen
  let fort = Date.now();
  // Gibt es eine neuere Fassung, lädt die App einmal neu
  const stand = $('meta[name=stand]')?.content;
  const pruefe = async () => {
    try {
      const r = await fetch('stand.txt?' + Date.now(), {cache: 'no-store'}), neu = r.ok && (await r.text()).trim();
      if (!neu || neu === stand || sessionStorage.getItem('geladen') === neu || document.querySelector('dialog[open]') || ansicht !== 'liste' || mitgebracht && Date.now() - fort < 6e4) return;
      sessionStorage.setItem('geladen', neu); location.reload();
    } catch {}
  };
  pruefe();
  addEventListener('visibilitychange', () => { if (document.hidden) fort = Date.now(); else if (navigator.onLine && Date.now() - fort > 108e5) location.reload(); else if (navigator.onLine) pruefe(); });
}
}
