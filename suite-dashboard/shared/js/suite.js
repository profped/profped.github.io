/* L'identità della dashboard, letta dal nucleo comune (https://github.com/prof-pedrelli/nucleo).
   Va caricato per primo: senza `chiave` il nucleo userebbe quella di Logica Lab.
   `chiave` è solo della dashboard: le suite stanno allo stesso indirizzo e non va mai condivisa con loro. */
window.LogicaLab = window.LogicaLab || {};
LogicaLab.suite = { nome: 'Palestra di logica', chiave: 'dashboard' };
