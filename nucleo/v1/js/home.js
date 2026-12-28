/* NUCLEO COMUNE delle suite (v1): si modifica solo qui, repo prof-pedrelli/nucleo. */
/* Home: ogni serie (gruppo di apps.js) è una fila orizzontale di tasselli quadrati.
   - L'ordine delle file è casuale: resta 2 ore sul dispositivo, poi si rimescola.
   - Nella fila l'ordine è quello di `livello`.
   - Sul tassello: logo (o `icon`), nome breve (`breve`, se manca `title`), «Nuova» e «Da riprendere».
   - La descrizione compare al passaggio del mouse o con il fuoco da tastiera.
   - Nella testata, «Tutte le suite» porta alla dashboard (non nella dashboard stessa).
   Le sessioni si aprono dal pulsante in testata (header.js). */
(function () {
  /* «Nuova»: dal giorno di `pubblicata` (AAAA-MM-GG, in apps.js) per 30 giorni di calendario. */
  const GIORNI_NUOVA = 30;
  function eNuova(pubblicata, oggi) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(pubblicata || '');
    if (!m) return false;
    const ora = oggi || new Date();
    const giorni = (Date.UTC(ora.getFullYear(), ora.getMonth(), ora.getDate()) - Date.UTC(+m[1], +m[2] - 1, +m[3])) / 86400000;
    return giorni >= 0 && giorni < GIORNI_NUOVA;
  }
  LogicaLab.home = { eNuova: eNuova };

  const root = document.getElementById('gruppi');
  if (!root) return;

  /* «Tutte le suite»: prima del primo pulsante della testata, dove nelle app sta «Tutte le app».
     Indirizzo completo, perché una suite può stare anche su un altro sito. Senza testata o pulsante non si aggiunge. */
  const TUTTE_LE_SUITE = 'https://profped.github.io/suite-dashboard/';
  const primoPulsante = document.querySelector('header button');
  if (primoPulsante && (LogicaLab.suite || {}).chiave !== 'dashboard') {
    const a = document.createElement('a');
    a.className = 'tutte-le-suite';
    a.href = TUTTE_LE_SUITE;
    a.textContent = 'Tutte le suite';
    primoPulsante.before(a);
  }

  const apps = LogicaLab.apps || [];
  const DURATA = 2 * 60 * 60 * 1000;
  const CHIAVE = (((LogicaLab.suite || {}).chiave) || 'logicalab') + '.home.ordine.v1';

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  /* Logo da shared/loghi/: decorativo, il nome è sempre scritto accanto. */
  function logo(file, cls) {
    const img = el('img', 'll-logo ' + cls);
    img.src = 'shared/loghi/' + file;
    img.alt = '';
    img.draggable = false;
    return img;
  }

  function daRiprendere(id) {
    const g = LogicaLab.progress && LogicaLab.progress.loadGame(id);
    return !!(g && !g.finished);
  }

  /* ---------- Ordine delle file ---------- */
  function ordinate(gruppi) {
    const ids = gruppi.map(g => g.id);
    let salvato = null;
    try { salvato = JSON.parse(localStorage.getItem(CHIAVE)); } catch (e) { /* ignora */ }
    const prima = salvato && Array.isArray(salvato.ordine) ? salvato.ordine : [];
    const eta = salvato ? Date.now() - salvato.quando : NaN;
    let ordine = prima;
    const valido = eta >= 0 && eta < DURATA && prima.length === ids.length && ids.every(id => prima.includes(id));
    if (!valido) {
      do {
        ordine = ids.slice();
        for (let i = ordine.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [ordine[i], ordine[j]] = [ordine[j], ordine[i]];
        }
      } while (ordine.length > 1 && ordine.join() === prima.join());   // mai uguale al precedente
      try { localStorage.setItem(CHIAVE, JSON.stringify({ quando: Date.now(), ordine: ordine })); } catch (e) { /* ignora */ }
    }
    return ordine.map(id => gruppi.find(g => g.id === id));
  }

  /* ---------- Descrizione al passaggio ---------- */
  const fumetto = el('div', 'fumetto');
  fumetto.setAttribute('aria-hidden', 'true');       // ai lettori di schermo arriva da aria-describedby
  fumetto.hidden = true;
  document.body.appendChild(fumetto);
  let attesa = 0;

  function nascondi() { clearTimeout(attesa); fumetto.hidden = true; }
  function mostra(tassello, titolo, testo, ritardo) {
    nascondi();
    attesa = setTimeout(function () {
      fumetto.replaceChildren(el('strong', '', titolo), el('span', '', testo));
      fumetto.hidden = false;
      const r = tassello.getBoundingClientRect(), f = fumetto.getBoundingClientRect();
      const largo = document.documentElement.clientWidth;
      const x = Math.max(8, Math.min(r.left + r.width / 2 - f.width / 2, largo - f.width - 8));
      const sotto = r.bottom + 6;
      fumetto.style.left = x + 'px';
      fumetto.style.top = (sotto + f.height > window.innerHeight - 8 ? r.top - f.height - 6 : sotto) + 'px';
    }, ritardo);
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') nascondi(); });
  window.addEventListener('scroll', nascondi, true);

  /* ---------- Tassello ---------- */
  function tassello(app) {
    const soon = app.status === 'soon';
    const t = el(soon ? 'div' : 'a', 'tassello' + (soon ? ' tassello--soon' : ''));
    if (!soon) { t.href = app.path; t.draggable = false; }

    if (app.logo) t.appendChild(logo(app.logo, 'tassello__logo'));
    else {
      const icona = el('span', 'tassello__icona', app.icon || '◆');
      icona.setAttribute('aria-hidden', 'true');
      t.appendChild(icona);
    }
    t.appendChild(el('span', 'tassello__nome', app.breve || app.title));

    const nuova = !soon && eNuova(app.pubblicata), ripresa = !soon && daRiprendere(app.id);
    if (soon) t.appendChild(el('span', 'tag tassello__segno tassello__segno--nuova', 'In arrivo'));
    if (nuova) t.appendChild(el('span', 'tag tassello__segno tassello__segno--nuova', 'Nuova'));
    if (ripresa) t.appendChild(el('span', 'tag tag--ok tassello__segno tassello__segno--ripresa', '▶'));

    const stato = (nuova ? ' Nuova.' : '') + (ripresa ? ' Da riprendere.' : '');
    const testo = (soon ? 'Sta arrivando: ci stiamo lavorando.' : app.description) + stato;
    const desc = el('span', 'visually-hidden', testo);
    desc.id = 'desc-' + app.id;
    t.appendChild(desc);
    if (!soon) {
      t.setAttribute('aria-label', app.title);
      t.setAttribute('aria-describedby', desc.id);
    }

    t.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') mostra(t, app.title, testo, 350); });
    t.addEventListener('pointerleave', nascondi);
    t.addEventListener('focus', () => { if (t.matches(':focus-visible')) mostra(t, app.title, testo, 0); });
    t.addEventListener('blur', nascondi);
    return t;
  }

  /* ---------- Fila scorrevole ---------- */
  function freccia(verso, nome) {
    const b = el('button', 'btn fila__freccia fila__freccia--' + (verso < 0 ? 'indietro' : 'avanti'), verso < 0 ? '‹' : '›');
    b.type = 'button';
    b.setAttribute('aria-label', (verso < 0 ? 'App precedenti di ' : 'Altre app di ') + nome);
    return b;
  }

  function fila(g, lista) {
    const riga = el('div', 'fila');
    const vista = el('ul', 'fila__vista');
    lista.forEach(function (a) {
      const li = el('li');
      li.appendChild(tassello(a));
      vista.appendChild(li);
    });
    const indietro = freccia(-1, g.titolo), avanti = freccia(1, g.titolo);
    riga.append(indietro, vista, avanti);

    let passo = 0;   // quanto scorre una freccia

    function frecce() {
      const fuori = riga.classList.contains('fila--scorre');
      const inizio = !fuori || vista.scrollLeft <= 2;
      const fine = !fuori || vista.scrollLeft >= vista.scrollWidth - vista.clientWidth - 2;
      const attivo = document.activeElement;   // letto prima: nascondendo la freccia il fuoco si perde
      indietro.classList.toggle('fila__freccia--spenta', inizio);
      avanti.classList.toggle('fila__freccia--spenta', fine);
      // il fuoco da tastiera non va perso quando la freccia sparisce
      if (fuori && attivo === indietro && inizio) avanti.focus();
      if (fuori && attivo === avanti && fine) indietro.focus();
    }

    /* Se non ci stanno tutti, la finestra si stringe in modo che l'ultimo si veda a metà. */
    function misura() {
      riga.classList.remove('fila--scorre');
      riga.style.maxWidth = '';
      const primo = vista.firstElementChild;
      const stile = getComputedStyle(vista);
      const lato = primo.offsetWidth, spazio = parseFloat(stile.columnGap) || 0;
      const margini = parseFloat(stile.paddingLeft) + parseFloat(stile.paddingRight);
      const serve = lista.length * lato + (lista.length - 1) * spazio;
      if (lato && serve > vista.clientWidth - margini + 1) {
        riga.classList.add('fila--scorre');
        const libero = vista.clientWidth - parseFloat(stile.paddingLeft);
        const interi = Math.max(1, Math.floor((libero - lato / 2) / (lato + spazio)));
        passo = interi * (lato + spazio);
        riga.style.maxWidth = (passo + lato / 2) + 'px';   // le frecce seguono il bordo della fila
      }
      frecce();
    }

    indietro.addEventListener('click', () => vista.scrollBy({ left: -passo, behavior: 'smooth' }));
    avanti.addEventListener('click', () => vista.scrollBy({ left: passo, behavior: 'smooth' }));
    vista.addEventListener('scroll', frecce, { passive: true });
    new ResizeObserver(() => requestAnimationFrame(misura)).observe(riga);
    return riga;
  }

  const gruppi = (LogicaLab.gruppi || [])
    .filter(g => apps.some(a => a.gruppo === g.id))
    .sort((a, b) => a.ordine - b.ordine);

  ordinate(gruppi).forEach(function (g) {
    const lista = apps.filter(a => a.gruppo === g.id).sort((a, b) => (a.livello || 0) - (b.livello || 0));
    const sec = el('section', 'group');
    sec.setAttribute('aria-labelledby', 'gr-' + g.id);
    const head = el('div', 'group__head');
    const h = el('h2', '', g.titolo);
    h.id = 'gr-' + g.id;
    if (g.logo) h.prepend(logo(g.logo, 'group__logo'));
    head.appendChild(h);
    head.appendChild(el('p', 'group__desc', g.descrizione));
    sec.append(head, fila(g, lista));
    root.appendChild(sec);
  });
})();
