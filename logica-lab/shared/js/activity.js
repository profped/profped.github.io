/* Logica Lab – la lezione (solo di Logica Lab: non fa parte del nucleo comune). Per il nucleo è un'«attività».
   Con o senza chiave la lezione è la stessa cosa: session.js segna con il suo id le sessioni fatte finché è aperta e mostra
   solo quelle; partite a metà e progressi stanno in chiavi a parte (vedi progress.js); remove() cancella tutto.
   - Con la chiave (lesson-key.js) si apre con start(); senza, da sola con la prima sessione: open().
   - Dura 1 ora, prorogabile a 2 (default-lesson.js). Alla scadenza non interrompe chi lavora.
   - CHIUSURA: si riconosce perché la scheda del browser non ricorda più la lezione (sessionStorage). Ricaricare, cambiare app
     o restare fermi non sono una chiusura; nemmeno aprire una seconda scheda con la prima ancora aperta.
   - Alla riapertura: senza chiave si riprende; con la chiave va reinserita (la pagina resta «bloccata»: current() è null);
     se intanto è scaduta si cancella.
   - Una lezione scaduta si cancella anche quando si torna dopo più di 10 minuti fermi o in un altro giorno: ended().
   - Una lezione con chiave lasciata aperta resta da parte fino alla scadenza: ci si rientra con la stessa chiave.
   Va caricato dopo ui.js e lesson-key.js, prima di progress.js e delle app: decide appena la pagina si apre.
   Test: node shared/js/activity.test.js */
window.LogicaLab = window.LogicaLab || {};

LogicaLab.activity = (function () {
  const KEY = 'logicalab.activity.v1';              // { v: 2, current: id | null, items: [...] }; `current` lo legge anche settings.js (nucleo)
  const TAB_KEY = 'logicalab.activity.tab';         // sessionStorage: la lezione di questa scheda
  const SESSIONS_KEY = 'logicalab.sessions.v2';     // di session.js: qui si cancellano o si spostano le sessioni di una lezione
  const TEMA_KEY = 'logicalab.tema.v1';             // di settings.js: { id, at, activity }
  const DATI = ['logicalab.progress.v1', 'logicalab.game.v1'];
  const MIN = 60 * 1000;
  const DURATA = 60 * MIN, FERMO = 10 * MIN, RISPOSTA_MS = 250;
  const SEGNI = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

  let bloccata = false;                             // c'è una lezione, ma questa pagina non ci può ancora entrare
  let nota = null;                                  // la lezione che questa pagina conosce

  function get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignora */ } }
  function del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignora */ } }
  function read() {
    const db = get(KEY);
    return db && db.v === 2 && Array.isArray(db.items) ? db : { v: 2, current: null, items: [] };
  }
  function write(db) { set(KEY, db); nota = db.current; }
  function find(db, id) { return id ? db.items.find(x => x.id === id) || null : null; }
  function setTab(id) { try { if (id) sessionStorage.setItem(TAB_KEY, id); else sessionStorage.removeItem(TAB_KEY); } catch (e) { /* ignora */ } }
  function tab() { try { return sessionStorage.getItem(TAB_KEY); } catch (e) { return null; } }

  /* ---------- Sessioni, partite e progressi di una lezione ---------- */
  function readSessions() { const s = get(SESSIONS_KEY); return s && Array.isArray(s.sessions) ? s : { sessions: [], last: null }; }
  function sessions(id) { return readSessions().sessions.filter(x => x.activity === id); }
  function sessionIds(id) { return sessions(id).map(s => s.id); }
  /* Le sessioni come sono salvate (servono al codice del resoconto). */
  function sessionData(id) { return sessions(id); }

  /* I nomi scritti nella sessione più recente che ne ha. */
  function who(id) {
    const s = sessions(id).filter(x => (x.name || '').trim()).sort((a, b) => b.lastActive - a.lastActive)[0];
    return s ? { name: s.name.trim(), pair: !!(s.pair && s.names && s.names[0].trim() && s.names[1].trim()) } : { name: '', pair: false };
  }

  const chiaveDati = (base, id) => (id ? base + ':' + id : base);
  /* Partite e progressi passano da una lezione (o da prima della lezione: da = null) a un'altra. Quelli già presenti restano. */
  function moveData(da, a) {
    DATI.forEach(function (k) {
      const v = get(chiaveDati(k, da));
      if (v) set(chiaveDati(k, a), Object.assign(v, get(chiaveDati(k, a))));
      del(chiaveDati(k, da));
    });
    const t = get(TEMA_KEY);
    if (t && (t.activity || null) === da) { t.activity = a; set(TEMA_KEY, t); }
  }

  /* L'ultimo segno di vita: un gesto sulla pagina (seenAt) o il lavoro in una sessione. */
  function lastActive(a) { return sessions(a.id).reduce((t, s) => Math.max(t, s.lastActive || 0), a.seenAt); }

  /* ---------- Lezione in corso ---------- */
  function vera() { const db = read(); return find(db, db.current); }
  function current() { return bloccata ? null : vera(); }
  function currentId() { const a = current(); return a ? a.id : null; }
  function list() { return read().items.slice(); }
  /* Cambia la lezione in corso rileggendo l'archivio: due schede non si sovrascrivono. */
  function update(fn) {
    if (bloccata) return false;
    const db = read(), a = find(db, db.current);
    if (!a) return false;
    fn(a);
    write(db);
    return true;
  }

  function newId() {
    let s = '';
    for (let i = 0; i < 8; i++) s += SEGNI[Math.floor(Math.random() * SEGNI.length)];
    return s;
  }
  function enter(db, a) {
    db.current = a.id;
    bloccata = false;
    write(db);
    setTab(a.id);
    return a;
  }
  function create(k, now) {
    const db = read();
    const a = { id: newId(), code: k ? k.code : null, classe: k ? k.classe : null, startedAt: now, endsAt: now + DURATA, seenAt: now,
      asked: false, avatar: null, size: 'normale', check: false };
    db.items.push(a);
    return enter(db, a);
  }

  /* La lezione senza chiave: parte con la prima sessione e tiene la partita già cominciata. */
  function open(now) {
    if (current()) return current();
    const a = create(null, now || Date.now());
    moveData(null, a.id);
    return a;
  }

  /* Entra con la chiave. Chi chiama ricarica poi la pagina. Risposte:
     { ok: false, messaggio } chiave non valida; { ok: true, activity, uguale? } fatto;
     { ok: true, chiedi: { startedAt, name, pair } } c'è già un allenamento senza chiave: va richiamata con unisci = true
     (le sue sessioni passano nella lezione con la chiave) o false (si cancella). */
  function start(testo, unisci, now) {
    now = now || Date.now();
    const K = LogicaLab.lessonKey, letta = K.parse(testo, now);
    if (!letta.ok) return letta;
    const gia = read().items.find(x => x.code === letta.code && now < x.endsAt);      // su questo computer vale fino alla fine
    const c = gia ? letta : K.check(testo, now);
    if (!c.ok) return c;
    const cur = vera();
    if (gia && cur && cur.id === gia.id) {
      const uguale = !bloccata;
      enter(read(), gia);
      return { ok: true, activity: gia, uguale: uguale };
    }
    const scaduta = !!cur && now >= cur.endsAt;
    const libera = cur && !cur.code && !scaduta && sessionIds(cur.id).length ? cur : null;
    if (libera && unisci === undefined) {
      const w = who(libera.id);
      return { ok: true, chiedi: { startedAt: libera.startedAt, name: w.name, pair: w.pair } };
    }
    const a = gia ? enter(read(), gia) : create(c, now);
    if (libera && unisci) unite(libera, a.id);
    else if (cur && (scaduta || !cur.code)) remove(cur.id);
    return { ok: true, activity: a };
  }
  /* L'allenamento senza chiave entra nella lezione a: sessioni, partite, avatar. */
  function unite(da, a) {
    const s = readSessions();
    s.sessions.forEach(x => { if (x.activity === da.id) x.activity = a; });
    set(SESSIONS_KEY, s);
    moveData(da.id, a);
    const db = read(), l = find(db, a);
    if (!l.avatar) { l.avatar = da.avatar; l.size = da.size; }
    l.da = da.id;                                    // per misure.js: è la stessa lezione
    db.items = db.items.filter(x => x.id !== da.id);
    write(db);
  }

  /* Lascia da parte la lezione con chiave («Continua senza chiave»). */
  function leave() {
    const db = read();
    db.current = null;
    bloccata = false;
    write(db);
    setTab(null);
  }

  /* Un gesto sulla pagina: il segno si riscrive al massimo ogni 5 secondi. */
  function seen(now) {
    now = now || Date.now();
    const a = current();
    if (a && now - a.seenAt >= 5000) update(x => { x.seenAt = now; });
    if (a) setTab(a.id);
  }

  /* Cancella una lezione: sessioni, partite e progressi. Chi chiama ricarica la pagina. */
  function remove(id) {
    const s = readSessions();
    const via = s.sessions.filter(x => x.activity === id).map(x => x.id);
    if (via.length) {
      s.sessions = s.sessions.filter(x => x.activity !== id);
      if (via.indexOf(s.last) >= 0) s.last = null;
      set(SESSIONS_KEY, s);
    }
    DATI.forEach(k => del(chiaveDati(k, id)));
    const db = read();
    db.items = db.items.filter(a => a.id !== id);
    if (db.current === id) db.current = null;
    write(db);
    if (tab() === id) setTab(null);
  }

  /* Scaduta e abbandonata: più di 10 minuti fermi, o un altro giorno. */
  function abbandonata(a, now) {
    return now >= a.endsAt && (now - lastActive(a) > FERMO || new Date(a.startedAt).toDateString() !== new Date(now).toDateString());
  }
  function ended(now) { const a = current(); return !!a && abbandonata(a, now || Date.now()); }

  /* Suite 1.62.0: il formato è cambiato. Alla prima apertura si toglie ciò che era salvato prima. */
  function rinnova() {
    const db = get(KEY);
    if (db && db.v === 2) return;
    const chiavi = [];
    try { for (let i = 0; i < localStorage.length; i++) chiavi.push(localStorage.key(i)); } catch (e) { /* ignora */ }
    const vecchie = [SESSIONS_KEY, 'logicalab.session.v1', 'logicalab.lesson.v1'];
    chiavi.filter(k => vecchie.indexOf(k) >= 0 || DATI.some(d => k === d || k.indexOf(d + ':') === 0)).forEach(del);
    setTab(null);
    write({ v: 2, current: null, items: [] });
  }

  /* Che cosa fare quando si apre una pagina: 'nessuna' | 'continua' | 'finita' (cancellata) | 'verifica' (riaperta dopo una
     chiusura, o seconda scheda: lo dice verify). */
  function onOpen(now) {
    now = now || Date.now();
    rinnova();
    read().items.filter(a => a.id !== read().current && now >= a.endsAt).forEach(a => remove(a.id));
    const a = vera();
    nota = a ? a.id : null;
    if (!a) return 'nessuna';
    if (tab() === a.id) {
      if (abbandonata(a, now)) { remove(a.id); return 'finita'; }
      seen(now);
      return 'continua';
    }
    if (!a.code && now < a.endsAt) { seen(now); return 'continua'; }
    bloccata = true;
    return 'verifica';
  }

  /* Dopo 'verifica': aperta = un'altra scheda è già nella lezione. Risponde 'entra' (va ricaricata la pagina) | 'finita' | 'chiave'. */
  function resolve(aperta, now) {
    now = now || Date.now();
    const a = vera();
    if (!a) { bloccata = false; return 'finita'; }
    if (aperta) { enter(read(), a); return 'entra'; }
    if (now >= a.endsAt) { remove(a.id); bloccata = false; return 'finita'; }
    return 'chiave';
  }

  /* Le schede si parlano: chi è già nella lezione risponde a chi si apre. */
  let canale = null;
  function verify(fine) {
    const id = (vera() || {}).id;
    let deciso = false;
    const decidi = aperta => { if (!deciso) { deciso = true; fine(resolve(aperta)); } };
    if (canale) {
      canale.addEventListener('message', e => { if (e.data && e.data.presente === id) decidi(true); });
      canale.postMessage({ cerca: id });
    }
    setTimeout(() => decidi(false), RISPOSTA_MS);
  }

  let esito = null;
  if (typeof document !== 'undefined' && LogicaLab.ui) {
    if (window.BroadcastChannel) {
      canale = new BroadcastChannel('logicalab.activity');
      canale.addEventListener('message', e => { if (e.data && e.data.cerca && e.data.cerca === currentId()) canale.postMessage({ presente: e.data.cerca }); });
    }
    esito = onOpen();
    if (LogicaLab.settings) LogicaLab.settings.applyGlobal();     // se la lezione è finita, il suo tema non vale più
    /* Un'altra scheda ha aperto o chiuso una lezione: questa pagina riparte dai dati giusti, senza richiedere la chiave. */
    window.addEventListener('storage', function (e) {
      if (e.key !== KEY) return;
      const id = (vera() || {}).id || null;
      if (id === nota) return;
      if (!bloccata) setTab(id);
      location.reload();
    });
  }

  return { start, open, leave, remove, current, currentId, list, who, sessionIds, sessionData, update, seen, ended, onOpen, resolve, verify,
    lastActive, DURATA, FERMO, esito: () => esito };
})();
