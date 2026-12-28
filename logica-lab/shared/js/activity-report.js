/* Logica Lab – «Concludi lezione», con o senza chiave di lezione (non fa parte del nucleo comune).
   L'attività è tutta la lezione; concludere una sessione (session-ui.js) è un'altra cosa.
   - open(id): finestra in tre passi: 1. il percorso, sessione per sessione in ordine di tempo (niente punti né posizioni);
     2. salvare il resoconto: immagine PNG con il QR, oppure «Copia codice» (activity-code.js); 3. conferma e cancellazione.
   - Il pulsante «Concludi lezione» lo mette header.js, quando un'attività è aperta (o default-lesson-ui.js, se comincia dopo).
   Va caricato dopo session-ui.js, certificate.js, vendor/qrcode.js e activity-code.js, prima di header.js. */
window.LogicaLab = window.LogicaLab || {};

LogicaLab.activityReport = (function () {
  const FATTO_KEY = 'logicalab.activity.done';      // sessionStorage: dopo il ricaricamento si conferma la cancellazione
  const GRADI = ['Passeggiata', 'Sfida', 'Impresa', 'Leggenda'];
  const A = () => LogicaLab.activity;
  const S = () => LogicaLab.session;
  const plural = (n, uno, molti) => n + ' ' + (n === 1 ? uno : molti);

  /* ---------- I dati (senza interfaccia) ---------- */
  function ordineGradi(a, b) {
    const i = GRADI.indexOf(a), j = GRADI.indexOf(b);
    return (i < 0 ? GRADI.length : i) - (j < 0 ? GRADI.length : j);
  }
  function conti(sum) {
    const gradi = [];
    sum.path.forEach(p => { if (p.level && gradi.indexOf(p.level) < 0) gradi.push(p.level); });
    return {
      provate: sum.path.length,
      risolte: sum.path.filter(p => p.solved).length,
      senzaAiuti: sum.path.filter(p => p.solved && !p.helped).length,
      gradi: gradi.sort(ordineGradi)
    };
  }
  /* Il percorso dell'attività: le sessioni dalla prima all'ultima, con i loro Traguardi. */
  function percorso(id) {
    const sessioni = A().sessionIds(id).map(sid => S().summary(sid)).filter(Boolean)
      .sort((a, b) => a.startedAt - b.startedAt)
      .map(sum => ({
        sum: sum, conti: conti(sum),
        traguardi: S().traguardi(sum.id).map(t => 'Traguardo ' + t.fasciaNome + ': ' + t.appTitle.replace(/:.*$/, ''))
      }));
    return {
      sessioni: sessioni,
      risolte: sessioni.reduce((n, x) => n + x.conti.risolte, 0)
    };
  }
  function titolo(sum) { return (LogicaLab.sessionText && LogicaLab.sessionText.titleLabel(sum)) || 'Sessione'; }
  function righe(x) {
    const c = x.conti;
    const app = x.sum.apps.map(a => a.title).join(' · ');
    const out = [c.provate
      ? plural(c.risolte, 'prova risolta', 'prove risolte') + ' su ' + c.provate + ' · ' + plural(c.senzaAiuti, 'senza aiuti', 'senza aiuti')
      : 'Nessuna prova conclusa'];
    if (app) out.push(app + (c.gradi.length ? ' · ' + c.gradi.join(', ') : ''));
    return out;
  }

  /* ---------- Il codice e il QR ---------- */
  function codice(id) {
    const a = A().list().filter(x => x.id === id)[0];
    return a ? LogicaLab.activityCode.build(a, A().sessionData(id)) : '';
  }
  /* Il QR del testo, o null se è troppo lungo perfino con la correzione più leggera. */
  function qr(testo) {
    for (const livello of ['M', 'L']) {
      try {
        const q = window.qrcode(0, livello);
        q.addData(testo, 'Alphanumeric');
        q.make();
        return q;
      } catch (e) { /* troppo lungo: si prova il livello successivo */ }
    }
    return null;
  }

  /* ---------- L'immagine del resoconto ---------- */
  function draw(canvas, dati) {
    const W = 1240, PASSO = 40;
    const blocchi = dati.percorso.sessioni.map((x, i) => ({
      testa: (i + 1) + '. ' + titolo(x.sum) + ' – ' + S().clockText(x.sum.startedAt),
      righe: righe(x).concat(x.traguardi.map(t => '★ ' + t))
    }));
    const q = dati.codice ? qr(dati.codice) : null;
    const n = q ? q.getModuleCount() : 0;
    const punto = q ? Math.max(4, Math.floor(640 / n)) : 0;       // pixel interi: il QR resta nitido
    const lato = n * punto;
    const elenco = 420 + blocchi.reduce((h, b) => h + 70 + b.righe.length * PASSO, 0);
    canvas.width = W;
    canvas.height = elenco + (q ? lato + 8 * punto + 80 : 60);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, canvas.height);
    ctx.strokeStyle = '#3b5bdb'; ctx.lineWidth = 8; ctx.strokeRect(30, 30, W - 60, canvas.height - 60);
    function scrivi(testo, x, y, size, weight, color) {
      let s = size;
      do { ctx.font = weight + ' ' + s + 'px system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; s -= 2; }
      while (ctx.measureText(testo).width > W - x - 70 && s > 14);
      ctx.fillStyle = color; ctx.fillText(testo, x, y);
    }
    scrivi('◆  LOGICA LAB', 80, 110, 34, '700', '#3b5bdb');
    scrivi('Resoconto della lezione', 80, 180, 56, '700', '#1f2430');
    scrivi(dati.nome || '………………………………', 80, 250, 44, '700', '#2c46b0');
    scrivi((dati.classe ? 'Classe ' + dati.classe + ' · ' : '') + new Date(dati.inizio).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }) +
      ' · ' + plural(blocchi.length, 'sessione', 'sessioni') + ' · ' + plural(dati.percorso.risolte, 'prova risolta', 'prove risolte'), 80, 300, 30, '400', '#5a6275');
    let y = 390;
    blocchi.forEach(function (b) {
      scrivi(b.testa, 80, y, 32, '700', '#1f2430');
      b.righe.forEach(r => { y += PASSO; scrivi(r, 120, y, 28, '400', '#1f2430'); });
      y += 70;
    });
    if (q) {
      const x0 = Math.floor((W - lato) / 2), y0 = elenco + 4 * punto;      // 4 punti di margine bianco attorno
      ctx.fillStyle = '#000000';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) ctx.fillRect(x0 + c * punto, y0 + r * punto, punto, punto);
      scrivi('QR per l\u2019insegnante: contiene solo i dati delle prove, senza nomi.', 80, y0 + lato + 4 * punto + 30, 26, '400', '#5a6275');
    } else {
      scrivi('Il codice è troppo lungo per un QR: usa «Copia codice».', 80, elenco, 26, '400', '#5a6275');
    }
  }

  /* ---------- Il dialog [finestra] in tre passi ---------- */
  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function btn(text, cls, fai) {
    const b = el('button', cls || 'btn', text);
    b.type = 'button';
    b.addEventListener('click', fai);
    return b;
  }

  function open(id) {
    const a = A().list().filter(x => x.id === id)[0];
    if (!a) return;
    const chi = A().who(id);
    const t = (uno, molti) => (chi.pair ? molti : uno);
    const stato = { passo: 1, nome: chi.name, salvato: false };
    const dati = () => ({ nome: stato.nome.trim(), classe: a.classe, inizio: a.startedAt, percorso: percorso(id), codice: codice(id) });
    const TITOLI = ['Il percorso della lezione', 'Salva il resoconto', 'Conferma'];
    const pila = (...pezzi) => { const n = el('div', 'stack'); n.append(...pezzi.filter(Boolean)); return n; };
    let dlg;

    /* I tre passi, sempre in vista in fondo a sinistra: si leggono, non si premono. */
    function elencoPassi() {
      const ol = el('ol');
      TITOLI.forEach(function (titolo, i) {
        const li = el('li');
        const qui = i + 1 === stato.passo;
        if (qui) li.setAttribute('aria-current', 'step');
        li.appendChild(el(qui ? 'strong' : 'span', '', titolo));
        ol.appendChild(li);
      });
      return ol;
    }

    /* Ogni passo restituisce { spiega: a sinistra, corpo: a destra, pulsanti: il principale per ultimo }. */
    function vai(n) {
      stato.passo = n;
      const h = el('h3', '', 'Passo ' + n + ' di 3 · ' + TITOLI[n - 1]);
      h.tabIndex = -1;
      const p = [passo1, passo2, passo3][n - 1](dati());
      dlg.imposta({ spiega: [h].concat(p.spiega), passi: elencoPassi(), corpo: p.corpo, pulsanti: p.pulsanti });
      h.focus();
    }

    function passo1(d) {
      const ol = el('ol', 'att-percorso');
      d.percorso.sessioni.forEach(function (x) {
        const li = el('li');
        li.appendChild(el('strong', '', titolo(x.sum) + ' – ' + S().clockText(x.sum.startedAt)));
        righe(x).forEach(r => li.appendChild(el('div', 'ses-note', r)));
        x.traguardi.forEach(r => li.appendChild(el('div', 'ses-note', '★ ' + r)));
        ol.appendChild(li);
      });
      return {
        spiega: ['La lezione comprende tutte le sue sessioni: concludere una sola sessione è un\u2019altra cosa. ' +
          'Qui ' + t('rivedi', 'rivedete') + ' il percorso, poi ' + t('salvi', 'salvate') + ' il resoconto e alla fine i dati si cancellano da questo computer.',
        'Fino all\u2019ultima conferma non si cancella nulla.'],
        corpo: d.percorso.sessioni.length ? ol : el('p', 'ses-note', 'In questa lezione non ci sono ancora sessioni.'),
        pulsanti: [btn(t('Torno ad allenarmi', 'Torniamo ad allenarci'), 'btn', () => dlg.close()), btn('Avanti', 'btn btn--primary', () => vai(2))]
      };
    }

    function passo2(d) {
      const f = el('div', 'field');
      const lab = el('label', '', t('Il tuo nome sul resoconto', 'I vostri nomi sul resoconto'));
      lab.htmlFor = 'att-nome';
      const inp = el('input', 'text-input');
      inp.id = 'att-nome'; inp.type = 'text'; inp.maxLength = 70; inp.autocomplete = 'off'; inp.value = stato.nome;
      f.append(lab, inp);
      const canvas = el('canvas', 'cert-preview att-anteprima');
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', 'Anteprima del resoconto della lezione');
      inp.addEventListener('input', () => { stato.nome = inp.value; draw(canvas, dati()); });
      const scarica = btn('Scarica PNG', 'btn btn--primary', () => {
        canvas.toBlob(b => LogicaLab.certificate.download(b, 'resoconto-lezione-logica-lab.png'), 'image/png');
        stato.salvato = true;
      });
      const lc = el('label', '', 'Codice (stesso contenuto del QR, senza nomi)');
      lc.htmlFor = 'att-codice';
      const area = el('textarea', 'text-input att-codice');
      area.id = 'att-codice'; area.readOnly = true; area.rows = 3; area.value = d.codice;
      const campoCodice = el('div', 'field');
      campoCodice.append(lc, area);
      const esito = el('p', 'ses-note');
      esito.setAttribute('role', 'status');
      /* Se il browser non permette di copiare, il codice resta selezionato: basta Ctrl+C. */
      function copia() {
        const aMano = () => { area.focus(); area.select(); esito.textContent = 'Il codice è selezionato: ' + t('copialo', 'copiatelo') + ' con Ctrl+C (Cmd+C sul Mac).'; };
        if (!navigator.clipboard) { aMano(); return; }
        navigator.clipboard.writeText(area.value).then(() => { stato.salvato = true; esito.textContent = 'Codice copiato.'; }, aMano);
      }
      const consegna = LogicaLab.consegna && pila(
        el('p', '', 'Per migliorare le app: ' + t('copia', 'copiate') + ' anche i dati della lezione e ' + t('incollali', 'incollateli') + ' nel modulo su Classroom. Non contengono nomi.'),
        LogicaLab.consegna.riquadro());
      const pagina = el('div', 'cert-pagina');
      pagina.append(pila(canvas, scarica), pila(f, campoCodice, btn('Copia codice', 'btn', copia), esito));
      draw(canvas, d);
      return {
        spiega: ['Facoltativo: se ' + t('vuoi', 'volete') + ', ' + t('invia', 'inviate') + ' l\u2019immagine all\u2019insegnante su Classroom.',
          'Attenzione: il file scaricato resta su questo computer, di solito nella cartella Download, anche dopo aver concluso la lezione.'],
        corpo: pila(pagina, consegna),
        pulsanti: [btn('Indietro', 'btn', () => vai(1)), btn('Avanti', 'btn btn--outline', () => vai(3))]
      };
    }

    function passo3(d) {
      return {
        spiega: 'Concludendo la lezione si cancellano da questo computer le sue sessioni, le partite a metà e i progressi. Non si può tornare indietro.',
        corpo: pila(
          !stato.salvato && d.percorso.sessioni.length
            ? el('p', '', t('Non hai', 'Non avete') + ' ancora scaricato il resoconto né copiato il codice: dopo la cancellazione non si potranno più avere.') : null,
          el('p', 'ses-note', 'I file già scaricati non si cancellano: restano sul computer.')),
        pulsanti: [btn('Indietro', 'btn', () => vai(2)), btn('Concludi e cancella', 'btn btn--primary', () => {
          try { sessionStorage.setItem(FATTO_KEY, '1'); } catch (e) { /* ignora */ }
          A().remove(id);
          location.reload();               // subito: la pagina ha ancora in memoria la partita dell'attività
        })]
      };
    }

    dlg = LogicaLab.ui.dialog('Concludi la lezione', null, { spiega: null, noBackdropClose: true });
    vai(1);
  }

  /* ---------- Conferme dopo il ricaricamento ---------- */
  function avviso(titolo, spiega, testo, chiudi) {
    const ok = btn(chiudi, 'btn btn--primary', () => d.close());
    const d = LogicaLab.ui.dialog(titolo, testo, { spiega: spiega, pulsanti: [ok], primo: ok, conferma: true });
  }

  function confermaAttivazione() {
    let attivata = false;
    try { attivata = sessionStorage.getItem('logicalab.activity.started') === '1'; sessionStorage.removeItem('logicalab.activity.started'); } catch (e) { /* ignora */ }
    if (!attivata || !A().current()) return;
    avviso('Sei nella lezione', 'Da adesso le sessioni su questo computer fanno parte della lezione.',
      'Tieni la chiave: serve per rientrare se il computer o il browser si chiude. Alla fine della lezione usa «Concludi lezione».', 'Ho capito');
  }

  function confermaCancellazione() {
    let fatto = false;
    try { fatto = sessionStorage.getItem(FATTO_KEY) === '1'; sessionStorage.removeItem(FATTO_KEY); } catch (e) { /* ignora */ }
    if (!fatto) return;
    avviso('Lezione conclusa', 'I dati della lezione sono stati cancellati da questo computer.',
      'I file scaricati restano: di solito sono nella cartella Download.', 'Chiudi');
  }

  if (typeof document !== 'undefined' && LogicaLab.ui) {
    confermaCancellazione();
    confermaAttivazione();
  }

  return { open, percorso, conti, righe, codice, draw };
})();
