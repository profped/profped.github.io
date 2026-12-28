/* Pagina dell'insegnante: crea la chiave di lezione (shared/js/lesson-key.js). Non salva nulla. */
(function () {
  const K = LogicaLab.lessonKey;
  const $ = id => document.getElementById(id);
  const out = $('chiave'), copia = $('copia'), esito = $('esito'), fino = $('fino');

  'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(l => {
    const o = document.createElement('option');
    o.textContent = l;
    $('sezione').appendChild(o);
  });

  let chiave = null, scade = 0;
  function mostra() {
    const scaduta = !!chiave && Date.now() >= scade;
    $('h-chiave').textContent = chiave ? 'Chiave della ' + chiave.slice(0, 2) : 'Chiave di lezione';
    out.textContent = chiave || '';
    out.classList.toggle('docente-chiave--scaduta', scaduta);
    fino.textContent = !chiave ? 'Scegli la classe e premi «Crea la chiave».'
      : scaduta ? 'Scaduta: per far entrare altri studenti crea una chiave nuova.'
      : 'Per entrare: fino alle ' + K.ora(scade) + '.';
    copia.hidden = !chiave || scaduta;
  }
  $('form').addEventListener('submit', function (e) {
    e.preventDefault();
    const adesso = Date.now();
    chiave = K.build($('anno').value + $('sezione').value, adesso);
    scade = K.parse(chiave, adesso).creata + K.INGRESSO;
    esito.textContent = '';
    mostra();
  });
  /* Un'altra classe: la chiave sullo schermo non è più la sua. */
  $('form').addEventListener('change', function () { chiave = null; esito.textContent = ''; mostra(); });

  /* Se il browser non permette di copiare, la chiave resta selezionata: basta Ctrl+C (o Cmd+C). */
  function seleziona() {
    const r = document.createRange();
    r.selectNodeContents(out);
    const s = window.getSelection();
    s.removeAllRanges();
    s.addRange(r);
    esito.textContent = 'La chiave è selezionata: copiala con Ctrl+C (Cmd+C sul Mac).';
  }
  copia.addEventListener('click', () => {
    if (!navigator.clipboard) { seleziona(); return; }
    navigator.clipboard.writeText(chiave).then(() => { esito.textContent = 'Copiata.'; }, seleziona);
  });
  setInterval(mostra, 5000);
  mostra();
})();
