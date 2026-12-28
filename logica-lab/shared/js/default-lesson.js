/* Logica Lab – la «lezione» sempre presente, vista da chi si allena (solo di Logica Lab: non fa parte del nucleo comune).
   I dati stanno in activity.js; qui ci sono durata e proroga, avatar, e ciò che mostra la zona «Lezione».
   - Con o senza chiave è uguale. Senza chiave parte con la prima sessione, comunque nasca (start, record, setWho).
   - Dura 1 ora, si proroga una volta fino a 2 ore; finisce con «Concludi lezione» o dopo la scadenza (vedi activity.js).
   - L'avatar sta qui, non nella sessione; con la fine della lezione si cancella. Nessun nome, nessun dato personale.
   Va caricato dopo activity.js e session.js. Test: node shared/js/default-lesson.test.js */
window.LogicaLab = window.LogicaLab || {};

LogicaLab.lesson = (function () {
  const A = LogicaLab.activity, S = LogicaLab.session;
  const ORA = 60 * 60 * 1000;
  const MASSIMO = 2 * ORA, AVVISO = 10 * 60 * 1000;
  const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
  const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

  /* La lezione deve esserci prima che session.js crei la sessione, che così ne fa parte. */
  function conLezione(nome, serve) {
    const prima = S[nome];
    S[nome] = function () { if (serve.apply(null, arguments)) A.open(); return prima.apply(S, arguments); };
  }
  conLezione('start', () => true);
  conLezione('record', () => true);
  conLezione('setWho', (w, id) => !id && !!w && (w.names || []).some(n => String(n || '').trim()));
  conLezione('setName', n => !!String(n || '').trim());

  /* 'ufficiale' (con la chiave) | 'default' (senza) | null */
  function type() { const a = A.current(); return a ? (a.code ? 'ufficiale' : 'default') : null; }
  function avatar() { return (A.current() || {}).avatar || null; }
  /* a = [primo, secondo], ognuno { n: 1…15, pose: 'base'|'busto'|'testa' } oppure null. */
  function setAvatar(a) { return A.update(l => { l.avatar = a && a.some(Boolean) ? a : null; l.check = false; }); }
  /* Quanto si vede l'avatar nella colonna («Personalizza»): si azzera con la lezione (computer condivisi). */
  function size() { return (A.current() || {}).size || 'normale'; }
  function setSize(v) { return A.update(l => { l.size = v; }); }

  /* Che cosa mostra la zona «Lezione»: orario di inizio, chiave (se c'è) e nomi delle sessioni. null se non c'è una lezione. */
  function info() {
    const a = A.current();
    if (!a) return null;
    const mie = A.sessionData(a.id).sort((x, y) => (x.startedAt || 0) - (y.startedAt || 0));
    return { startedAt: a.startedAt, code: a.code, classe: a.classe, sessions: mie.map(s => ({ id: s.id, title: String(s.title || '').trim() || 'Senza nome' })) };
  }
  /* Il giorno di un istante, secondo l'orologio del computer: «domenica 27 dicembre» o, in breve, «dom 27 dic». */
  function dayText(ts, breve) {
    const d = new Date(ts), taglia = t => (breve ? t.slice(0, 3) : t);
    return taglia(GIORNI[d.getDay()]) + ' ' + d.getDate() + ' ' + taglia(MESI[d.getMonth()]);
  }
  /* La sessione fa parte della lezione in corso? */
  function contains(id) { const a = A.current(); return !!a && A.sessionIds(a.id).indexOf(id) >= 0; }

  /* Va chiamata a ogni gesto. true se la lezione era scaduta e abbandonata: è stata cancellata e la pagina va ricaricata.
     Computer condivisi: dopo 10 minuti senza attività la scheda chiede se l'avatar è ancora di chi è lì. */
  function touch(now) {
    now = now || Date.now();
    const a = A.current();
    if (!a) return false;
    if (A.ended(now)) { A.remove(a.id); return true; }
    if (a.avatar && !a.check && now - A.lastActive(a) > A.FERMO) A.update(l => { l.check = true; });
    A.seen(now);
    return false;
  }
  function needsCheck() { const a = A.current(); return !!(a && a.check && a.avatar); }

  /* La proroga si propone una sola volta, negli ultimi 10 minuti. Chi chiama lo fa solo tra una prova e l'altra. */
  function takeOffer(now) {
    now = now || Date.now();
    const a = A.current();
    if (!a || a.asked || now >= a.endsAt || a.endsAt - now > AVVISO) return false;
    return A.update(l => { l.asked = true; });
  }
  function extend() { return A.update(l => { l.endsAt = l.startedAt + MASSIMO; }); }

  return { type, avatar, setAvatar, size, setSize, info, dayText, contains, touch, needsCheck, takeOffer, extend };
})();
