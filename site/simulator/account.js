// 9e Simulator · web3d prototype: the player's save and the game's own accounts (owner, 16 December 2026, before the beta).
// Loaded as the second script of the page (after fail.js), before any game script reads the browser's storage.
//
// SAVE: what a player's progress is in this browser — the save keys (SAVE_KEYS and the walks' «9eWalk_*»): the drill
// levels, the campaign, the open world, the story, the depot, the voice learnt and the voice templates, the skirmishers'
// setup. Everything else (sound, graphics, language, the privacy notice…) is a setting of the device and stays out.
// - The save epoch (SAVE_EPOCH): on 16 December 2026 everyone's progress was reset once (owner); a browser whose
//   «9eSaveEpoch» is older drops its save keys before the game reads them.
// - Export / import: a JSON file { app: '9e-simulator-save', v: SAVE_V, game, at, keys } (Configuració → Compte).
//   SAVE_V is the save format; a file of a newer format is refused, an older one goes through migrate().
// ACCOUNT: the game's own Supabase project «9e Simulator» (separate from the 9e website's accounts; docs/supabase/).
// - Sign-in with e-mail and password; a player of the alpha (copied from the website without a password) who signs in
//   with the website's password is let in through the edge function «claim-account», which checks it with the website.
// - The whole save is one row of «saves». On sign-in, and on each load with a session: the newer of the two copies
//   wins (the account's is applied and the page reloaded once; local changes not yet sent are sent). A change to a save
//   key is sent a few seconds later, and when the page is hidden. Signing out sends what is pending and empties the
//   browser's save, so that the next player starts clean.
(function () {
  'use strict';
  const SB = Object.assign({ url: 'https://ukydzsrsrlltvdjvvbfv.supabase.co', key: 'sb_publishable_xeiQzKeBVr9vhDjqIbdwEQ_GUYIKvyx' }, window.GAME_ACCOUNT_CONFIG || {});
  const SB_LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js';
  const SAVE_KEYS = ['9eProgress', '9e_campaign_v1', '9e_world_v1', '9e_story_v1', '9e_depot_v1', '9eVeu', '9eVeuTpl', '9eSkCfg', '9eBugs'];
  const SAVE_PREFIX = ['9eWalk_'];
  const SAVE_V = 1, SAVE_EPOCH = '2', EPOCH_KEY = '9eSaveEpoch', META_KEY = '9eSaveMeta', GUEST_KEY = '9eGuest', KNOWN_KEY = '9eHadAccount';
  // An account is needed to play (owner, 25 December 2026); only a local copy honours the guest mark, for the probes.
  const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const LS = window.localStorage;
  const rawSet = Storage.prototype.setItem, rawRemove = Storage.prototype.removeItem;
  const isSaveKey = k => typeof k === 'string' && (SAVE_KEYS.includes(k) || SAVE_PREFIX.some(p => k.startsWith(p)));
  const get = k => { try { return LS.getItem(k); } catch (e) { return null; } };
  const put = (k, v) => { try { rawSet.call(LS, k, v); } catch (e) { /* storage full or blocked */ } };
  const del = k => { try { rawRemove.call(LS, k); } catch (e) { /* blocked */ } };
  const saveKeysPresent = () => { const out = []; try { for (let i = 0; i < LS.length; i++) { const k = LS.key(i); if (isSaveKey(k)) out.push(k); } } catch (e) {} return out; };
  const json = (s, d) => { try { const v = JSON.parse(s); return v == null ? d : v; } catch (e) { return d; } };

  // ---- the reset of 16 December 2026 ----
  if (get(EPOCH_KEY) !== SAVE_EPOCH) { for (const k of saveKeysPresent()) del(k); del(META_KEY); put(EPOCH_KEY, SAVE_EPOCH); }

  let meta = json(get(META_KEY), {}) || {};                // { uid: the account this save belongs to (null: no account), at: the account copy's time, dirty }
  const metaSave = () => put(META_KEY, JSON.stringify(meta));
  let applying = false, pushT = 0;
  const listeners = new Set();
  const emit = () => { for (const f of listeners) { try { f(ACCOUNT); } catch (e) { console.error(e); } } };

  function snapshot() { const keys = {}; for (const k of saveKeysPresent()) keys[k] = get(k); return keys; }
  // How much progress a save holds (for the choice between two saves): levels and missions won, days in the world.
  function summary(keys) {
    const p = json(keys['9eProgress'], {}), c = json(keys['9e_campaign_v1'], {}), w = json(keys['9e_world_v1'], {});
    const levels = Object.keys((p && p.levels) || {}).length, missions = Object.keys(c || {}).length, day = (w && w.day) || 0;
    return { levels, missions, day, score: levels + missions * 2 + day };
  }
  function migrate(data, v) { return data; }                    // SAVE_V 1 is the first format: nothing to migrate yet
  function apply(keys, opts = {}) {
    applying = true;
    try { for (const k of saveKeysPresent()) del(k); for (const k of Object.keys(keys || {})) if (isSaveKey(k) && typeof keys[k] === 'string') put(k, keys[k]); }
    finally { applying = false; }
    if (opts.reload !== false) location.reload();
  }
  function markDirty() { if (applying) return; meta.dirty = true; metaSave(); schedule(); }
  Storage.prototype.setItem = function (k, v) { const r = rawSet.call(this, k, v); if (this === LS && isSaveKey(k)) markDirty(); return r; };
  Storage.prototype.removeItem = function (k) { const r = rawRemove.call(this, k); if (this === LS && isSaveKey(k)) markDirty(); return r; };

  // ---- export and import ----
  function exportFile() {
    const d = new Date(), name = '9e-simulator-partida-' + d.toISOString().slice(0, 10) + '.json';
    const blob = new Blob([JSON.stringify({ app: '9e-simulator-save', v: SAVE_V, game: window.GAME_VERSION || (typeof GAME_VERSION === 'string' ? GAME_VERSION : ''), at: d.toISOString(), keys: snapshot() })], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  // Reads a save file; resolves to { ok, keys, summary } or { ok: false, why: 'format' | 'newer' }.
  function readFile(file) {
    return file.text().then(t => {
      const d = json(t, null);
      if (!d || d.app !== '9e-simulator-save' || typeof d.keys !== 'object') return { ok: false, why: 'format' };
      if ((d.v || 1) > SAVE_V) return { ok: false, why: 'newer' };
      const keys = migrate(d.keys, d.v || 1);
      return { ok: true, keys, summary: summary(keys), at: d.at || '' };
    }, () => ({ ok: false, why: 'format' }));
  }
  function importKeys(keys) { meta.dirty = true; metaSave(); apply(keys); }

  // ---- the account ----
  let sb = null, session = null, profile = null, ready, synced = false, lastSync = '';
  const user = () => (session && session.user) || null;
  function loadLib() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve();
    return new Promise((res, rej) => { const s = document.createElement('script'); s.src = SB_LIB; s.async = true; s.onload = res; s.onerror = () => rej(new Error('supabase-js')); document.head.appendChild(s); });
  }
  async function loadProfile() {
    profile = null; if (!user()) return;
    put(KNOWN_KEY, '1');
    const { data } = await sb.from('profiles').select('nom_guerre, alpha').eq('id', user().id).maybeSingle();
    profile = data || { nom_guerre: '', alpha: false };
  }
  async function cloudRow() {
    const { data, error } = await sb.from('saves').select('data, version, updated_at').eq('user_id', user().id).maybeSingle();
    if (error) throw error; return data;
  }
  async function push() {
    if (!user()) return false;
    clearTimeout(pushT);
    const at = new Date().toISOString(), keys = snapshot();
    const { error } = await sb.from('saves').upsert({ user_id: user().id, data: keys, version: SAVE_V, game: String(window.GAME_VERSION || (typeof GAME_VERSION === 'string' ? GAME_VERSION : '')), updated_at: at });
    if (error) { synced = false; emit(); return false; }
    meta = { uid: user().id, at, dirty: false }; metaSave(); synced = true; lastSync = at; emit(); return true;
  }
  function schedule() { if (!user()) return; clearTimeout(pushT); pushT = setTimeout(() => { push().catch(() => {}); }, 4000); }
  // Makes the browser and the account agree. Returns { conflict: { local, cloud } } when this browser holds the progress of
  // another player or of no account and the account has its own: the player chooses (resolve('cloud' | 'local')).
  let pending = null;
  async function sync(interactive) {
    if (!user()) return {};
    const uid = user().id, row = await cloudRow(), local = snapshot(), ls = summary(local);
    if (!row) { if (meta.uid && meta.uid !== uid) { apply({}, { reload: false }); } await push(); return {}; }
    const data = migrate(row.data || {}, row.version || 1);
    if (meta.uid !== uid) {
      if (interactive && !meta.uid && ls.score > 0) { pending = { row: data, at: row.updated_at }; return { conflict: { local: ls, cloud: summary(data) } }; }
      meta = { uid, at: row.updated_at, dirty: false }; metaSave(); apply(data); return { reload: true };
    }
    if (meta.dirty) { await push(); return {}; }
    if (!meta.at || row.updated_at > meta.at) { meta = { uid, at: row.updated_at, dirty: false }; metaSave(); apply(data); return { reload: true }; }
    synced = true; lastSync = meta.at; emit(); return {};
  }
  async function resolve(which) {
    if (!pending || !user()) return;
    const p = pending; pending = null;
    if (which === 'local') { meta = { uid: user().id, at: '', dirty: true }; metaSave(); await push(); location.reload(); }
    else { meta = { uid: user().id, at: p.at, dirty: false }; metaSave(); apply(p.row); }
  }

  async function signIn(email, password) {
    email = String(email || '').trim();
    let r = await sb.auth.signInWithPassword({ email, password }), claimed = false;
    if (r.error && /invalid/i.test(r.error.message || '')) {                   // maybe a player of the alpha, with the website's password
      try {
        const c = await fetch(SB.url + '/functions/v1/claim-account', { method: 'POST', headers: { apikey: SB.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
        if (c.ok) { claimed = true; r = await sb.auth.signInWithPassword({ email, password }); }
      } catch (e) { /* offline: the first error stands */ }
    }
    if (r.error) return { error: r.error };
    session = r.data.session; try { localStorage.removeItem(GUEST_KEY); } catch (e) {}
    await loadProfile();
    const s = await sync(true); emit();
    return Object.assign({ claimed }, s);
  }
  async function signUp(email, password, nom) {
    const r = await sb.auth.signUp({ email: String(email || '').trim(), password, options: { data: { nom_guerre: String(nom || '').trim().slice(0, 32) }, emailRedirectTo: location.origin + location.pathname } });
    if (r.error) return { error: r.error };
    if (r.data.user && Array.isArray(r.data.user.identities) && !r.data.user.identities.length) return { error: { message: 'User already registered' } };
    if (!r.data.session) return { confirm: true };
    session = r.data.session; try { localStorage.removeItem(GUEST_KEY); } catch (e) {}
    await loadProfile(); const s = await sync(true); emit(); return s;
  }
  async function signOut() {
    if (meta.dirty && user()) { try { await push(); } catch (e) {} }
    try { await sb.auth.signOut({ scope: 'local' }); } catch (e) {}
    session = null; profile = null; synced = false;
    applying = true; try { for (const k of saveKeysPresent()) del(k); } finally { applying = false; }
    del(META_KEY); location.reload();
  }
  async function resetPassword(email) { return sb.auth.resetPasswordForEmail(String(email || '').trim(), { redirectTo: location.origin + location.pathname }); }
  async function updatePassword(password) { return sb.auth.updateUser({ password }); }
  async function setNom(nom) {
    const n = String(nom || '').trim().slice(0, 32);
    const { error } = await sb.from('profiles').update({ nom_guerre: n }).eq('id', user().id);
    if (!error) { profile = Object.assign({}, profile, { nom_guerre: n }); emit(); }
    return { error };
  }
  async function deleteAccount() {
    const { error } = await sb.rpc('delete_my_account'); if (error) return { error };
    { const q = scoreQ(); delete q[user().id]; scoreQSave(q); }
    meta = {}; await signOut(); return {};
  }
  // For the game's own requests (scores, ranking): the REST path on the game's project with the player's token.
  function auth() { const u = user(); return u && session.access_token ? { token: session.access_token, id: u.id } : null; }
  function gameFetch(path, opts = {}) {
    const a = auth();
    return fetch(SB.url + path, Object.assign({}, opts, { headers: Object.assign({ apikey: SB.key, Authorization: 'Bearer ' + (a ? a.token : SB.key), 'Content-Type': 'application/json' }, opts.headers || {}) }))
      .then(r => { if (!r.ok) throw new Error('http ' + r.status); return r; });
  }

  // ---- the scores: kept in this browser until the ranking has them ----
  // SCOREQ_KEY holds { uid: { level: { score, detail } } }, the best of each level not yet received. A score is queued
  // before it is sent, so a lost connection, an expired session or a closed tab loses nothing. The server's refusal
  // (400: it does not agree with its detail, or the level does not count) drops it; anything else leaves it for the next try:
  // at the start, on a sign-in or a renewed session, when the connection returns, with the next score, and each minute.
  const SCOREQ_KEY = '9eScoreQ', SCOREQ_EVERY = 60000;
  const scoreQ = () => { const q = json(get(SCOREQ_KEY), {}); return q && typeof q === 'object' && !Array.isArray(q) ? q : {}; };
  const scoreQSave = q => { for (const u of Object.keys(q)) if (!Object.keys(q[u] || {}).length) delete q[u]; if (Object.keys(q).length) put(SCOREQ_KEY, JSON.stringify(q)); else del(SCOREQ_KEY); };
  let scoreRun = null;
  function scoresFlush() {                                       // one at a time; resolves to { level: 'sent' | 'refused' | 'queued' }
    return scoreRun = (scoreRun || Promise.resolve()).then(async () => {
      const out = {}, a = auth(); if (!a) return out;
      for (const level of Object.keys(scoreQ()[a.id] || {})) {
        const e = scoreQ()[a.id][level]; if (!e) continue;
        try { await gameFetch('/rest/v1/rpc/game_submit_score', { method: 'POST', body: JSON.stringify({ p_level: +level, p_score: e.score, p_detail: e.detail }) }); out[level] = 'sent'; }
        catch (x) { out[level] = /^http 400$/.test(x && x.message) ? 'refused' : 'queued'; if (out[level] === 'refused') console.warn('score refused: level ' + level); }
        if (out[level] === 'queued') continue;
        const q = scoreQ(), now = q[a.id] && q[a.id][level];
        if (now && now.score === e.score) { delete q[a.id][level]; scoreQSave(q); }      // a better one queued meanwhile stays
      }
      return out;
    }).catch(() => ({}));
  }
  // Resolves to 'sent', 'refused', 'queued' or 'none' (no account to give it to).
  async function submitScore(level, sc) {
    const uid = (user() && user().id) || meta.uid; if (!uid) return 'none';
    const q = scoreQ(), mine = q[uid] || (q[uid] = {}), old = mine[level];
    if (!old || sc.total > old.score) { mine[level] = { score: sc.total, detail: sc }; scoreQSave(q); }
    return (await scoresFlush())[level] || 'queued';
  }
  addEventListener('online', scoresFlush);
  setInterval(() => { const u = user(); if (u && scoreQ()[u.id]) scoresFlush(); }, SCOREQ_EVERY);

  let recovery = false;
  ready = (async () => {
    await loadLib();
    sb = window.supabase.createClient(SB.url, SB.key, { auth: { storageKey: '9e-game-auth', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' } });
    sb.auth.onAuthStateChange((ev, s) => {
      session = s || null;
      if (ev === 'PASSWORD_RECOVERY') { recovery = true; emit(); }
      if (ev === 'TOKEN_REFRESHED' || ev === 'USER_UPDATED') emit();
      if (ev === 'TOKEN_REFRESHED' || ev === 'SIGNED_IN' || ev === 'INITIAL_SESSION') setTimeout(scoresFlush, 0);   // not inside the library's lock
    });
    const { data } = await sb.auth.getSession(); session = data.session || null;
    if (session) { await loadProfile(); try { const r = await sync(false); if (r.reload) return; } catch (e) { synced = false; } }
    emit();
  })().catch(e => { console.warn('account: ' + (e && e.message)); emit(); });

  // send what is pending when the page is hidden (a tab closed, the computer asleep)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && meta.dirty && user()) push().catch(() => {}); });

  const ACCOUNT = window.ACCOUNT = {
    get ready() { return ready; }, get user() { return user(); }, get profile() { return profile; }, get synced() { return synced; },
    get lastSync() { return lastSync; }, get dirty() { return !!meta.dirty; }, get recovery() { return recovery; }, set recovery(v) { recovery = !!v; },
    get guest() { return LOCAL && get(GUEST_KEY) === '1'; }, get known() { return get(KNOWN_KEY) === '1'; },   // known: someone has signed in on this browser
    signIn, signUp, signOut, resetPassword, updatePassword, setNom, deleteAccount, resolve, push, auth, fetch: gameFetch, submitScore, scoresFlush,
    onChange(f) { listeners.add(f); return () => listeners.delete(f); },
    save: { exportFile, readFile, importKeys, snapshot, summary, keys: SAVE_KEYS, version: SAVE_V, hasProgress: () => summary(snapshot()).score > 0 }
  };
})();
