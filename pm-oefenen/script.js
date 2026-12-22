'use strict';

/* ---------- opslag: alles blijft in deze browser ---------- */
const SLEUTEL = 'pm-oefenen-v1';
const LEEG = () => ({ dagen: {}, fouten: [], acht: false, examen: null });

function laad() {
  try { return Object.assign(LEEG(), JSON.parse(localStorage.getItem(SLEUTEL)) || {}); }
  catch (e) { return LEEG(); }
}
function bewaar() {
  try { localStorage.setItem(SLEUTEL, JSON.stringify(staat)); } catch (e) { /* privémodus: enkel deze sessie */ }
}

/* ---------- gegevens ---------- */
const VRAAG = {};
DAGEN.forEach(d => d.vragen.forEach(v => { VRAAG[v.id] = Object.assign({ dag: d.nr }, v); }));

let staat = laad();
staat.fouten = staat.fouten.filter(id => VRAAG[id]);

const app = document.getElementById('app');
const teller = document.getElementById('teller');
let toetsen = null;      // antwoordknoppen die op cijfertoetsen reageren

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const schud = lijst => {
  const l = lijst.slice();
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
};
const vragenWoord = n => n === 1 ? '1 vraag' : n + ' vragen';
const VINK = '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M3 9.5l4 4 8-9" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const dagStaat = nr => staat.dagen[nr] || { i: 0, res: {}, klaar: false, score: null };
const zevenKlaar = () => DAGEN.slice(0, 7).every(d => dagStaat(d.nr).klaar);
const achtKlaar = () => staat.acht && zevenKlaar() && !staat.fouten.length;
const isKlaar = nr => nr === 8 ? achtKlaar() : dagStaat(nr).klaar;

function tekenTeller(tik) {
  const n = staat.fouten.length;
  teller.innerHTML = n ? `<b>${n}</b> voor dag 8` : 'Geen fouten open';
  if (tik) { teller.classList.remove('tik'); void teller.offsetWidth; teller.classList.add('tik'); }
}
function toon(html) {
  toetsen = null;
  app.innerHTML = html;
  window.scrollTo(0, 0);
  const kop = app.querySelector('h1');
  if (kop) { kop.tabIndex = -1; kop.focus({ preventScroll: true }); }
}

/* ---------- overzicht ---------- */
function overzicht() {
  const gedaan = DAGEN.filter(d => isKlaar(d.nr)).length;
  const volgende = DAGEN.find(d => !isKlaar(d.nr));
  const over = 8 - gedaan;
  const titel = !over ? 'Alle 8 dagen gedaan' : over === 8 ? 'Projectmanagement in 8 dagen' : over === 1 ? 'Nog 1 dag te gaan' : `Nog ${over} dagen te gaan`;
  let sub, knop;
  if (!volgende) {
    sub = 'Je hebt alles gehad en er staan geen fouten meer open. Doe nog een proefexamen om scherp te blijven.';
    knop = ['#examen', 'Start een proefexamen'];
  } else {
    const st = dagStaat(volgende.nr);
    sub = `Dag ${volgende.nr} is aan de beurt: ${volgende.titel.charAt(0).toLowerCase() + volgende.titel.slice(1)}.`;
    knop = ['#dag-' + volgende.nr, st.i > 0 ? `Ga verder met dag ${volgende.nr}` : `Open dag ${volgende.nr}`];
  }

  toon(`
    <section class="kop">
      <h1>${titel}</h1>
      <p>${esc(sub)}</p>
      <a class="knop" href="${knop[0]}">${knop[1]}</a>
    </section>
    <ol class="dagen">${DAGEN.map((d, i) => tegel(d, i, volgende)).join('')}</ol>
    <footer class="voet">
      <p>Je voortgang wordt bewaard in deze browser, op dit toestel.</p>
      <button class="wis" type="button">Alles wissen</button>
    </footer>`);

  const wis = app.querySelector('.wis');
  wis.addEventListener('click', () => {
    if (!wis.classList.contains('zeker')) {
      wis.classList.add('zeker');
      wis.textContent = 'Zeker? Klik nog eens om alles te wissen';
      setTimeout(() => { if (wis.isConnected) { wis.classList.remove('zeker'); wis.textContent = 'Alles wissen'; } }, 5000);
      return;
    }
    staat = LEEG(); bewaar(); tekenTeller(); overzicht();
  });
}

function tegel(d, i, volgende) {
  const st = dagStaat(d.nr);
  let klasse = '', vul = 0, status;
  if (d.nr === 8) {
    const n = staat.fouten.length;
    klasse = 'acht';
    if (achtKlaar()) { klasse += ' klaar'; vul = 100; status = VINK + 'Gedaan'; }
    else if (n) { klasse += ' fouten'; vul = Math.min(100, 15 + n * 4); status = vragenWoord(n) + ' te oefenen'; }
    else status = 'Nog te doen';
  } else if (st.klaar) {
    klasse = 'klaar'; vul = 100;
    status = `${VINK}Gedaan, ${st.score} van ${d.vragen.length} juist`;
  } else if (st.i > 0) {
    klasse = 'bezig'; vul = st.i / d.vragen.length * 100;
    status = `Bezig, ${st.i} van ${d.vragen.length}`;
  } else status = 'Nog te doen';
  if (volgende && volgende.nr === d.nr) klasse += ' nu';
  const bij = d.nr === 8 ? 'Alles wat je fout had' : `${d.hoofdstuk}<br>Pagina ${d.paginas}`;
  return `<li><a class="dag ${klasse}" style="--i:${i}" href="#dag-${d.nr}">
    <span class="cijfer" style="--v:${vul}%" aria-hidden="true">${d.nr}</span>
    <h2><span class="sr">Dag ${d.nr}: </span>${d.titel}</h2>
    <p class="bij">${bij}</p>
    <p class="status">${status}</p></a></li>`;
}

/* ---------- startpagina van een dag ---------- */
function dagIntro(d) {
  const st = dagStaat(d.nr);
  const n = d.vragen.length;
  const bezig = st.i > 0 && st.i < n;
  toon(`<section class="smal intro">
    <div><h1>Dag ${d.nr}: ${d.titel}</h1>
      <p>${st.klaar && !bezig ? `Deze dag is gedaan. Je had ${st.score} van de ${n} vragen juist.` : 'Studeer eerst de pagina’s en oefen daarna met de vragen.'}</p></div>
    <dl class="feiten">
      <dt>Hoofdstuk</dt><dd>${d.hoofdstuk}</dd>
      <dt>Pagina’s</dt><dd>${d.paginas}</dd>
      <dt>Zeker kennen</dt><dd><ul>${d.kern.map(k => `<li>${k}</li>`).join('')}</ul></dd>
      <dt>Vragen</dt><dd>${n}</dd>
    </dl>
    <div class="knoppen">
      <button class="knop" type="button" id="start">${bezig ? `Ga verder bij vraag ${st.i + 1}` : st.klaar ? 'Opnieuw oefenen' : 'Start de vragen'}</button>
      <a class="knop stil" href="#">Overzicht</a>
    </div></section>`);
  document.getElementById('start').addEventListener('click', () => {
    if (!bezig) staat.dagen[d.nr] = { i: 0, res: {}, klaar: st.klaar, score: st.score };
    bewaar(); dagVraag(d);
  });
}

function dagVraag(d) {
  const st = staat.dagen[d.nr];
  const n = d.vragen.length;
  if (st.i >= n) return dagEinde(d);
  stelVraag(d.vragen[st.i], {
    label: `Dag ${d.nr}`, teller: `${st.i + 1} van ${n}`, deel: st.i / n,
    foutTekst: 'Fout, deze oefen je op dag 8',
    klaar(goed, v) {
      st.res[v.id] = goed; st.i++;
      if (!goed) naarAcht(v.id);
      if (st.i >= n) { st.klaar = true; st.score = Object.values(st.res).filter(Boolean).length; }
      bewaar();
      return st.i / n;
    },
    laatste: st.i === n - 1,
    verder: () => dagVraag(d)
  });
}

function dagEinde(d) {
  const st = staat.dagen[d.nr];
  const fout = d.vragen.filter(v => st.res[v.id] === false);
  const volgende = DAGEN.find(x => !isKlaar(x.nr));
  toon(`<section class="smal intro">
    <div><h1>Dag ${d.nr} is gedaan</h1>
      <p>${st.score} van de ${d.vragen.length} juist. ${fout.length ? (fout.length === 1 ? '1 vraag staat' : fout.length + ' vragen staan') + ' klaar op dag 8.' : 'Geen enkele fout.'}</p></div>
    ${foutenLijst(fout)}
    <div class="knoppen">
      <a class="knop" href="#">Naar het overzicht</a>
      ${volgende ? `<a class="knop stil" href="#dag-${volgende.nr}">Dag ${volgende.nr} bekijken</a>` : ''}
    </div></section>`);
}

function foutenLijst(lijst) {
  if (!lijst.length) return '';
  return `<div><h2>Dit had je fout</h2><ul class="lijst">${lijst.map(v => `<li><h3>${esc(v.q)}</h3><p>${esc(kortAntwoord(v))}. Pagina&nbsp;${v.p}.</p></li>`).join('')}</ul></div>`;
}
function kortAntwoord(v) {
  if (v.t === 'mc') return v.a[0];
  if (v.t === 'multi') return v.goed.join(' / ');
  if (v.t === 'order') return v.a.join(' / ');
  return 'Open vraag, lees het modelantwoord opnieuw op dag 8';
}
function naarAcht(id) {
  if (!staat.fouten.includes(id)) staat.fouten.push(id);
  tekenTeller(true);
}

/* ---------- dag 8 ---------- */
let sessieStart = 0;

function achtIntro() {
  const n = staat.fouten.length;
  const open = DAGEN.slice(0, 7).filter(d => !dagStaat(d.nr).klaar).map(d => d.nr);
  let tekst;
  if (achtKlaar()) tekst = 'Dag 8 is gedaan. Er staan geen fouten meer open.';
  else if (n) tekst = 'Een vraag verdwijnt pas als je ze juist hebt. Fout? Dan komt ze later terug, tot de lijst leeg is.';
  else if (open.length) tekst = 'Er staan nog geen fouten klaar. Wat je op dag 1 tot 7 fout hebt, komt hier terecht.';
  else tekst = 'Je hebt geen fouten open. Doe een proefexamen om dag 8 af te ronden.';
  const per = DAGEN.slice(0, 7).map(d => [d, staat.fouten.filter(id => VRAAG[id].dag === d.nr).length]).filter(x => x[1]);

  toon(`<section class="smal intro">
    <div><h1>Dag 8: je fouten oefenen</h1><p>${tekst}</p></div>
    <dl class="feiten">
      <dt>Te oefenen</dt><dd>${n ? vragenWoord(n) : 'Niets'}</dd>
      ${per.map(([d, a]) => `<dt>Dag ${d.nr}</dt><dd>${a} fout, ${d.titel.toLowerCase()}</dd>`).join('')}
      ${open.length ? `<dt>Nog niet gedaan</dt><dd>Dag ${open.join(', ')}</dd>` : ''}
    </dl>
    <div class="knoppen">
      ${n ? '<button class="knop" type="button" id="start">Oefen je fouten</button>' : ''}
      <a class="knop ${n ? 'stil' : ''}" href="#examen">Proefexamen, 20 vragen</a>
      <a class="knop stil" href="#">Overzicht</a>
    </div></section>`);
  const s = document.getElementById('start');
  if (s) s.addEventListener('click', () => { sessieStart = staat.fouten.length; achtVraag(); });
}

function achtVraag() {
  if (!staat.fouten.length) return achtEinde();
  const nog = staat.fouten.length;
  sessieStart = Math.max(sessieStart, nog);
  stelVraag(VRAAG[staat.fouten[0]], {
    label: 'Dag 8', teller: `nog ${nog}`, deel: 1 - nog / sessieStart, oranje: true,
    foutTekst: nog === 1 ? 'Nog niet juist, probeer ze zo opnieuw' : 'Nog niet juist, deze komt terug',
    klaar(goed, v) {
      staat.fouten = staat.fouten.filter(id => id !== v.id);
      if (!goed) staat.fouten.push(v.id);
      if (!staat.fouten.length && zevenKlaar()) staat.acht = true;
      bewaar(); tekenTeller(true);
      return 1 - staat.fouten.length / sessieStart;
    },
    get laatste() { return !staat.fouten.length; },
    verder: achtVraag
  });
}

function achtEinde() {
  const klaar = zevenKlaar();
  toon(`<section class="smal intro">
    <div><h1>Alle fouten weggewerkt</h1>
      <p>${klaar ? 'Dag 8 is gedaan. Je hebt nu elke vraag minstens één keer juist gehad.' : 'Goed bezig. Doe nog de andere dagen, want nieuwe fouten komen hier ook terecht.'}</p></div>
    <div class="knoppen"><a class="knop" href="#">Naar het overzicht</a><a class="knop stil" href="#examen">Proefexamen, 20 vragen</a></div></section>`);
}

/* ---------- proefexamen: 20 willekeurige vragen, fouten gaan naar dag 8 ---------- */
function examen() {
  if (!staat.examen || staat.examen.i >= staat.examen.ids.length || staat.examen.ids.some(id => !VRAAG[id])) {
    staat.examen = { ids: schud(Object.keys(VRAAG)).slice(0, 20), i: 0, res: {} };
    bewaar();
  }
  examenVraag();
}
function examenVraag() {
  const ex = staat.examen, n = ex.ids.length;
  if (ex.i >= n) return examenEinde();
  stelVraag(VRAAG[ex.ids[ex.i]], {
    label: 'Proefexamen', teller: `${ex.i + 1} van ${n}`, deel: ex.i / n,
    foutTekst: 'Fout, deze oefen je op dag 8',
    klaar(goed, v) {
      ex.res[v.id] = goed; ex.i++;
      if (!goed) naarAcht(v.id);
      if (ex.i >= n && zevenKlaar() && !staat.fouten.length) staat.acht = true;
      bewaar();
      return ex.i / n;
    },
    laatste: ex.i === n - 1,
    verder: examenVraag
  });
}
function examenEinde() {
  const ex = staat.examen;
  const fout = ex.ids.filter(id => !ex.res[id]).map(id => VRAAG[id]);
  const goed = ex.ids.length - fout.length;
  toon(`<section class="smal intro">
    <div><h1>${goed} van de ${ex.ids.length} juist</h1>
      <p>${fout.length ? 'De fouten staan klaar op dag 8.' : 'Geen enkele fout in dit proefexamen.'}</p></div>
    ${foutenLijst(fout)}
    <div class="knoppen">
      ${fout.length ? '<a class="knop" href="#dag-8">Naar dag 8</a>' : '<a class="knop" href="#">Naar het overzicht</a>'}
      <button class="knop stil" type="button" id="nog">Nog een proefexamen</button>
    </div></section>`);
  document.getElementById('nog').addEventListener('click', examen);
}

/* ---------- één vraag stellen ---------- */
const TIP = {
  mc: 'Kies één antwoord.',
  multi: 'Kies alle juiste antwoorden.',
  order: 'Tik of klik ze aan in de juiste volgorde.',
  open: 'Beantwoord eerst zelf, in je hoofd of hieronder.'
};

function stelVraag(v, ctx) {
  toon(`<section class="smal vraag">
    <div class="voortgang"><a href="#">Stoppen</a>
      <div class="spoor ${ctx.oranje ? 'o' : ''}"><i style="width:${ctx.deel * 100}%"></i></div>
      <span>${ctx.label}, ${ctx.teller}</span></div>
    <h1>${esc(v.q)}</h1><p class="tip">${TIP[v.t]}</p>
    <div id="antwoord"></div><div id="uitleg" aria-live="polite"></div></section>`);
  const vak = document.getElementById('antwoord');
  ({ mc, multi, order, open })[v.t](v, vak, goed => {
    toetsen = null;
    const deel = ctx.klaar(goed, v);
    app.querySelector('.spoor i').style.width = deel * 100 + '%';
    const u = document.getElementById('uitleg');
    u.innerHTML = `<div class="uitleg ${goed ? 'juist' : 'mis'}">
      <h2>${goed ? 'Juist' : ctx.foutTekst}</h2>
      <p>${esc(v.u)}</p><p class="pag">Pagina ${v.p} in je document</p>
      <button class="knop" type="button">${ctx.laatste ? 'Bekijk het resultaat' : 'Volgende vraag'}</button></div>`;
    const knop = u.querySelector('.knop');
    knop.addEventListener('click', ctx.verder);
    knop.focus({ preventScroll: true });
    u.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
}

function lijstHtml(opties, rond) {
  return `<ul class="opties ${rond ? 'rond' : ''}">${opties.map((o, i) => `<li><button type="button" class="optie"><span class="merk">${rond ? '' : i + 1}</span><span>${esc(o)}</span><small></small></button></li>`).join('')}</ul>`;
}
function markeer(knop, soort, tekst) {
  knop.classList.add(soort);
  knop.querySelector('small').textContent = tekst || '';
}

function mc(v, vak, klaar) {
  const opties = schud(v.a);
  vak.innerHTML = lijstHtml(opties);
  const knoppen = [...vak.querySelectorAll('.optie')];
  toetsen = knoppen;
  knoppen.forEach((k, i) => k.addEventListener('click', () => {
    const goed = opties[i] === v.a[0];
    knoppen.forEach((x, j) => {
      x.disabled = true;
      if (opties[j] === v.a[0]) markeer(x, 'goed', 'Juist antwoord');
      else if (j === i) markeer(x, 'fout', 'Jouw antwoord');
      else x.classList.add('rust');
    });
    klaar(goed);
  }));
}

function controleKnop(vak) {
  vak.insertAdjacentHTML('beforeend', '<button class="knop" type="button" id="controleer" disabled>Controleer</button>');
  return vak.querySelector('#controleer');
}

function multi(v, vak, klaar) {
  const opties = schud(v.goed.concat(v.fout));
  vak.innerHTML = lijstHtml(opties);
  const knoppen = [...vak.querySelectorAll('.optie')];
  const check = controleKnop(vak);
  const aan = new Set();
  toetsen = knoppen;
  knoppen.forEach((k, i) => {
    k.setAttribute('aria-pressed', 'false');
    k.addEventListener('click', () => {
      aan.has(i) ? aan.delete(i) : aan.add(i);
      k.classList.toggle('aan', aan.has(i));
      k.setAttribute('aria-pressed', aan.has(i));
      check.disabled = !aan.size;
    });
  });
  check.addEventListener('click', () => {
    let goed = true;
    knoppen.forEach((k, i) => {
      const hoort = v.goed.includes(opties[i]);
      k.disabled = true; k.classList.remove('aan');
      if (hoort && aan.has(i)) markeer(k, 'goed', 'Juist');
      else if (hoort) { markeer(k, 'goed', 'Gemist'); goed = false; }
      else if (aan.has(i)) { markeer(k, 'fout', 'Hoort er niet bij'); goed = false; }
      else k.classList.add('rust');
    });
    check.remove(); klaar(goed);
  });
}

function order(v, vak, klaar) {
  let opties = schud(v.a);
  while (opties.every((o, i) => o === v.a[i])) opties = schud(v.a);
  vak.innerHTML = lijstHtml(opties, true);
  const knoppen = [...vak.querySelectorAll('.optie')];
  const check = controleKnop(vak);
  let gekozen = [];
  toetsen = knoppen;
  const nummer = () => {
    knoppen.forEach((k, i) => {
      const plek = gekozen.indexOf(i);
      k.classList.toggle('aan', plek >= 0);
      k.querySelector('.merk').textContent = plek >= 0 ? plek + 1 : '';
      k.setAttribute('aria-pressed', plek >= 0);
    });
    check.disabled = gekozen.length !== opties.length;
  };
  knoppen.forEach((k, i) => k.addEventListener('click', () => {
    gekozen = gekozen.includes(i) ? gekozen.filter(x => x !== i) : gekozen.concat(i);
    nummer();
  }));
  nummer();
  check.addEventListener('click', () => {
    const mijn = gekozen.map(i => opties[i]);
    const goed = mijn.every((o, i) => o === v.a[i]);
    vak.innerHTML = lijstHtml(v.a, true);
    vak.querySelectorAll('.optie').forEach((k, i) => {
      k.disabled = true;
      k.querySelector('.merk').textContent = i + 1;
      const plek = mijn.indexOf(v.a[i]);
      plek === i ? markeer(k, 'goed', 'Juist') : markeer(k, 'fout', `Jij zette dit op ${plek + 1}`);
    });
    klaar(goed);
  });
}

function open(v, vak, klaar) {
  vak.innerHTML = `<textarea aria-label="Jouw antwoord" placeholder="Typ hier je antwoord (mag, moet niet)"></textarea>
    <button class="knop" type="button">Toon het modelantwoord</button>`;
  const knop = vak.querySelector('.knop');
  knop.addEventListener('click', () => {
    knop.outerHTML = `<div class="model"><h2>Modelantwoord</h2><ul>${v.a.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
      <div class="knoppen zelf"><button class="knop" type="button" data-g="1">Ik had dit goed</button>
      <button class="knop stil" type="button" data-g="">Nog niet</button></div>`;
    const zelf = vak.querySelector('.zelf');
    zelf.querySelector('.knop').focus({ preventScroll: true });
    zelf.scrollIntoView({ block: 'nearest' });
    zelf.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      vak.querySelector('textarea').readOnly = true;
      zelf.remove(); klaar(!!b.dataset.g);
    });
  });
}

/* ---------- cijfertoetsen 1-9 kiezen een antwoord ---------- */
document.addEventListener('keydown', e => {
  if (!toetsen || e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'TEXTAREA') return;
  const k = toetsen[Number(e.key) - 1];
  if (k && !k.disabled) { e.preventDefault(); k.click(); }
});

/* ---------- navigatie ---------- */
function route() {
  tekenTeller();
  const m = location.hash.match(/^#dag-([1-8])$/);
  if (m) return m[1] === '8' ? achtIntro() : dagIntro(DAGEN[m[1] - 1]);
  if (location.hash === '#examen') return examen();
  overzicht();
}
window.addEventListener('hashchange', route);
/* andere tab open: neem de nieuwste voortgang over */
window.addEventListener('storage', e => { if (e.key === SLEUTEL) { staat = laad(); route(); } });
route();
