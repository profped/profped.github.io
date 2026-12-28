/* Circuiti – elenco delle app per la home (formato di Logica Lab; la home è quella del nucleo).
   Gruppi: ogni app appartiene a una sola serie (`gruppo`) e `livello` decide l'ordine nella fila.
   `breve` è il nome sul tassello; `pubblicata` (AAAA-MM-GG, il giorno in cui l'app arriva su main) fa comparire «Nuova» per 30 giorni.
   Per `breve` e `pubblicata` valgono le regole del README del nucleo. `status`: 'ready' oppure 'soon' («In arrivo»).
   Le sessioni delle app 01 e 02 usano un altro elenco: shared/js/suite-registry.js. */
window.LogicaLab = window.LogicaLab || {};

LogicaLab.gruppi = [
  { id: 'breadboard', titolo: 'Breadboard', descrizione: 'Scopri come sono collegati i fori e costruisci i collegamenti.', ordine: 1 },
  { id: 'circuiti', titolo: 'Circuiti', descrizione: 'Quando passa la corrente, e quanta.', ordine: 2 },
  { id: 'componenti', titolo: 'Componenti e schemi', descrizione: 'Riconosci i componenti, leggi gli schemi e trova che cosa non va.', ordine: 3 }
];

LogicaLab.apps = [
  {
    id: '01-breadboard-trainer', gruppo: 'breadboard', livello: 1,
    title: 'Breadboard Trainer', breve: 'Riconosci i collegamenti', icon: '🔎', pubblicata: '2026-12-16',
    description: 'Stesso nodo, tramite resistenza o isolati? 3 gradi di difficoltà da 20 prove.',
    path: 'apps/01-breadboard-trainer/index.html', status: 'ready'
  },
  {
    id: '02-breadboard-connector', gruppo: 'breadboard', livello: 2,
    title: 'Breadboard Connector', breve: 'Collega i punti', icon: '🔌', pubblicata: '2026-12-16',
    description: 'Allenamento sui collegamenti indiretti.',
    path: 'apps/02-breadboard-connector/index.html', status: 'ready'
  },
  {
    id: '05-led-resistore', gruppo: 'breadboard', livello: 3,
    title: 'LED e resistore su breadboard', breve: 'Accendi il LED', icon: '🚦',
    description: 'Costruisci il tuo primo circuito sulla breadboard.',
    path: 'apps/05-led-resistore/index.html', status: 'soon'
  },
  {
    id: '03-circuito-semplice', gruppo: 'circuiti', livello: 1,
    title: 'Circuito semplice', breve: 'Chiudi il circuito', icon: '💡',
    description: 'Pila, lampadina e interruttore: circuito aperto e chiuso.',
    path: 'apps/03-circuito-semplice/index.html', status: 'soon'
  },
  {
    id: '06-serie-parallelo', gruppo: 'circuiti', livello: 2,
    title: 'Serie e parallelo', breve: 'Serie o parallelo', icon: '🔀',
    description: 'Come cambiano luce e corrente collegando i componenti in modi diversi.',
    path: 'apps/06-serie-parallelo/index.html', status: 'soon'
  },
  {
    id: '07-legge-di-ohm', gruppo: 'circuiti', livello: 3,
    title: 'Legge di Ohm', breve: 'Calcola con Ohm', icon: '🧮',
    description: 'Tensione, corrente e resistenza con slider interattivi.',
    path: 'apps/07-legge-di-ohm/index.html', status: 'soon'
  },
  {
    id: '04-componenti-base', gruppo: 'componenti', livello: 1,
    title: 'Componenti base', breve: 'Riconosci i componenti', icon: '🧩',
    description: 'Conduttori, isolanti e simboli dei componenti.',
    path: 'apps/04-componenti-base/index.html', status: 'soon'
  },
  {
    id: '08-schemi-elettrici', gruppo: 'componenti', livello: 2,
    title: 'Leggere gli schemi', breve: 'Leggi lo schema', icon: '🗺️',
    description: 'Dai simboli dello schema al circuito reale.',
    path: 'apps/08-schemi-elettrici/index.html', status: 'soon'
  },
  {
    id: '09-trova-errore', gruppo: 'componenti', livello: 3,
    title: 'Trova l\'errore', breve: 'Trova errori', icon: '🔧',
    description: 'Debug: scopri perché il circuito non funziona.',
    path: 'apps/09-trova-errore/index.html', status: 'soon'
  }
];
