/* Le descrizioni delle suite sotto i tasselli, prese da apps.js.
   Sul tassello la descrizione compare solo con mouse o tastiera; qui si legge anche al tocco.
   Non dipende dal nucleo: se il nucleo non si carica, da qui le suite si aprono lo stesso. */
(function () {
  const lista = document.getElementById('elenco');
  LogicaLab.apps.slice().sort((a, b) => a.livello - b.livello).forEach(function (suite) {
    const voce = document.createElement('li');
    const nome = document.createElement(suite.status === 'soon' ? 'span' : 'a');
    if (suite.status !== 'soon') nome.href = suite.path;
    nome.textContent = suite.title;
    voce.append(nome, (suite.status === 'soon' ? ' (in arrivo): ' : ': ') + suite.description);
    lista.appendChild(voce);
  });
})();
