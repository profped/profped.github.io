/* Dashboard – elenco delle suite. Per aggiungerne una basta una voce qui sotto.
   Il formato è quello delle app nel nucleo (perciò `LogicaLab.apps`): qui ogni voce è una suite.
   - `livello` decide l'ordine nella fila; `icon` è il simbolo del tassello; `path` è l'indirizzo della suite.
   - `status`: 'ready' si apre; 'soon' scrive «In arrivo» e non si apre. Una suite in costruzione
     ma apribile è 'ready', con la dicitura in `title`. */
window.LogicaLab = window.LogicaLab || {};

LogicaLab.gruppi = [
  { id: 'suite', titolo: 'Scegli una suite', descrizione: 'Ognuna raccoglie più app sullo stesso tema.', ordine: 1 }
];

LogicaLab.apps = [
  {
    id: 'logica-lab', gruppo: 'suite', livello: 1,
    title: 'Logica Lab', icon: '🧠',
    description: 'Star Battle, Hashi e Sudoku: trova gli errori, completa gli schemi, scopri le prime mosse.',
    path: 'https://profped.github.io/logica-lab/', status: 'ready'
  },
  {
    id: 'labirinti', gruppo: 'suite', livello: 2,
    title: 'Labirinti', icon: '🌀',
    description: 'Trova la strada, guida un robot, disegna mappe e costruisci labirinti.',
    path: 'https://profped.github.io/labirinti/', status: 'ready'
  },
  {
    id: 'circuiti', gruppo: 'suite', livello: 3,
    title: 'Circuiti (in costruzione)', icon: '⚡',
    description: 'Scopri come si collegano i componenti su una breadboard. Per ora ci sono 2 app, le altre arriveranno.',
    path: 'https://profped.github.io/circuiti/', status: 'ready'
  }
];
