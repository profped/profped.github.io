/* Identità della suite Circuiti per le parti comuni del nucleo. La usano la home e le app 01 e 02,
   che la caricano prima di shared/core/session.js: da qui nascono le chiavi delle sessioni (`circuiti.*`).
   `chiave` separa i salvataggi delle suite (stanno allo stesso indirizzo) e non va cambiata. */
window.LogicaLab = window.LogicaLab || {};
LogicaLab.suite = { nome: 'Circuiti', chiave: 'circuiti' };
