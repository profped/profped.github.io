/* Logica Lab – la lezione sullo schermo: nella colonna sinistra, sotto la sessione, la zona «Lezione»:
   fascia (nome, con la chiave anche la classe e il segno di una chiave; giorno e orario), elenco delle sessioni, «Concludi lezione», l'avatar (in posa base, fermo; regolabile da «Personalizza») e l'avviso «+1 ora».
   Nelle pagine senza la colonna della sessione «Concludi lezione» sta nell'intestazione.
   Va caricato dopo header.js e prima delle app. */
(function () {
  const LL = window.LogicaLab;
  const L = LL.lesson, S = LL.session;
  const nav = document.querySelector('.ll-header__nav');
  let concludi = null, avviso = null;

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function btn(text, cls, fai) { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fai); return b; }
  /* A lezione aperta il pulsante lo crea header.js (nucleo), nell'intestazione; se la lezione comincia dopo, lo si crea qui.
     Nelle pagine con la colonna si sposta nello spazio «Lezione». */
  function pulsante() {
    const a = LL.activity.current();
    if (!a) { if (concludi) concludi.remove(); concludi = null; return; }
    if (concludi || !nav) return;
    /* Si riconosce dalla classe, non dalla scritta: nella barra è l'unico pulsante «outline». La scritta la decide la suite. */
    concludi = Array.prototype.find.call(nav.children, b => b.classList.contains('btn--outline')) || null;
    if (concludi) { concludi.textContent = 'Concludi lezione'; return; }
    concludi = btn('Concludi lezione', 'btn btn--outline ll-settings-btn', () => LL.activityReport.open(LL.activity.currentId()));
    concludi.setAttribute('aria-haspopup', 'dialog');
    nav.insertBefore(concludi, nav.querySelector('#ll-open-settings'));
  }

  /* Il segno della lezione con la chiave: nel colore del titolo, a destra nella fascia. */
  function segnoChiave() {
    const s = el('span', 'lesson-box__key');
    s.setAttribute('role', 'img');
    s.setAttribute('aria-label', 'Lezione con la chiave');
    s.title = 'Lezione con la chiave';
    /* Una chiave da lucchetto: testa larga e forata, spalla, lama a tacche disuguali con la punta. */
    s.innerHTML = '<svg viewBox="0 0 48 22" aria-hidden="true" fill="currentColor" fill-rule="evenodd">' +
      '<path d="M6 1h7q2.2 0 3.3 1.8L18.5 5.5H43L47 9.8 42.6 14.6H41.2L38.6 11.6H37.2L34 15.8H32.8L30.8 13.6H29.6L27.8 16.4H26.6L23.8 12.4H22.6L20.4 16.5H18.5L16.3 19.2Q15.2 21 13 21H6Q1 21 1 16V6Q1 1 6 1Z' +
      'M6.5 8.2a2.8 2.8 0 1 0 0 5.6a2.8 2.8 0 1 0 0-5.6Z"/></svg>';
    return s;
  }

  function chiudiAvviso() { if (avviso) avviso.remove(); avviso = null; disegna(); }

  /* Lo spazio «Lezione» sta in .tiles-extra, che il nucleo mette sotto la scheda della sessione. */
  let spazio = null, visto = '';
  let quando = null;                                     // riga sotto il nome: { lunga, breve }
  /* Il segno della chiave sta all'altezza del nome, su una o più righe. */
  function allineaChiave() {
    const nome = spazio.querySelector('.lesson-box__code').getBoundingClientRect();
    const alto = spazio.querySelector('.lesson-box__band').getBoundingClientRect().top;
    spazio.querySelector('.lesson-box__key').style.top = (nome.top + nome.bottom) / 2 - alto + 'px';
  }
  /* La data è intera; se la riga andrebbe a capo si usa quella breve. */
  function adattaData() {
    if (!spazio || !quando) return;
    const riga = spazio.querySelector('.lesson-box__start');
    riga.textContent = quando.lunga;
    riga.title = '';
    if (quando.breve === quando.lunga || riga.offsetHeight < 1.6 * parseFloat(getComputedStyle(riga).lineHeight)) return;
    riga.textContent = quando.breve;
    riga.title = quando.lunga;
  }
  function disegna() {
    const casa = document.querySelector('.tiles-extra');
    if (!casa) return;                                   // nucleo senza lo spazio, o pagina senza colonna
    if (!spazio) {
      spazio = el('section', 'lesson-box');
      spazio.setAttribute('aria-label', 'Lezione');
      const fascia = el('div', 'lesson-box__band');
      fascia.append(el('span', 'lesson-box__title', 'Lezione'), el('strong', 'lesson-box__code'), el('small', 'lesson-box__start'), segnoChiave());
      const elenco = el('div', 'lesson-box__sessions');
      elenco.append(el('p', 'lesson-box__label', 'Sessioni della lezione'), el('ol', 'lesson-box__list'));
      const fondo = el('div', 'lesson-box__foot');
      fondo.append(el('div', 'lesson-box__side'), el('div', 'lesson-box__avatars'));
      spazio.append(fascia, elenco, fondo);
      casa.appendChild(spazio);
      if (window.ResizeObserver) new ResizeObserver(() => { adattaData(); allineaChiave(); }).observe(fascia);   // finestra o testo di un'altra misura
      visto = '';
    }
    const c = L.type();
    const lato = spazio.querySelector('.lesson-box__side');
    if (concludi && concludi.parentNode !== lato) lato.appendChild(concludi);
    const dim = L.size();
    const scelti = dim === 'nascosto' ? [] : (L.avatar() || []).filter(Boolean);
    const info = L.info();
    const corrente = S.summary();
    const ora = corrente ? corrente.id : '';
    const chiave = JSON.stringify([scelti, info, ora, dim, !!avviso, c]);
    if (chiave === visto) return;
    visto = chiave;
    spazio.hidden = !c && !avviso;                       // senza avatar nessuna figura: restano titolo e pulsante
    spazio.classList.toggle('lesson-box--offerta', !!avviso);
    spazio.classList.toggle('lesson-box--piccolo', dim === 'piccolo');
    const nome = spazio.querySelector('.lesson-box__code'), fascia = spazio.querySelector('.lesson-box__band');
    nome.hidden = !info;
    fascia.classList.toggle('lesson-box__band--chiave', c === 'ufficiale');
    nome.textContent = info ? 'Lezione di oggi' + (info.classe ? ' \u00b7 ' + info.classe : '') : '';
    const inizio = info ? 'Iniziata alle ' + S.clockText(info.startedAt) : '';
    const conGiorno = breve => (info ? L.dayText(info.startedAt, breve) + ' \u00b7 ' : '') + inizio;
    quando = { lunga: conGiorno(false), breve: conGiorno(true) };
    adattaData();
    allineaChiave();
    const lista = spazio.querySelector('.lesson-box__list');
    lista.textContent = '';
    (info ? info.sessions : []).forEach(function (s) {
      const li = el('li', s.id === ora ? 'lesson-box__now' : '', s.title);
      li.title = s.title;
      if (s.id === ora) li.setAttribute('aria-current', 'true');
      lista.appendChild(li);
    });
    spazio.querySelector('.lesson-box__sessions').hidden = !lista.children.length;
    const qui = lista.querySelector('.lesson-box__now');
    if (qui) lista.scrollTop = qui.offsetTop - lista.offsetTop - lista.clientHeight + qui.offsetHeight;
    const fila = spazio.querySelector('.lesson-box__avatars');
    fila.textContent = '';
    scelti.forEach(function (a) {
      const i = el('img', 'lesson-box__img');
      i.src = (document.body.dataset.root || './') + 'shared/avatar/' + (a.n < 10 ? '0' : '') + a.n + '-base.png';
      i.alt = scelti.length > 1 ? 'Avatar della coppia' : 'Il tuo avatar';
      fila.appendChild(i);
    });
    const fondo = spazio.querySelector('.lesson-box__foot');
    if (avviso && avviso.parentNode !== fondo) fondo.appendChild(avviso);
  }

  if (LL.personalizza) LL.personalizza.aggiungiScheda({ id: 'avatar', titolo: 'Avatar', crea: function () {
    const box = el('fieldset', 'lesson-size');
    box.appendChild(el('legend', '', 'Avatar nella colonna'));
    const c = !!L.type();
    [['normale', 'Normale'], ['piccolo', 'Piccolo'], ['nascosto', 'Nascosto']].forEach(function (v) {
      const lab = el('label');
      const r = el('input');
      r.type = 'radio'; r.name = 'lesson-size'; r.value = v[0]; r.checked = L.size() === v[0]; r.disabled = !c;
      r.addEventListener('change', function () { L.setSize(v[0]); disegna(); });
      lab.append(r, document.createTextNode(' ' + v[1]));
      box.appendChild(lab);
    });
    box.appendChild(el('p', 'field__help', c
      ? 'Vale per questa lezione. Sugli schermi stretti l\u2019avatar è sempre piccolo.'
      : 'Si può scegliere quando c\u2019è una lezione in corso.'));
    return box;
  } });

  function aggiorna() {
    pulsante();
    if (!L.type() && avviso) chiudiAvviso();
    disegna();
  }

  /* Un riquadro non bloccante, nella scheda della sessione: non copre lo schema e non ruba il fuoco. */
  function proponi() {
    if (avviso || !L.takeOffer()) return;
    avviso = el('div', 'lesson-offer');
    avviso.setAttribute('role', 'status');
    avviso.appendChild(el('p', '', 'Finisce tra poco. Un\u2019altra ora?'));
    const row = el('div', 'row');
    row.append(btn('+1 ora', 'btn btn--primary', () => { L.extend(); chiudiAvviso(); }), btn('No, va bene', 'btn', chiudiAvviso));
    avviso.appendChild(row);
    if (document.querySelector('.tiles-extra')) disegna();
    else {
      const casa = document.querySelector('.tiles') || document.querySelector('main') || document.body;
      casa.insertBefore(avviso, casa.firstChild);
    }
  }

  /* Tra una prova e l'altra: quando una si conclude o si lascia. */
  ['record', 'leave'].forEach(function (nome) {
    const prima = S[nome];
    S[nome] = function () { const r = prima.apply(S, arguments); aggiorna(); proponi(); return r; };
  });

  /* Se la lezione era scaduta e abbandonata, con il primo gesto si ricomincia. */
  function gesto() { if (L.touch()) LL.lessonKeyUI.ended(); }
  ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, gesto, { capture: true, passive: true }));
  document.addEventListener('logicalab:session', function () { aggiorna(); setTimeout(disegna, 0); });
  window.addEventListener('storage', aggiorna);
  setInterval(aggiorna, 30000);
  /* La scelta nella scheda della sessione arriva dopo l'evento della sessione: si ridisegna subito. */
  const scegli = L.setAvatar;
  L.setAvatar = function () { const r = scegli.apply(L, arguments); disegna(); return r; };
  /* La colonna la crea tiles.js, caricato dopo questo file: si disegna un attimo dopo che è nata. */
  document.addEventListener('DOMContentLoaded', function () { setTimeout(aggiorna, 0); });
  aggiorna();
})();
