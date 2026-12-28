/* Pagina dell'insegnante: legge, scarica e cancella le misure di questo computer (shared/js/misure.js). */
(function () {
  const M = LogicaLab.misure;
  const $ = id => document.getElementById(id);
  const titolo = id => { const a = (LogicaLab.apps || []).find(x => x.id === id); return a ? a.title : id; };

  function mostra() {
    const db = M.leggi();
    const perApp = {};
    db.prove.forEach(p => {
      const a = perApp[p.app] = perApp[p.app] || { prove: 0, risolte: 0, lasciate: 0 };
      a.prove++;
      if (p.esito === 'risolta') a.risolte++;
      if (p.esito === 'lasciata' || p.esito === 'aperta') a.lasciate++;
    });
    const corpo = $('tabella').tBodies[0];
    corpo.textContent = '';
    Object.keys(perApp).sort().forEach(id => {
      const tr = corpo.insertRow();
      [titolo(id), perApp[id].prove, perApp[id].risolte, perApp[id].lasciate].forEach(v => { tr.insertCell().textContent = v; });
    });
    $('tabella').hidden = !db.prove.length;
    $('totale').textContent = db.prove.length === 1 ? '1 prova registrata.' : db.prove.length + ' prove registrate.';
    $('scarica').disabled = $('cancella').disabled = !db.prove.length && !db.guasti.length;
  }

  function scaricaFile(testo, inizio, stato) {
    const d = new Date(), due = n => (n < 10 ? '0' : '') + n;
    const nome = inizio + '-' + d.getFullYear() + due(d.getMonth() + 1) + due(d.getDate()) + '-' + due(d.getHours()) + due(d.getMinutes()) + '.csv';
    // il segno iniziale (BOM) fa leggere bene le lettere accentate ai fogli di calcolo
    const url = URL.createObjectURL(new Blob(['\ufeff' + testo], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    $(stato).textContent = 'File scaricato: ' + nome;
  }
  $('scarica').addEventListener('click', () => scaricaFile(M.csv(), 'logica-lab-prove', 'esito'));

  const risposte = () => LogicaLab.consegna.raccogli($('risposte').value);
  $('risposte').addEventListener('input', () => {
    const r = risposte();
    const n = r.resoconti.length, prove = r.resoconti.reduce((t, x) => t + x.prove.length, 0);
    $('lette').textContent = !$('risposte').value.trim() ? '' :
      'Resoconti letti: ' + n + ' · prove: ' + prove + ' · doppi invii scartati: ' + r.doppi + ' · testi incompleti o alterati: ' + r.rotti + '.';
    $('unisci').disabled = !n;
  });
  $('unisci').addEventListener('click', () => {
    const prove = [], guasti = [];
    risposte().resoconti.forEach(x => {
      const extra = { lezione: x.codice || 'senza chiave', resoconto: x.numero };
      x.prove.forEach(p => prove.push(Object.assign(p, extra)));
      x.guasti.forEach(g => guasti.push(Object.assign(g, extra)));
    });
    scaricaFile(M.tabella(prove, guasti, [['lezione', 'chiave di lezione'], ['resoconto', 'numero resoconto']]), 'logica-lab-risposte', 'lette');
  });

  $('cancella').addEventListener('click', () => {
    const pulsante = (testo, classe, fai) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = classe; b.textContent = testo;
      b.addEventListener('click', fai);
      return b;
    };
    const annulla = pulsante('Annulla', 'btn', () => d.close());
    const cancella = pulsante('Cancella tutto', 'btn btn--primary', () => {
      d.close();
      M.cancella();
      $('esito').textContent = 'Dati cancellati.';
      mostra();
    });
    const d = LogicaLab.ui.dialog('Cancellare tutti i dati delle prove di questo computer?', $('totale').textContent, {
      spiega: 'Non si possono recuperare.',
      pulsanti: [annulla, cancella], primo: annulla, conferma: true
    });
  });

  window.addEventListener('storage', mostra);
  mostra();
})();
