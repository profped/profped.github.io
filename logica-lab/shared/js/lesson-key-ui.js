/* Logica Lab – la chiave di lezione sullo schermo: il riquadro in «Impostazioni», il rientro dopo una chiusura e la domanda
   «È tuo questo allenamento?». Le regole stanno in activity.js. Va caricato subito dopo activity.js. */
(function () {
  const LL = window.LogicaLab, A = LL.activity, UI = LL.ui, K = LL.lessonKey;
  const FINITA_KEY = 'logicalab.activity.ended';      // sessionStorage: dopo il ricaricamento si dice che la lezione è finita

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function btn(text, cls, fai) { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fai); return b; }
  function segna(k) { try { sessionStorage.setItem(k, '1'); } catch (e) { /* ignora */ } }

  function entrata(nuova) { if (nuova) segna('logicalab.activity.started'); location.reload(); }

  /* Su questo computer c'è già un allenamento senza chiave: di chi è? */
  function chiediDiChi(q, chiave) {
    const molti = q.pair;
    const scegli = unisci => () => { d.close(); A.start(chiave, unisci); entrata(true); };
    const corpo = (molti ? 'Se è vostro, continua' : 'Se è tuo, continua') + ' nella lezione con la chiave. Altrimenti si cancella da questo computer.';
    // niente `primo`: nessuna delle due risposte è già scelta, perché una cancella e l'altra unisce
    const d = UI.dialog(molti ? 'È vostro questo allenamento?' : 'È tuo questo allenamento?', corpo, {
      spiega: 'Su questo computer c\u2019è già un allenamento' + (q.name ? ' di ' + q.name : '') + ', iniziato alle ' + K.ora(q.startedAt) + '.',
      pulsanti: [btn('No, cancellalo', 'btn', scegli(false)), btn(molti ? 'Sì, è il nostro' : 'Sì, è il mio', 'btn btn--primary', scegli(true))],
      conferma: true, noBackdropClose: true
    });
  }

  /* Campo, pulsante e risposta. fatto(chiave, r) si chiama quando la chiave è accettata.
     `invia` è legato al modulo con l'attributo form: funziona, anche con Invio, pure se sta in fondo al dialog [finestra]. */
  function modulo(id, aiuto, azione, fatto) {
    const f = el('form', 'stack');
    f.id = id + '-modulo';
    f.noValidate = true;
    const campo = el('div', 'field');
    const lab = el('label', '', 'Chiave di lezione');
    lab.htmlFor = id;
    const inp = el('input', 'text-input lesson-key');
    inp.id = id; inp.type = 'text'; inp.maxLength = 40; inp.autocomplete = 'off'; inp.spellcheck = false;
    inp.setAttribute('autocapitalize', 'characters');
    const help = el('p', 'field__help', aiuto);
    help.id = id + '-aiuto';
    inp.setAttribute('aria-describedby', help.id);
    campo.append(lab, inp, help);
    const ok = el('button', 'btn btn--primary', azione);
    ok.type = 'submit';
    ok.setAttribute('form', f.id);
    const row = el('div', 'row');
    row.appendChild(ok);
    const esito = el('p', 'field__help');
    esito.setAttribute('role', 'status');
    f.append(campo, row, esito);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      const r = A.start(inp.value);
      if (!r.ok) { esito.textContent = r.messaggio; inp.focus(); return; }
      if (r.uguale) { esito.textContent = 'Sei già in questa lezione.'; return; }
      fatto(inp.value, r);
    });
    return { form: f, input: inp, row: row, invia: ok };
  }

  /* ---------- Impostazioni ----------
     Il pannello è del nucleo (settings.js), che lo apre con ui.dialog(): qui si aggiunge il riquadro in cima alla prima scheda.
     Il riquadro «Codice lezione» del nucleo non compare più, perché dipende da LogicaLab.lessonCode, che non c'è. */
  function riquadro() {
    const box = el('section', 'stack');
    const a = A.current();
    box.appendChild(el('h3', 'settings-section', 'Lezione'));
    box.appendChild(modulo('set-lezione', a && a.code
      ? 'Sei nella lezione della classe ' + a.classe + '. Per finirla usa «Concludi lezione». Una chiave diversa ne inizia un\u2019altra.'
      : 'Scrivi la chiave che ti dà l\u2019insegnante. Senza chiave puoi allenarti lo stesso.',
    'Entra nella lezione', (chiave, r) => { if (r.chiedi) chiediDiChi(r.chiedi, chiave); else entrata(true); }).form);
    return box;
  }
  const dialogo = UI.dialog;
  UI.dialog = function (titolo, corpo, opzioni) {
    if (titolo === 'Impostazioni') {
      const scheda = corpo.querySelector('.tabs + *') || corpo;
      scheda.insertBefore(riquadro(), scheda.firstChild);
    }
    return dialogo.call(UI, titolo, corpo, opzioni);
  };

  /* ---------- Rientro dopo una chiusura ---------- */
  function rientro() {
    const a = A.list().filter(x => x.code && Date.now() < x.endsAt).sort((x, y) => y.seenAt - x.seenAt)[0];
    if (!a) { A.leave(); return; }
    let deciso = false;
    const m = modulo('rientro-lezione', 'Senza chiave comincia un allenamento nuovo. Fino alle ' + K.ora(a.endsAt) + ' si può ancora rientrare con la chiave, da «Impostazioni».',
      'Rientra', (chiave, r) => { deciso = true; d.close(); entrata(r.activity.id !== a.id); });
    m.row.remove();
    const senza = btn('Continua senza chiave', 'btn', () => { deciso = true; d.close(); A.leave(); });
    // senza una risposta non si va avanti: se la finestra viene chiusa, ricompare
    const d = UI.dialog('Rientra nella lezione', m.form, {
      spiega: ['Su questo computer c\u2019è una lezione della classe ' + a.classe + ', iniziata alle ' + K.ora(a.startedAt) + '.',
        'Per rientrare e ritrovare le sessioni scrivi di nuovo la chiave.'],
      pulsanti: [senza, m.invia], primo: m.input, noBackdropClose: true, onClose: () => { if (!deciso) rientro(); }
    });
  }

  function finita() {
    const ok = btn('Ho capito', 'btn btn--primary', () => d.close());
    const d = UI.dialog('Lezione finita', 'Puoi cominciare un nuovo allenamento.', {
      spiega: 'La lezione di prima era scaduta: le sue sessioni sono state cancellate da questo computer.',
      pulsanti: [ok], primo: ok, conferma: true
    });
  }

  LL.lessonKeyUI = { ended() { segna(FINITA_KEY); location.reload(); } };

  let detto = false;
  try { detto = sessionStorage.getItem(FINITA_KEY) === '1'; sessionStorage.removeItem(FINITA_KEY); } catch (e) { /* ignora */ }
  if (detto || A.esito() === 'finita') finita();
  if (A.esito() === 'verifica') A.verify(function (r) {
    if (r === 'entra') location.reload();
    else if (r === 'chiave') rientro();
  });
})();
