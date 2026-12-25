// 9e Simulator · web3d prototype: the sign-in screen and the account tab (owner, 16 December 2026, before the beta).
// The screen is the company's roll: Captain Le Jay calls the roll («Passar llista»: sign in) or enlists a recruit
// («Allistar-se»: a new account, with a nom de guerre, as the soldiers of the 1790s had). It opens over the title
// cinematic once the loading screen is gone, unless the player is signed in. **An account is needed to play** (owner,
// 25 December 2026: everyone registered): the screen cannot be closed without one, and the title card's buttons lead back
// to it. Only a local copy still honours «9eGuest» (account.js), for the probes. The screen opens again from the title card's account line and from Configuració → Compte. Other states: the alpha
// players' welcome, the choice between two saves, a new password after a reset link, the check of an e-mail. The texts are
// Catalan, translated by the page's i18n like any other text. Uses window.ACCOUNT (account.js).
(function () {
  'use strict';
  const A = window.ACCOUNT; if (!A) return;
  const NOMS = ['La Tulipe', 'Sans-Souci', 'Bellerose', 'Jolicoeur', 'La Ramée', "Brin-d'Amour", 'Va-de-bon-cœur', 'Fanfan', 'Tranche-Montagne',
    'La Violette', 'Sans-Quartier', "L'Espérance", 'La Fleur', 'Belle-Humeur', 'Prêt-à-boire', 'La Jeunesse', 'Bon-Courage', 'La Grenade', 'Sans-Chagrin',
    'Francœur', 'La Liberté', 'Beausoleil', 'Vadeboncœur', 'La Douceur', 'Pique-Prune', 'Saint-Amour', 'La Rose', 'Joli-Bois'];
  const css = `
  #acct{position:fixed;inset:0;z-index:300;display:none;align-items:center;justify-content:center;font-family:var(--body);color:var(--ink)}
  #acct.open{display:flex}
  #acct .bk{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 40%,rgba(10,16,32,.35),rgba(6,10,20,.82));backdrop-filter:blur(5px) saturate(.85);-webkit-backdrop-filter:blur(5px) saturate(.85);animation:acFade .6s ease both}
  #acct .stage{position:relative;display:flex;margin-top:70px;align-items:flex-end;gap:0;animation:acRise .7s cubic-bezier(.2,.8,.2,1) both}
  #acct .lejay{width:250px;align-self:flex-end;margin-right:-34px;position:relative;z-index:0;filter:drop-shadow(0 18px 24px rgba(0,0,0,.45));animation:acPeek .9s .15s cubic-bezier(.2,.8,.2,1) both}
  #acct .lejay img{width:100%;display:block}
  #acct .say{position:absolute;z-index:3;left:-70px;bottom:calc(100% + 4px);width:230px;background:var(--sheet);border:1px solid var(--line);border-radius:10px;padding:9px 12px;font:italic 15px/1.35 var(--body);box-shadow:0 10px 24px -12px rgba(0,0,0,.6)}
  #acct .say b{font-style:normal;font-family:var(--label);font-size:12px;letter-spacing:.08em;color:var(--chasseur);display:block;margin-bottom:2px;text-transform:uppercase}
  #acct .say:after{content:'';position:absolute;left:170px;bottom:-8px;width:14px;height:14px;background:var(--sheet);border-right:1px solid var(--line);border-bottom:1px solid var(--line);transform:rotate(45deg)}
  #acct .card{position:relative;z-index:1;width:min(430px,calc(100vw - 28px));box-sizing:border-box;background:var(--sheet);border-radius:8px;
    box-shadow:0 30px 60px -20px rgba(0,0,0,.7),0 0 0 1px var(--line);overflow:hidden}
  #acct .band{height:6px;background:linear-gradient(90deg,var(--bleu) 0 33.3%,var(--sheet) 33.3% 66.6%,var(--ecarlate) 66.6%)}
  #acct .in{margin:12px;border:1px solid var(--line);outline:1px solid var(--line);outline-offset:3px;padding:20px 24px 18px;position:relative}
  #acct .crest{display:flex;align-items:center;gap:12px;margin-bottom:6px}
  #acct .crest img{width:54px;height:54px;object-fit:contain;box-sizing:border-box;padding:5px;border-radius:50%;background:#f3efe4;box-shadow:0 0 0 1px var(--line)}
  #acct .eb{font:600 12px var(--label);letter-spacing:.12em;text-transform:uppercase;color:var(--chasseur)}
  #acct h2{font:400 2rem/1.05 var(--display);color:var(--bleu);margin:2px 0 0}
  #acct .sub{font-size:15px;color:var(--muted);margin:4px 0 14px}
  #acct .tabs{display:grid;grid-template-columns:1fr 1fr;border:1px solid var(--line);border-radius:6px;overflow:hidden;margin-bottom:14px}
  #acct .tabs button{border:0;background:transparent;color:var(--muted);font:600 14px var(--label);letter-spacing:.05em;padding:8px 6px;cursor:pointer}
  #acct .tabs button+button{border-left:1px solid var(--line)}
  #acct .tabs button.on{background:var(--bleu);color:var(--on-bleu)}
  #acct label.f{display:block;margin:0 0 11px}
  #acct label.f>span{display:block;font:600 12px var(--label);letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin-bottom:4px}
  #acct .fi{display:flex;align-items:center;border:1px solid var(--line);border-radius:5px;background:var(--paper);transition:border-color .15s,box-shadow .15s}
  #acct .fi:focus-within{border-color:var(--bleu);box-shadow:0 0 0 3px color-mix(in srgb,var(--bleu) 22%,transparent)}
  #acct .fi input{flex:1;min-width:0;border:0;background:transparent;color:var(--ink);font:17px var(--body);padding:9px 11px;outline:none}
  #acct .fi button{border:0;background:transparent;color:var(--muted);cursor:pointer;padding:6px 10px;font:600 12px var(--label);letter-spacing:.05em}
  #acct .fi button:hover{color:var(--bleu)}
  #acct .hint{font-size:13px;color:var(--muted);margin-top:3px}
  #acct .go{width:100%;margin-top:4px;border:0;border-radius:5px;padding:11px;background:var(--bleu);color:var(--on-bleu);font:600 16px var(--label);letter-spacing:.08em;cursor:pointer;position:relative;overflow:hidden}
  #acct .go:hover{filter:brightness(1.08)} #acct .go:disabled{opacity:.6;cursor:wait}
  #acct .go.busy:after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.25),transparent);animation:acShine 1s linear infinite}
  #acct .msg{min-height:1.3em;font-size:14px;margin:8px 0 0;color:var(--ecarlate)} #acct .msg.ok{color:var(--chasseur)}
  #acct .links{display:flex;justify-content:space-between;gap:10px;margin-top:12px;flex-wrap:wrap}
  #acct .lk{border:0;background:transparent;color:var(--bleu);font:14px var(--body);text-decoration:underline;text-underline-offset:3px;cursor:pointer;padding:0}
  #acct .vet{margin-top:14px;padding:9px 11px;border-radius:5px;background:var(--quote-bg);font-size:14px;line-height:1.4;display:flex;gap:9px}
  #acct .vet i{font-style:normal;font-size:18px;line-height:1;color:#c9a23e}
  #acct .back{display:block;margin:14px auto 0;color:var(--muted)}
  #acct .done{text-align:center;padding:6px 0 4px}
  #acct .seal{width:96px;height:96px;margin:6px auto 10px;border-radius:50%;background:radial-gradient(circle at 38% 32%,#d8453b,#8e1c16 70%);color:#f6e7c8;display:flex;align-items:center;justify-content:center;
    font:400 40px var(--display);box-shadow:inset 0 -6px 12px rgba(0,0,0,.35),0 8px 18px -6px rgba(0,0,0,.5);animation:acStamp .55s cubic-bezier(.3,1.6,.5,1) both}
  #acct .seal sup{font-size:18px}
  #acct .done h3{font:400 1.8rem var(--display);color:var(--bleu);margin:0}
  #acct .done p{margin:6px 0 0}
  #acct .medal{display:inline-flex;align-items:center;gap:6px;margin-top:10px;padding:5px 12px;border-radius:99px;background:linear-gradient(135deg,#e7c66b,#b48a2c);color:#2a1d05;font:600 13px var(--label);letter-spacing:.06em}
  #acct .two{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}
  #acct .two button{border:1px solid var(--line);border-radius:6px;background:var(--paper);color:var(--ink);padding:12px 10px;cursor:pointer;text-align:left;font:15px/1.35 var(--body)}
  #acct .two button:hover{border-color:var(--bleu)}
  #acct .two b{display:block;font:600 14px var(--label);letter-spacing:.05em;color:var(--bleu);margin-bottom:4px}
  #acctLine{margin-top:.55rem;font:15px var(--body);color:var(--muted);text-align:center}
  #acctLine button{border:0;background:transparent;color:var(--bleu);font:inherit;text-decoration:underline;text-underline-offset:3px;cursor:pointer;padding:0}
  #acctLine .al{display:inline-block;margin-left:5px;padding:1px 7px;border-radius:99px;background:linear-gradient(135deg,#e7c66b,#b48a2c);color:#2a1d05;font:600 11px var(--label);letter-spacing:.05em;text-decoration:none}
  @keyframes acFade{from{opacity:0}} @keyframes acRise{from{opacity:0;transform:translateY(24px) scale(.98)}}
  @keyframes acPeek{from{opacity:0;transform:translateX(40px)}} @keyframes acShine{from{transform:translateX(-100%)}to{transform:translateX(100%)}}
  @keyframes acStamp{0%{opacity:0;transform:scale(2.2) rotate(-18deg)}100%{opacity:1;transform:scale(1) rotate(-8deg)}}
  @media (max-width:760px){#acct .lejay{display:none}}
  @media (max-height:640px){#acct .in{padding:12px 16px}#acct .crest img{width:40px}#acct h2{font-size:1.6rem}}
  @media (prefers-reduced-motion:reduce){#acct *{animation:none!important}}
  /* Configuració → Compte */
  #cfg3 .pop>.acc3{gap:0;font-size:15px}
  #cfg3 .acc3>.sec3{margin:20px 0 10px}
  #cfg3 .acc3>.sec3:first-child{margin-top:2px}
  #cfg3 .acc3 p{margin:0 0 8px;color:var(--muted)}
  #cfg3 .acc3 p.err{color:var(--ecarlate);margin:6px 0 0}
  #cfg3 .acc3 p.err:empty{display:none}
  #cfg3 .acc3 .row{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
  :root #cfg3 .acc3 button.sec{padding:7px 14px;font-size:12.5px;line-height:1.2;cursor:pointer;margin:0}
  :root #cfg3 .acc3 button.sec.pri{background:var(--bleu)!important;color:var(--on-bleu)!important;border-color:var(--bleu)!important}
  :root #cfg3 .acc3 button.sec.dng{color:var(--ecarlate)!important;border-color:color-mix(in srgb,var(--ecarlate) 55%,transparent)!important;background:transparent!important}
  :root #cfg3 .acc3 button.sec.dng:hover{background:color-mix(in srgb,var(--ecarlate) 14%,transparent)!important;border-color:var(--ecarlate)!important}
  #cfg3 .acc3 .who{display:flex;align-items:center;gap:14px;padding:12px 14px;margin:0 0 10px;border:1px solid var(--line);border-radius:12px}
  #cfg3 .acc3 .ini{flex:none;width:52px;height:52px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--bleu);color:var(--on-bleu);
    font:italic 600 28px var(--display)}
  #cfg3 .acc3 .tx{min-width:0;display:flex;flex-direction:column;gap:2px}
  #cfg3 .acc3 .lb{font:700 11px var(--label);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
  #cfg3 .acc3 .nm{display:flex;align-items:center;flex-wrap:wrap;gap:10px}
  #cfg3 .acc3 .nm b{font:italic 600 24px/1.1 var(--display);color:var(--bleu)}
  #cfg3 .acc3 .al{display:inline-flex;align-items:center;gap:5px;padding:2px 9px 2px 3px;border-radius:99px;background:linear-gradient(135deg,#e7c66b,#b48a2c);color:#2a1d05;
    font:700 11px var(--label);letter-spacing:.06em;text-transform:uppercase}
  #cfg3 .acc3 .al i{font-style:normal;width:17px;height:17px;border-radius:50%;background:rgba(42,29,5,.18);display:inline-flex;align-items:center;justify-content:center;font-size:12px;text-transform:none}
  #cfg3 .acc3 .em{font-size:14px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  #cfg3 .acc3 .sy{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;font-size:13px;color:var(--muted);margin-top:2px}
  #cfg3 .acc3 .sy:before{content:'';width:8px;height:8px;border-radius:50%;background:#6aa84f;flex:none}
  #cfg3 .acc3 .sy.dirty:before{background:#d9a33a} #cfg3 .acc3 .sy.off:before{background:#999}
  #cfg3 .acc3 .sy time{opacity:.8;font-variant-numeric:tabular-nums}
  #cfg3 .acc3 .nmf{flex-wrap:nowrap;max-width:440px}
  #cfg3 .acc3 .nmf input{flex:1;min-width:0;height:34px;box-sizing:border-box;padding:0 12px;font:16px var(--body);border:1px solid var(--line);border-radius:8px;background:var(--sheet);color:var(--ink)}
  #cfg3 .acc3 .nmf button{height:34px;flex:none}
  #cfg3 .acc3 .danger{margin-top:22px;padding:12px 14px 14px;border:1px solid color-mix(in srgb,var(--ecarlate) 35%,transparent);border-radius:12px}
  #cfg3 .acc3 .danger .sec3{margin:0 0 8px;color:var(--ecarlate);border-color:color-mix(in srgb,var(--ecarlate) 30%,transparent)}
  #cfg3 .acc3 .danger p{margin-bottom:10px}
  #cfg3 .acc3 .tst3{display:flex;flex-direction:column}
  #cfg3 .acc3 .tst3>.sec3{margin:20px 0 10px}
  #cfg3 .acc3 .tst3>div:not(.sec3):not(.row){row-gap:6px!important;margin-bottom:6px!important}
  :root #cfg3 .acc3 button.sec.sm{padding:3px 10px;font-size:11px}
  @media (max-width:520px){#cfg3 .acc3 .ini{display:none}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const tr = x => (typeof i18nTr === 'function' ? i18nTr(x) : x);   // for confirm() and alert(), which the page's translator does not see
  const h = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
  const root = h('div'); root.id = 'acct'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'acctH');
  root.innerHTML = '<div class="bk"></div><div class="stage"><div class="lejay"><div class="say"><b>Capità Le Jay</b><span class="sayT"></span></div>' +
    '<img src="img/av/lp/lejay.webp" alt=""></div><div class="card"><div class="band"></div><div class="in"></div></div></div>';
  document.body.appendChild(root);
  const box = root.querySelector('.in'), say = root.querySelector('.sayT');
  let mode = 'in', canClose = false;

  function head(title, sub) {
    const c = h('div', 'crest'), im = h('img'); im.src = 'img/title.webp'; im.alt = '';
    const t = h('div'); t.append(h('div', 'eb', "9e Régiment d'Infanterie Légère"), h('h2', '', title)); t.lastChild.id = 'acctH';
    c.append(im, t); box.append(c); if (sub) box.append(h('p', 'sub', sub));
  }
  function field(label, type, name, opts = {}) {
    const l = h('label', 'f'); l.append(h('span', '', label));
    const w = h('div', 'fi'), i = h('input'); i.type = type; i.name = name; i.autocomplete = opts.ac || 'on'; if (opts.max) i.maxLength = opts.max; if (opts.ph) i.placeholder = opts.ph; i.required = true;
    w.append(i);
    if (type === 'password') { const b = h('button', '', 'Mostrar'); b.type = 'button'; b.onclick = () => { const s = i.type === 'password'; i.type = s ? 'text' : 'password'; b.textContent = s ? 'Amagar' : 'Mostrar'; i.focus(); }; w.append(b); }
    if (opts.dice) { const b = h('button', '', '🎲'); b.type = 'button'; b.title = 'Un nom de guerre a l\'atzar'; b.setAttribute('aria-label', b.title); b.onclick = () => { i.value = NOMS[Math.floor(Math.random() * NOMS.length)]; i.focus(); }; w.append(b); }
    l.append(w); if (opts.hint) l.append(h('div', 'hint', opts.hint)); return [l, i];
  }
  const msgEl = () => box.querySelector('.msg');
  const setMsg = (t, ok) => { const m = msgEl(); if (m) { m.textContent = t || ''; m.classList.toggle('ok', !!ok); } };
  function busy(btn, on) { btn.disabled = on; btn.classList.toggle('busy', on); }
  function errText(e) {
    const m = String((e && e.message) || '');
    if (/already registered|already been registered|exists/i.test(m)) return 'Aquest correu ja té compte. Si ja jugaves amb el compte de la web del 9e, entra amb el mateix correu i contrasenya.';
    if (/invalid login|invalid credentials/i.test(m)) return 'El correu o la contrasenya no són correctes.';
    if (/not confirmed/i.test(m)) return 'Encara has de confirmar el correu: mira la safata d\'entrada.';
    if (/password.*(at least|short|weak)|weak/i.test(m)) return 'La contrasenya ha de tenir almenys 8 caràcters.';
    if (/email address .* is invalid|invalid email/i.test(m)) return 'Aquest correu no és vàlid.';
    if (/not authorized/i.test(m)) return 'Ara mateix no es poden crear comptes nous. Torna-ho a provar més tard.';
    if (/rate|too many/i.test(m)) return 'Massa intents seguits. Espera un moment i torna-ho a provar.';
    if (/fetch|network|failed|supabase|undefined|null/i.test(m)) return 'No hi ha connexió amb el servidor. Comprova Internet i torna-ho a provar.';
    return 'No ha estat possible: ' + m;
  }

  function render() {
    box.textContent = '';
    if (mode === 'in' || mode === 'up') return renderForm();
    if (mode === 'forgot') return renderForgot();
    if (mode === 'recover') return renderRecover();
  }
  function renderForm() {
    const up = mode === 'up';
    say.textContent = up ? 'Un recluta nou? Signa el registre de la companyia i tria un nom de guerre.' : 'Passem llista, chasseur. El teu correu i la contrasenya.';
    head(up ? 'Allistar-se' : 'Passar llista', up ? (A.save.hasProgress() ? 'Per jugar cal un compte. El progrés que ja tens en aquest navegador hi quedarà desat.' : 'Per jugar cal un compte. S\'hi desa el teu progrés i entres al rànquing.') : 'Entra al teu compte per continuar on ho vas deixar.');
    const tabs = h('div', 'tabs'); tabs.setAttribute('role', 'tablist');
    for (const [k, t] of [['in', 'Entrar'], ['up', 'Crear un compte']]) { const b = h('button', k === mode ? 'on' : '', t); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', k === mode); b.onclick = () => { mode = k; render(); focusFirst(); }; tabs.append(b); }
    box.append(tabs);
    const f = h('form'); f.noValidate = true;
    const [le, em] = field('Correu electrònic', 'email', 'email', { ac: 'email', ph: 'nom@exemple.cat' });
    const [lp, pw] = field('Contrasenya', 'password', 'password', { ac: up ? 'new-password' : 'current-password', hint: up ? 'Almenys 8 caràcters.' : '' });
    f.append(le, lp);
    let nm = null; if (up) { const [ln, n] = field('Nom de guerre', 'text', 'nom', { ac: 'nickname', max: 32, dice: true, hint: 'És el nom que veuran els altres al rànquing. Els soldats de l\'època en tenien un: La Tulipe, Sans-Souci…' }); nm = n; f.append(ln); }
    const go = h('button', 'go', up ? 'Signar el registre' : 'Entrar'); go.type = 'submit'; f.append(go, h('p', 'msg'));
    f.lastChild.setAttribute('aria-live', 'polite');
    f.onsubmit = async e => {
      e.preventDefault(); setMsg('');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em.value.trim())) { setMsg('Escriu un correu electrònic vàlid.'); em.focus(); return; }
      if (pw.value.length < (up ? 8 : 1)) { setMsg(up ? 'La contrasenya ha de tenir almenys 8 caràcters.' : 'Escriu la contrasenya.'); pw.focus(); return; }
      if (up && !nm.value.trim()) { setMsg('Tria un nom de guerre (el dau te\'n proposa un).'); nm.focus(); return; }
      busy(go, true);
      let r; try { r = up ? await A.signUp(em.value, pw.value, nm.value) : await A.signIn(em.value, pw.value); } catch (err) { r = { error: err }; }
      busy(go, false);
      if (r.error) { setMsg(errText(r.error)); return; }
      if (r.confirm) { setMsg('Fet! T\'hem enviat un correu per confirmar l\'adreça. Obre l\'enllaç i després entra aquí.', true); return; }
      if (r.conflict) return renderConflict(r.conflict);
      if (r.reload) return;
      renderDone(r.claimed);
    };
    box.append(f);
    const links = h('div', 'links');
    if (!up) { const fg = h('button', 'lk', 'He oblidat la contrasenya'); fg.type = 'button'; fg.onclick = () => { mode = 'forgot'; render(); focusFirst(); }; links.append(fg); }
    box.append(links);
    if (!up) { const v = h('div', 'vet'); v.append(h('i', '', '★'), h('span', '', 'Jugaves abans amb el compte de la web del 9e? Entra amb el mateix correu i contrasenya. El teu compte ja és al joc.')); box.append(v); }
    if (canClose) { const g = h('button', 'lk back', 'Tornar'); g.type = 'button'; g.onclick = close; box.append(g); }
  }
  function renderForgot() {
    say.textContent = 'Contrasenya perduda? Dona\'m el correu i ho arreglem.';
    head('Contrasenya oblidada', 'Escriu el correu del teu compte i t\'enviarem un enllaç per triar una contrasenya nova.');
    const f = h('form'); f.noValidate = true; const [le, em] = field('Correu electrònic', 'email', 'email', { ac: 'email' });
    const go = h('button', 'go', 'Enviar l\'enllaç'); go.type = 'submit'; f.append(le, go, h('p', 'msg')); f.lastChild.setAttribute('aria-live', 'polite');
    f.onsubmit = async e => {
      e.preventDefault(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em.value.trim())) { setMsg('Escriu un correu electrònic vàlid.'); return; }
      busy(go, true); let r; try { r = await A.resetPassword(em.value); } catch (err) { r = { error: err }; } busy(go, false);
      setMsg(r.error ? errText(r.error) : 'Si el correu té compte, rebràs l\'enllaç en uns minuts. Mira també el correu brossa.', !r.error);
    };
    box.append(f); const b = h('button', 'lk', '‹ Tornar a l\'entrada'); b.type = 'button'; b.onclick = () => { mode = 'in'; render(); focusFirst(); };
    const l = h('div', 'links'); l.append(b); box.append(l);
  }
  function renderRecover() {
    say.textContent = 'Tria una contrasenya nova i torna a files.';
    head('Contrasenya nova', 'La contrasenya nova substituirà l\'antiga.');
    const f = h('form'); f.noValidate = true; const [lp, pw] = field('Contrasenya nova', 'password', 'password', { ac: 'new-password', hint: 'Almenys 8 caràcters.' });
    const go = h('button', 'go', 'Desar la contrasenya'); go.type = 'submit'; f.append(lp, go, h('p', 'msg'));
    f.onsubmit = async e => {
      e.preventDefault(); if (pw.value.length < 8) { setMsg('La contrasenya ha de tenir almenys 8 caràcters.'); return; }
      busy(go, true); const r = await A.updatePassword(pw.value); busy(go, false);
      if (r.error) { setMsg(errText(r.error)); return; }
      A.recovery = false; history.replaceState(null, '', location.pathname + location.search); renderDone(false);
    };
    box.append(f);
  }
  function renderConflict(c) {
    box.textContent = ''; say.textContent = 'Tinc dues fulles de servei amb el teu nom. Amb quina ens quedem?';
    head('Dues partides', 'Aquest navegador té una partida sense compte, i el teu compte en té una altra. Quina vols conservar? L\'altra es perdrà.');
    const desc = s => s.levels + ' nivells · ' + s.missions + ' missions · dia ' + s.day;
    const two = h('div', 'two');
    const a = h('button'); a.type = 'button'; a.append(h('b', '', 'La del compte'), h('span', '', desc(c.cloud))); a.onclick = () => A.resolve('cloud');
    const b = h('button'); b.type = 'button'; b.append(h('b', '', 'La d\'aquest navegador'), h('span', '', desc(c.local))); b.onclick = () => A.resolve('local');
    two.append(a, b); box.append(two);
  }
  function renderDone(claimed) {
    box.textContent = ''; const p = A.profile || {}, nom = p.nom_guerre || 'chasseur';
    say.textContent = p.alpha ? 'Bentornat, veterà. Tu ja hi eres al principi.' : 'Molt bé. A files, chasseur.';
    const d = h('div', 'done'); const s = h('div', 'seal'); s.innerHTML = '9<sup>e</sup>';
    const tx = h('p'); if (claimed) tx.append(h('span', '', 'El teu compte de la web s\'ha passat al joc.'), document.createTextNode(' '));
    tx.append(h('span', '', 'Has entrat com a'), document.createTextNode(' '), h('b', '', nom), document.createTextNode('. '), h('span', '', 'El teu progrés es desa al teu compte.'));
    d.append(s, h('h3', '', 'Present!'), tx);
    if (p.alpha) { const m = h('div', 'medal', '★ Veterà de l\'alfa'); m.title = 'Vas jugar a la primera versió del joc'; d.append(m); }
    box.append(d); setTimeout(close, p.alpha ? 2600 : 1600);
  }
  const allowed = () => !!A.user || A.guest;                     // may play: signed in (or a local copy's probe)
  const focusFirst = () => setTimeout(() => { const i = box.querySelector('input'); if (i) i.focus(); }, 30);
  function open(m) { mode = m || (A.recovery ? 'recover' : A.known ? 'in' : 'up'); canClose = allowed(); if (mode.startsWith('manual-')) mode = mode.slice(7); render(); root.classList.add('open'); focusFirst(); }
  function close() { root.classList.remove('open'); renderLine(); }
  root.addEventListener('keydown', e => { if (e.key === 'Escape' && canClose) close(); e.stopPropagation(); });
  root.addEventListener('keyup', e => e.stopPropagation());
  // Without an account: no key reaches the game behind the screen, and the title card's buttons open the screen, also in
  // the moment before it shows by itself (the account library still loading).
  window.addEventListener('keydown', e => {
    if (!root.classList.contains('open') || canClose || root.contains(e.target) || e.metaKey || e.ctrlKey || e.altKey || /^F\d+$/.test(e.key)) return;
    e.preventDefault(); e.stopImmediatePropagation(); focusFirst();
  }, true);
  document.addEventListener('click', e => {
    if (allowed() || !e.target.closest || !e.target.closest('#screenTitle button, #screenTitle a')) return;
    const b = e.target.closest('button, a'); e.preventDefault(); e.stopImmediatePropagation();
    A.ready.then(() => { if (!allowed()) { if (!root.classList.contains('open')) open(); } else b.click(); });
  }, true);

  // ---- the account line on the title card ----
  function renderLine() {
    const card = document.getElementById('titleCard') || document.getElementById('screenTitle'); if (!card) return;
    let l = document.getElementById('acctLine');
    if (!l) { l = h('div'); l.id = 'acctLine'; const v = document.getElementById('verTitle'); card.insertBefore(l, v && v.parentNode === card ? v : null); }
    l.textContent = '';
    if (A.user) {
      const p = A.profile || {}; l.append(h('span', '', 'Chasseur'), document.createTextNode(' '), h('b', '', p.nom_guerre || '—'));
      if (p.alpha) { const a = h('span', 'al', 'α'); a.title = 'Veterà de l\'alfa'; l.append(a); }
      l.append(document.createTextNode(' · ')); const b = h('button', '', 'Compte'); b.type = 'button'; b.onclick = () => window.CFG3 ? CFG3.open('compte') : open('manual-in'); l.append(b);
    } else {
      l.append(h('span', '', 'Sense compte'), document.createTextNode(' · ')); const b = h('button', '', 'Entrar'); b.type = 'button'; b.onclick = () => open('manual-in'); l.append(b);
    }
  }

  // ---- Configuració → Compte ----
  // (owner, 17 December 2026: «aquest menú s'ha d'arreglar una mica, es veu fatal»): the player's card at the top (the nom
  // de guerre, the alpha medal, the e-mail and the state of the save), then the sections, each with its buttons in one row
  // of the glass's keys; the deletion of the account in red, apart at the bottom.
  function renderTab() {
    const pop = document.querySelector('#cfg3 .pop'); if (!pop) return;
    let t = pop.querySelector(':scope > [data-tab="compte"]');
    if (!t) { t = h('div', 'priv3 acc3'); t.dataset.tab = 'compte'; pop.insertBefore(t, pop.firstChild); }
    t.textContent = '';
    const sec = x => t.append(h('div', 'sec3', x)), p = x => { const e = h('p', '', x); t.append(e); return e; };
    const btn = (x, f, cls) => { const b = h('button', 'sec' + (cls ? ' ' + cls : ''), x); b.type = 'button'; b.onclick = f; return b; };
    const row = (...b) => { const d = h('div', 'row'); d.append(...b); t.append(d); return d; };
    sec('El teu compte');
    if (A.user) {
      const pr = A.profile || {};
      const who = h('div', 'who');
      const ini = h('div', 'ini', ((pr.nom_guerre || '?').trim()[0] || '?').toUpperCase());
      const tx = h('div', 'tx');
      const l1 = h('div', 'l1'); l1.append(h('span', 'lb', 'Has entrat com a'));
      const nm = h('div', 'nm'); nm.append(h('b', '', pr.nom_guerre || '—'));
      if (pr.alpha) { const a = h('span', 'al'); a.append(h('i', '', 'α'), h('span', '', 'Veterà de l\'alfa')); nm.append(a); }
      const em = h('div', 'em', A.user.email || '');
      const sy = h('div', 'sy ' + (A.dirty ? 'dirty' : A.synced ? 'ok' : 'off'));
      sy.append(h('span', '', A.dirty ? 'Hi ha canvis per desar al compte.' : A.synced ? 'El progrés està desat al compte.' : 'Sense connexió: el progrés es desarà al compte quan torni la connexió.'));
      if (!A.dirty && A.synced && A.lastSync) sy.append(h('time', '', new Date(A.lastSync).toLocaleString()));
      tx.append(l1, nm, em, sy); who.append(ini, tx); t.append(who);
      row(btn('Desar ara', async () => { await A.push(); renderTab(); }), btn('Tancar la sessió', () => A.signOut()));
      sec('Nom de guerre');
      const ni = h('input'); ni.value = pr.nom_guerre || ''; ni.maxLength = 32; ni.setAttribute('aria-label', 'Nom de guerre');
      const nb = btn('Canviar el nom', async () => { const r = await A.setNom(ni.value); nb.textContent = r.error ? 'Error' : 'Desat ✓'; });
      ni.oninput = () => { nb.disabled = !ni.value.trim() || ni.value.trim() === (pr.nom_guerre || ''); };
      ni.onkeydown = e => { if (e.key === 'Enter' && !nb.disabled) nb.click(); };
      ni.oninput();
      const r = row(ni, nb); r.classList.add('nmf');
    } else {
      p('No has entrat a cap compte: el progrés només es desa en aquest navegador.');
      row(btn('Entrar', () => { CFG3.close(); open('manual-in'); }, 'pri'), btn('Crear un compte', () => { CFG3.close(); open('manual-up'); }));
    }
    sec('La partida');
    p('Pots desar una còpia de la partida en un fitxer i recuperar-la després, en aquest o en un altre navegador.');
    const file = h('input'); file.type = 'file'; file.accept = '.json,application/json'; file.style.display = 'none';
    const imsg = h('p', 'err');
    file.onchange = async () => {
      const f = file.files[0]; if (!f) return; const r = await A.save.readFile(f); file.value = '';
      if (!r.ok) { imsg.textContent = r.why === 'newer' ? 'Aquest fitxer és d\'una versió més nova del joc.' : 'Aquest fitxer no és una partida del 9e Simulator.'; return; }
      const s = r.summary;
      if (confirm(tr('Carregar aquesta partida (# nivells, # missions, dia #)? La partida actual es substituirà.').replace('#', s.levels).replace('#', s.missions).replace('#', s.day))) A.save.importKeys(r.keys);
    };
    row(btn('Exportar la partida', () => A.save.exportFile()), btn('Importar una partida', () => file.click()), file); t.append(imsg);
    if (window.TESTER) TESTER.tab(t);                                          // the testers' tools (tester.js)
    if (A.user) {
      const z = h('div', 'danger');
      z.append(h('div', 'sec3', 'Esborrar el compte'), h('p', '', 'Esborra el compte, la partida desada i les puntuacions del rànquing. No es pot desfer.'));
      const d = h('div', 'row'); d.append(btn('Esborrar el compte', async () => { if (confirm(tr('Segur que vols esborrar el compte? Es perdrà tot el progrés desat i no es pot desfer.'))) { const r = await A.deleteAccount(); if (r.error) alert(r.error.message); } }, 'dng'));
      z.append(d); t.append(z);
    }
  }

  // ---- when to open ----
  A.onChange(() => { renderLine(); renderTab(); if (A.recovery && !root.classList.contains('open')) open('recover'); });
  A.ready.then(() => {
    renderLine(); renderTab();
    if (A.recovery) { open('recover'); return; }
    if (allowed()) return;
    const wait = () => { const boot = document.getElementById('boot'), title = document.getElementById('screenTitle');
      if ((!boot || boot.classList.contains('out')) && title && title.classList.contains('show')) setTimeout(() => { if (!allowed() && !root.classList.contains('open')) open(); }, 700); else setTimeout(wait, 300); };
    wait();
  });
  window.LOGIN = { open, close, renderTab };
})();
