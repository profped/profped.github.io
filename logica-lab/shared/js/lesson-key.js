/* Logica Lab – la «chiave di lezione».
   Forma:  2B-K7M4P   (7 caratteri: il trattino, gli spazi e le maiuscole non contano)
     2B     classe: anno 1–3 e sezione A–Z
     K7M4   minuto in cui è stata creata, contato dal 1970 e ridotto a 20 bit (si ripete ogni 728 giorni)
     P      carattere di controllo
   Per il primo ingresso vale 1 ora dalla creazione: è il tempo per entrare, non la durata della lezione.
   Senza server si controllano solo forma e ora del computer. Il controllo scopre sempre un carattere sbagliato o due
   vicini scambiati; non è una firma.
   Funziona nel browser e in Node (test: `node shared/js/lesson-key.test.js`). */
(function (root) {
  const ALFABETO = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';      // 32 segni, senza 0 O 1 I
  const MIN = 60 * 1000, GIRO = 1 << 20;
  const INGRESSO = 60 * MIN, TOLLERANZA = 5 * MIN;          // la tolleranza vale se l'orologio del computer è indietro
  const PESI = [2, 3, 4, 5, 6, 7];                          // diversi tra loro, da 0 e da 1

  /* Il valore di un carattere. Le sezioni I e O, che non sono nell'alfabeto, prendono i posti di 2 e 3:
     una sezione è sempre una lettera, quindi non si confondono. */
  function valore(c) { return c === 'I' ? 0 : c === 'O' ? 1 : ALFABETO.indexOf(c); }
  /* Prodotto nel campo a 32 elementi (x^5 + x^2 + 1): con pesi diversi scopre ogni errore singolo e ogni scambio di vicini. */
  function per(a, b) {
    let r = 0;
    for (; b; b >>= 1) { if (b & 1) r ^= a; a <<= 1; if (a & 32) a ^= 37; }
    return r;
  }
  function controllo(sei) {
    let s = 0;
    for (let i = 0; i < 6; i++) s ^= per(i ? valore(sei[i]) : Number(sei[0]), PESI[i]);
    return ALFABETO[s];
  }

  const due = n => (n < 10 ? '0' : '') + n;
  function ora(ts) { const d = new Date(ts); return d.getHours() + ':' + due(d.getMinutes()); }
  function data(ts) { return new Date(ts).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }); }

  /* Prepara una chiave: build('2B', istante). null se la classe non va. */
  function build(classe, adesso) {
    const c = String(classe || '').trim().toUpperCase();
    if (!/^[1-3][A-Z]$/.test(c)) return null;
    let n = Math.floor((adesso === undefined ? Date.now() : adesso) / MIN) % GIRO, t = '';
    for (let i = 0; i < 4; i++) { t = ALFABETO[n % 32] + t; n = Math.floor(n / 32); }
    return c + '-' + t + controllo(c + t);
  }

  /* Legge una chiave: { ok: true, code, classe, creata } oppure { ok: false, motivo, messaggio }.
     creata è l'istante più vicino ad adesso tra quelli possibili. */
  function parse(testo, adesso) {
    const no = (motivo, messaggio) => ({ ok: false, motivo: motivo, messaggio: messaggio });
    const s = String(testo || '').replace(/[\s\-\u2010-\u2015\u2212]/g, '').toUpperCase();
    if (/^LL1/.test(s)) return no('vecchia', 'Questo è un codice di prima, che non vale più. Chiedi all\u2019insegnante la chiave di lezione.');
    if (!/^[1-3][A-Z][0-9A-Z]{5}$/.test(s)) return no('forma', 'Questa non è una chiave di lezione: ha 7 caratteri e comincia con la classe. Controllala.');
    if (!/^[2-9A-HJ-NP-Z]{5}$/.test(s.slice(2)) || controllo(s) !== s[6]) return no('controllo', 'Nella chiave c\u2019è qualche carattere sbagliato. Controllala.');
    const minuto = Math.floor((adesso === undefined ? Date.now() : adesso) / MIN);
    let n = 0;
    for (let i = 2; i < 6; i++) n = n * 32 + valore(s[i]);
    let fa = (((minuto - n) % GIRO) + GIRO) % GIRO;
    if (fa > GIRO / 2) fa -= GIRO;
    return { ok: true, code: s.slice(0, 2) + '-' + s.slice(2), classe: s.slice(0, 2), creata: (minuto - fa) * MIN };
  }

  /* Come parse, ma per il primo ingresso: la chiave deve essere stata creata da meno di un'ora. */
  function check(testo, adesso) {
    adesso = adesso === undefined ? Date.now() : adesso;
    const r = parse(testo, adesso);
    if (!r.ok || (adesso >= r.creata - TOLLERANZA && adesso < r.creata + INGRESSO)) return r;
    const stesso = data(r.creata) === data(adesso);
    const quando = ts => ora(ts) + (stesso ? '' : ' del ' + data(ts));
    const qui = 'Questo computer segna le ' + quando(adesso) + ': ';
    return adesso < r.creata
      ? { ok: false, motivo: 'futura', messaggio: 'La chiave risulta creata alle ' + quando(r.creata) + '. ' + qui + 'forse l\u2019ora è sbagliata. Dillo all\u2019insegnante.' }
      : { ok: false, motivo: 'scaduta', messaggio: 'Con questa chiave si poteva entrare fino alle ' + quando(r.creata + INGRESSO) + '. ' + qui + 'se l\u2019ora è giusta, chiedi una chiave nuova.' };
  }

  const api = { build, parse, check, ora, INGRESSO, TOLLERANZA };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.LogicaLab = root.LogicaLab || {}; root.LogicaLab.lessonKey = api; }
})(typeof window !== 'undefined' ? window : globalThis);
