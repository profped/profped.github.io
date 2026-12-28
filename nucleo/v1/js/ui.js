/* NUCLEO COMUNE delle suite (v1): si modifica solo qui, repo prof-pedrelli/nucleo. */
/* Logica Lab – piccoli componenti di interfaccia condivisi.
   Per ora: il dialog [finestra] «Libro aperto», unico per tutte le suite. A sinistra la spiegazione, a destra il lavoro,
   in basso a destra i pulsanti. La misura è sempre la stessa (base.css, .ll-libro): se il contenuto è lungo, scorre dentro. */
window.LogicaLab = window.LogicaLab || {};

LogicaLab.ui = (function () {
  let conto = 0;

  /* Una spiegazione può essere un testo (diventa un paragrafo), un nodo DOM o un elenco di testi e nodi. */
  function nodi(x) {
    return [].concat(x).filter(v => v != null && v !== '').map(function (v) {
      if (v.nodeType) return v;
      const p = document.createElement('p');
      p.textContent = v;
      return p;
    });
  }

  function pezzo(tag, cls) {
    const n = document.createElement(tag);
    n.className = cls;
    return n;
  }

  /* Se il contenuto non ci sta, la zona si può raggiungere con Tab e scorrere con le frecce. */
  function scorrevole(zona, nome) {
    function guarda() {
      const serve = zona.scrollHeight > zona.clientHeight + 1;
      if (serve === zona.hasAttribute('tabindex')) return;
      if (serve) { zona.tabIndex = 0; zona.setAttribute('role', 'region'); zona.setAttribute('aria-label', nome); }
      else if (zona !== document.activeElement) ['tabindex', 'role', 'aria-label'].forEach(a => zona.removeAttribute(a));
    }
    if (!window.ResizeObserver) return;
    const ro = new ResizeObserver(guarda);
    const segui = () => { ro.disconnect(); ro.observe(zona); Array.from(zona.children).forEach(c => ro.observe(c)); };
    new MutationObserver(segui).observe(zona, { childList: true });
    segui();
  }

  /* Apre il dialog con un titolo e un contenuto (un nodo DOM). Si chiude con ✕, con Esc o cliccando fuori. Restituisce l'elemento <dialog>.
     options:
       spiega           la spiegazione, a sinistra sotto il titolo (testo, nodo o elenco); senza, a sinistra c'è solo il titolo
       passi            un nodo fisso in fondo a sinistra, per i lavori in più passi: il titolo diventa piccolo, quello del passo è un <h3> in `spiega`
       pulsanti         elenco di pulsanti per la zona in basso a destra: il principale per ultimo
       primo            l'elemento che riceve il focus all'apertura (nelle conferme: «Annulla»)
       conferma         true: una domanda breve (role="alertdialog"), con il contenuto al centro
       classe           una classe in più sull'elemento <dialog>
       resta            true: si crea chiuso e resta nella pagina; lo apre chi lo ha creato, con showModal()
       noBackdropClose  true: il clic fuori non chiude (per i dialog in cui si scrive)
       onClose          funzione chiamata alla chiusura
     Il dialog restituito ha imposta({ titolo, spiega, passi, corpo, pulsanti }): cambia solo le parti indicate, senza riaprirlo.
     `wide` e `full`, di prima, non cambiano più la misura: sono accettati per le chiamate già scritte nelle suite. */
  function libro(title, bodyNode, options) {
    const opts = options || {};
    const id = 'll-libro-' + (++conto);
    const semplice = !('spiega' in opts) && !opts.wide && !opts.full;      // le chiamate brevi delle suite: poche righe, al centro
    const d = pezzo('dialog', 'll-dialog ll-libro' + (opts.conferma || semplice ? ' ll-libro--breve' : '') + (opts.classe ? ' ' + opts.classe : ''));
    d.setAttribute('aria-labelledby', id);

    const sx = pezzo('div', 'll-libro__sx');
    const h = pezzo('h2', 'll-libro__titolo');
    h.id = id;
    const spiega = pezzo('div', 'll-libro__spiega');
    spiega.id = id + '-spiega';
    const testo = pezzo('div', 'll-libro__testo');
    testo.append(h, spiega);
    const passi = pezzo('div', 'll-libro__passi');
    sx.append(testo, passi);

    const dx = pezzo('div', 'll-libro__dx');
    const close = pezzo('button', 'll-libro__chiudi');
    close.type = 'button';
    close.textContent = '✕';
    close.setAttribute('aria-label', 'Chiudi');
    close.addEventListener('click', () => d.close());
    const corpo = pezzo('div', 'll-libro__corpo');
    const piede = pezzo('div', 'll-libro__piede');
    dx.append(close, corpo, piede);
    d.append(sx, dx);

    d.imposta = function (p) {
      if ('titolo' in p) h.textContent = p.titolo;
      if ('spiega' in p) { spiega.replaceChildren(...nodi(p.spiega)); testo.scrollTop = 0; }
      if ('passi' in p) { passi.replaceChildren(...nodi(p.passi)); d.classList.toggle('ll-libro--passi', !!passi.firstChild); }
      if ('corpo' in p) { corpo.replaceChildren(...nodi(p.corpo)); corpo.scrollTop = 0; }
      if ('pulsanti' in p) piede.replaceChildren(...nodi(p.pulsanti));
    };
    d.imposta({ titolo: title, spiega: opts.spiega, passi: opts.passi, corpo: bodyNode, pulsanti: opts.pulsanti });
    if (opts.conferma) {
      d.setAttribute('role', 'alertdialog');
      if (spiega.firstChild) d.setAttribute('aria-describedby', spiega.id);
    }
    scorrevole(testo, 'Spiegazione');
    scorrevole(corpo, 'Contenuto');

    d.addEventListener('click', e => { if (e.target === d && !opts.noBackdropClose) d.close(); });   // clic sullo sfondo
    d.addEventListener('close', () => { if (!opts.resta) d.remove(); if (opts.onClose) opts.onClose(); });

    document.body.appendChild(d);
    if (!opts.resta) d.showModal();
    if (opts.primo && d.open) opts.primo.focus();
    return d;
  }

  /* `dialog` è il nome che usano le suite; `libro` è lo stesso. */
  return { dialog: libro, libro };
})();
