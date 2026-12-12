/* studio.js — Visual page editor (Canva-style) for Mohamed Waleed portfolio.
   Activated by adding ?edit to the page URL. Click anything to select it, double-click text to type,
   drag ⠿ to move, right panel = every style, left panel = add blocks + layers, Ctrl+Z / Ctrl+Y = undo / redo.
   "Save HTML" downloads a clean index.html (no editor inside). */
(() => {
  if (!/[?&]edit\b|#edit/.test(location.search + location.hash)) return; /* never run for normal visitors */
  /* ---- editor password gate: only people who know the password can open the editor ---- */
  { const H = (window.PORTFOLIO_DATA && window.PORTFOLIO_DATA.settings && window.PORTFOLIO_DATA.settings.editorHash) || ''; let ok = false; try { ok = sessionStorage.getItem('studio-ok') === H; } catch (e) { }
    if (H && !ok) {
      const sha = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('mw-studio:' + t)))].map(b => b.toString(16).padStart(2, '0')).join('');
      const go = () => { const o = document.createElement('div'); o.setAttribute('data-studio', ''); o.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#08090c;display:grid;place-items:center;font:15px Manrope,sans-serif;color:#f5f5f2';
        o.innerHTML = '<form style="width:min(340px,90vw);display:grid;gap:12px;text-align:center"><div style="font-size:20px;font-weight:700">🔒 Editor</div><input type="password" autocomplete="current-password" placeholder="Password" style="padding:12px;border-radius:10px;border:1px solid #2a2e38;background:#111318;color:#f5f5f2;font-size:16px"><button style="padding:12px;border-radius:10px;border:0;background:#c8ff54;color:#10130b;font-weight:700;font-size:15px;cursor:pointer">Open editor</button><small style="color:#f66;min-height:16px"></small><a href="' + location.pathname + '" style="color:#a4a8b2;font-size:13px">← Back to the website</a></form>';
        document.body.appendChild(o); const f = o.querySelector('form'), i = o.querySelector('input'), m = o.querySelector('small'); i.focus();
        f.onsubmit = async e => { e.preventDefault(); if (await sha(i.value) === H) { try { sessionStorage.setItem('studio-ok', H); } catch (x) { } location.reload(); } else { m.textContent = 'Wrong password'; i.value = ''; } }; };
      document.body ? go() : document.addEventListener('DOMContentLoaded', go); window.__studioLoaded = true; return;
    } }
  if (window.__studioLoaded) return; window.__studioLoaded = true;
  const go = () => { try { init(); } catch (e) { console.error(e); alert('Studio failed to start: ' + e.message); } };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', go) : go();

  function init() {
    const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const html = document.documentElement, body = document.body;
    const inUI = t => !t || !t.closest || !!t.closest('[data-studio],#projModal,#lightbox');
    html.classList.add('studio-on');

    /* ---------------- state ---------------- */
    let selStyle = '', device = 'd', sel = null, editingEl = null, dirty = false, insideMode = false, styleClip = null, elClip = null, drag = null, mx = -1, my = -1;
    const L = { left: 0, right: 300 };
    const hist = [], redoStack = []; const tokMap = new Map(), tokRev = new Map();
    const bases = {};
    const UNITLESS = new Set(['opacity', 'z-index', 'font-weight', 'line-height', 'flex', 'order', 'flex-grow', 'flex-shrink']);
    const FONTS = ['Manrope', 'DM Mono', 'Cairo', 'Tajawal', 'Poppins', 'Inter', 'Space Grotesk', 'Syne', 'Playfair Display', 'Bebas Neue', 'Lora'];
    const ANIMS = ['reveal-up', 'reveal-down', 'reveal-left', 'reveal-right', 'reveal-zoom', 'reveal-fade', 'reveal-flip', 'float', 'pulse', 'glow', 'spin', 'shimmer', 'wiggle', 'bounce', 'gradient'];
    const FXS = ['lift', 'scale', 'glow', 'tilt', 'border'];

    /* ---------------- css ---------------- */
    const css = document.createElement('style'); css.id = 'studio-css'; css.setAttribute('data-studio', '');
    css.textContent = `
html.studio-on{padding-top:48px;padding-left:var(--sl,0px);padding-right:var(--sr,300px)}
html.studio-on nav{top:48px}
html.studio-on .tabs2-p{display:block!important;border-top:1px dashed #555;margin-top:8px}
html.studio-on iframe,html.studio-on video{pointer-events:none}
html.studio-on [contenteditable=true]{outline:2px solid #c8ff54!important;outline-offset:3px;cursor:text}
html.studio-on .hide-m,html.studio-on .hide-d{outline:2px dashed rgba(255,101,101,.75);outline-offset:-2px}
html.studio-on .mq-track{animation-play-state:paused}
#studio-root,#studio-root *{box-sizing:border-box;font-family:Manrope,system-ui,sans-serif}
#studio-root{font-size:12.5px;color:#e8e8ea}
#sBar{position:fixed;z-index:2147483000;top:0;left:0;right:0;height:48px;background:#0f1116;border-bottom:1px solid #2a2e38;display:flex;align-items:center;gap:6px;padding:0 10px;overflow-x:auto;white-space:nowrap}
#sBar .logo{font-weight:800;letter-spacing:-.04em;font-size:15px;margin-right:6px}#sBar .logo i{color:#c8ff54;font-style:normal}
#sBar .sp{flex:1}#sBar .vr{width:1px;height:22px;background:#2a2e38;margin:0 4px}
#studio-root button{border:1px solid #2f3440;background:#171a21;color:#e8e8ea;border-radius:7px;padding:6px 10px;cursor:pointer;font-weight:600;font-size:12px}
#studio-root button:hover{border-color:#c8ff54}#studio-root button:disabled{opacity:.35;cursor:default}
#studio-root button.primary{background:#c8ff54;color:#10130b;border-color:#c8ff54;font-weight:800}
#studio-root button.danger{background:#ff6565;border-color:#ff6565;color:#1a0808}
#studio-root button.on{border-color:#c8ff54;color:#c8ff54}
#sStatus{color:#8b90a0;font-size:11.5px;max-width:260px;overflow:hidden;text-overflow:ellipsis}
.sp-panel{position:fixed;z-index:2147482900;top:48px;bottom:0;background:#0f1116;overflow:auto;color:#ddd}
#sLeft{left:0;width:270px;border-right:1px solid #2a2e38;display:none}#sRight{right:0;width:300px;border-left:1px solid #2a2e38}
.tabs{display:flex;position:sticky;top:0;background:#0f1116;z-index:2;border-bottom:1px solid #2a2e38}.tabs button{flex:1;border:0;border-radius:0;background:transparent;padding:11px}.tabs button.on{border-bottom:2px solid #c8ff54}
.pg{padding:10px}.pg h5{margin:14px 0 6px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#8b90a0}
.pal{display:grid;grid-template-columns:1fr 1fr;gap:6px}.pal button{text-align:left;padding:9px 8px;line-height:1.2}
.ck{display:flex;gap:6px;align-items:center;margin:8px 0;color:#ddd}
.ly{display:flex;align-items:center;gap:4px;padding:4px 6px;border-radius:5px;cursor:pointer;white-space:nowrap}.ly:hover{background:#171a21}.ly.on{background:#2a3a14;color:#c8ff54}
.ly .cr{width:14px;text-align:center;color:#8b90a0;font-style:normal}.ly span{flex:1;overflow:hidden;text-overflow:ellipsis}.ly em{display:none;font-style:normal}.ly:hover em{display:flex;gap:3px}.ly em b{cursor:pointer;padding:0 4px;border:1px solid #2f3440;border-radius:4px;font-weight:600}.ly em b:hover{border-color:#c8ff54}
#sInsp .em{padding:20px;color:#9aa0b0;line-height:1.7}#sInsp .em b{color:#fff;font-size:14px}
#sInsp .hd{padding:12px 12px 4px;font-weight:800;font-size:14px;color:#c8ff54;word-break:break-all}
#sInsp .crumbs{padding:0 12px 8px;display:flex;flex-wrap:wrap;gap:4px}#sInsp .crumbs button{padding:2px 6px;font-size:11px}
#sInsp .act{padding:0 12px 10px;display:grid;grid-template-columns:repeat(4,1fr);gap:5px}#sInsp .act button{padding:6px 2px;font-size:11px}
.is{border-top:1px solid #2a2e38}.is summary{padding:10px 12px;cursor:pointer;font-weight:800;list-style:none;letter-spacing:.02em}.is summary::before{content:'▸ ';color:#8b90a0}.is[open] summary::before{content:'▾ '}
.is .b{padding:0 12px 12px}
.r{display:grid;grid-template-columns:82px 1fr;gap:6px;align-items:center;margin:6px 0}.r>span{color:#9aa0b0;font-size:11.5px}.r .c{display:flex;gap:5px;min-width:0}
#sInsp input:not([type=checkbox]):not([type=color]):not([type=range]),#sInsp select,#sInsp textarea,.sm input:not([type=checkbox]):not([type=color]),.sm select,.sm textarea{width:100%;min-width:0;background:#0b0d11;border:1px solid #2f3440;color:#eee;border-radius:6px;padding:6px 7px;font-size:12px}
#sInsp textarea,.sm textarea{font-family:'DM Mono',monospace;font-size:11.5px;min-height:90px}
#sInsp input[type=color],.sm input[type=color]{width:34px;height:28px;padding:0;border:1px solid #2f3440;background:none;flex:none;border-radius:6px}
#sInsp input[type=range]{width:100%}
.seg{display:flex;gap:4px;flex-wrap:wrap}.seg button{padding:4px 7px;font-size:11px}
#sHover{position:fixed;z-index:2147482000;pointer-events:none;border:1px dashed #7e9cff;display:none}
#sSel{position:fixed;z-index:2147482100;pointer-events:none;border:2px solid #c8ff54;display:none}
#sTb{position:fixed;z-index:2147482800;display:none;background:#0f1116;border:1px solid #c8ff54;border-radius:8px;padding:3px;gap:3px;align-items:center;box-shadow:0 8px 24px rgba(0,0,0,.5)}
#sTb button{padding:4px 8px;font-size:12px}#sTb .lb{color:#c8ff54;font-weight:700;padding:0 6px;font-size:11px;max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#sRz{position:fixed;z-index:2147482800;width:14px;height:14px;background:#c8ff54;border:2px solid #0f1116;border-radius:4px;cursor:nwse-resize;display:none}
#sInd{position:fixed;z-index:2147482700;pointer-events:none;display:none;background:#c8ff54;box-shadow:0 0 0 1px #10130b}
#sInd.box{background:rgba(200,255,84,.12);outline:2px solid #c8ff54;box-shadow:none}
.sm{position:fixed;inset:0;z-index:2147483100;background:rgba(0,0,0,.6);display:grid;place-items:center;padding:14px}
.sm .smb{background:#14161c;border:1px solid #c8ff54;border-radius:12px;padding:16px;width:min(560px,96vw);max-height:92vh;overflow:auto}
.sm h3{margin:0 0 10px}.sm label{display:block;margin:9px 0;font-weight:700;color:#cfd2dc}.sm label>*:not(span){margin-top:4px}
.sm .sma{display:flex;gap:8px;justify-content:flex-end;margin-top:14px}.sm .row{display:grid;grid-template-columns:1fr 1fr;gap:10px}
#sToast{position:fixed;z-index:2147483200;left:50%;bottom:22px;transform:translateX(-50%);background:#c8ff54;color:#10130b;padding:10px 16px;border-radius:9px;font-weight:800;display:none;max-width:90vw}
.sdev{display:flex;gap:6px;margin-bottom:8px}
.sh{position:fixed;z-index:2147482800;width:46px;height:16px;border-radius:99px;background:#c8ff54;color:#10130b;font:800 11px/16px sans-serif;text-align:center;cursor:ns-resize;display:none;border:2px solid #0f1116;user-select:none;-webkit-user-select:none}.sh:hover{background:#fff}.sh.mv{width:24px;height:24px;line-height:20px;font-size:14px;cursor:move;border-radius:8px;background:#7e9cff;color:#fff}
@media(max-width:820px){html.studio-on{padding-left:0!important;padding-right:0!important;padding-bottom:48vh}.sp-panel{top:auto!important;bottom:0;left:0!important;right:0!important;width:auto!important;height:46vh;border:0!important;border-top:2px solid #c8ff54!important}#sLeft{z-index:2147482950}#sBar .logo{display:none}}.sprev{background:#fff;border:0;border-radius:8px;height:calc(90vh - 90px);margin:auto;display:block;max-width:100%}
`;
    document.head.appendChild(css);
    const dyn = document.createElement('style'); dyn.id = 'studio-dyn'; dyn.setAttribute('data-studio', ''); document.head.appendChild(dyn);
    const setLayout = () => { dyn.textContent = `html.studio-on{--sl:${L.left}px;--sr:${L.right}px;--stop:48px}`; };
    let custom = $('#studio-custom'); if (!custom) { custom = document.createElement('style'); custom.id = 'studio-custom'; document.head.appendChild(custom); }
    let respEl = $('#studio-resp'); if (!respEl) { respEl = document.createElement('style'); respEl.id = 'studio-resp'; document.head.appendChild(respEl); }
    let resp = { t: {}, m: {} }; try { resp = Object.assign(resp, JSON.parse(respEl.getAttribute('data-map') || '{}')); } catch (e) { }
    const simEl = document.createElement('style'); simEl.id = 'studio-sim'; simEl.setAttribute('data-studio', ''); document.head.appendChild(simEl);

    /* ---------------- UI skeleton ---------------- */
    const rootEl = document.createElement('div'); rootEl.id = 'studio-root'; rootEl.setAttribute('data-studio', '');
    rootEl.innerHTML = `
<div id="sBar"><span class="logo">MW<i>.</i> Studio <small style="opacity:.6;font-size:10px">v17</small></span>
<button id="sUndo" title="Undo (Ctrl+Z)">↶ Undo</button><button id="sRedo" title="Redo (Ctrl+Y)">↷ Redo</button><span class="vr"></span>
<button id="sAdd">＋ Add</button><button id="sLay">☰ Layers</button><span class="vr"></span>
<button id="sPrev">👁 Preview</button><button id="sProj">📁 Projects</button><button id="sSoc">🌐 Social</button><button id="sPage">⚙ Page</button><span class="vr"></span><button id="dvD" class="on" title="Desktop">🖥</button><button id="dvT" title="Tablet (768px)">📟</button><button id="dvM" title="Mobile (390px)">📱</button>
<span class="sp"></span><span id="sStatus">Click anything to edit it</span>
<button id="sInsp_t" title="Show / hide inspector">▣</button><button id="sPw" title="Set or change the editor password">🔒 Password</button><button id="sView" title="Open the real website (without edit mode) in a new tab">🌐 View site</button><button id="sPub" class="primary" title="Publish straight to GitHub">🚀 Publish</button><button id="sSave">⬇ Save HTML</button><button id="sExit" class="danger">Exit</button></div>
<div id="sLeft" class="sp-panel"><div class="tabs"><button data-tab="add" class="on">Add</button><button data-tab="layers">Layers</button></div><div id="sAddPane" class="pg"></div><div id="sLayPane" class="pg" style="display:none"></div></div>
<div id="sRight" class="sp-panel"><div id="sInsp"></div></div>
<div id="sHover"></div><div id="sSel"></div>
<div id="sTb"><span class="lb" id="sTbLb"></span><button data-t="drag" title="Drag to move (hold Shift = drop outside)">⠿</button><button data-t="up" title="Move up (Alt+↑)">↑</button><button data-t="down" title="Move down (Alt+↓)">↓</button><button data-t="parent" title="Select parent">⬆</button><button data-t="dup" title="Duplicate (Ctrl+D)">⧉</button><button data-t="del" class="danger" title="Delete (Del)">🗑</button>
<span id="sTbRich" style="display:none"><button data-r="bold"><b>B</b></button><button data-r="italic"><i>I</i></button><button data-r="underline"><u>U</u></button><button data-r="link">🔗</button></span></div>
<div id="sRz" title="Drag to resize"></div><div id="sMv" class="sh mv" title="Drag to move freely">✥</div><div id="sSpT" class="sh" title="Drag down/up: space ABOVE">⇕</div><div id="sSpB" class="sh" title="Drag down/up: space BELOW">⇕</div><div id="sInd"></div><div id="sToast"></div>`;
    body.appendChild(rootEl);
    const q = s => $(s, rootEl);
    const toast = (t, ms = 2600) => { const e = q('#sToast'); e.textContent = t; e.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => e.style.display = 'none', ms); };
    const status = t => { q('#sStatus').textContent = t; };
    setLayout();

    /* ---------------- color helpers ---------------- */
    function parseCol(s) {
      s = String(s || '').trim(); let m = s.match(/rgba?\(([^)]+)\)/);
      if (m) { const p = m[1].split(/[,\s/]+/).filter(Boolean).map(parseFloat); return { r: p[0] || 0, g: p[1] || 0, b: p[2] || 0, a: p.length > 3 ? p[3] : 1 }; }
      m = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
      if (m) { let h = m[1]; if (h.length === 3) h = h.split('').map(c => c + c).join(''); return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: 1 }; }
      return { r: 0, g: 0, b: 0, a: 0 };
    }
    const hex = s => { const c = parseCol(s); return '#' + [c.r, c.g, c.b].map(v => Math.round(v).toString(16).padStart(2, '0')).join(''); };

    /* ---------------- history ---------------- */
    const custTok = m => { if (!tokMap.has(m)) { const k = '@@T' + tokMap.size + '@@'; tokMap.set(m, k); tokRev.set(k, m); } return tokMap.get(m); };
    function snapRaw() {
      const parts = ['nav', 'main', 'footer'].map(s => { const n = $(s); return n ? n.innerHTML : ''; });
      parts.push(html.getAttribute('style') || '', body.getAttribute('style') || '', custom.textContent || '', respEl.getAttribute('data-map') || '{}');
      return JSON.stringify(parts);
    }
    const snap = () => snapRaw().replace(/data:[^"'\\)\s]{300,}/g, custTok);
    function applySnap(str) {
      const raw = str.replace(/@@T\d+@@/g, t => tokRev.get(t) || t); const p = JSON.parse(raw);
      ['nav', 'main', 'footer'].forEach((s, i) => { const n = $(s); if (n) n.innerHTML = p[i]; });
      p[3] ? html.setAttribute('style', p[3]) : html.removeAttribute('style');
      p[4] ? body.setAttribute('style', p[4]) : body.removeAttribute('style');
      custom.textContent = p[5] || '';
      try { resp = JSON.parse(p[6] || '{}'); } catch (e) { resp = {}; } resp.t = resp.t || {}; resp.m = resp.m || {}; buildResp();
    }
    let ct = null, pendingDraft = null; /* a saved session that was NOT restored yet */
    function commit() {
      clearTimeout(ct); captureDevice(); const s = snap(); if (s === hist[hist.length - 1]) return;
      hist.push(s); if (hist.length > 80) hist.shift(); redoStack.length = 0; dirty = true; histUi();
      try { if (!pendingDraft) { const raw = snapRaw(); if (raw.length < 4e6) localStorage.setItem('studio-draft-v6', raw); } } catch (e) { }
      window.__autoPage && window.__autoPage(); clearTimeout(layT); layT = setTimeout(renderLayers, 150);
      const w = $('#work'); status(w && w.dataset.frozen ? 'Unsaved changes · Work section is manual (frozen)' : 'Unsaved changes');
    }
    const commitSoon = () => { clearTimeout(ct); ct = setTimeout(commit, 350); };
    const flush = () => { clearTimeout(ct); commit(); };
    function histUi() { q('#sUndo').disabled = hist.length < 2; q('#sRedo').disabled = !redoStack.length; }
    function undo() { stopEdit(); flush(); if (hist.length < 2) return; redoStack.push(hist.pop()); applySnap(hist[hist.length - 1]); afterRestore(); }
    function redo() { stopEdit(); flush(); if (!redoStack.length) return; const s = redoStack.pop(); hist.push(s); applySnap(s); afterRestore(); }
    function afterRestore() { select(null); dirty = true; histUi(); renderLayers(); }

    /* ---------------- selection ---------------- */
    const pick = t => {
      if (!t || inUI(t)) return null; if (t.closest && t.closest('svg')) t = t.closest('svg');
      if (t === html || t === body || t.closest('head')) return null; if (t.tagName === 'BR') t = t.parentElement; return t;
    };
    const lbl = n => { let s = n.tagName.toLowerCase(); if (n.id) s += '#' + n.id; const c = [...n.classList][0]; if (c) s += '.' + c; return s; };
    function select(el) {
      if (el !== sel) stopEdit(); sel = el || null; selStyle = sel ? (sel.getAttribute('style') || '') : ''; renderInsp(); markLayers();
    }
    document.addEventListener('click', e => {
      if (inUI(e.target) || drag) return;
      if (editingEl && editingEl.contains(e.target)) return;
      e.preventDefault(); e.stopPropagation(); stopEdit(); select(pick(e.target));
    }, true);
    document.addEventListener('dblclick', e => {
      if (inUI(e.target)) return; if (editingEl && editingEl.contains(e.target)) return;
      e.preventDefault(); e.stopPropagation(); const t = pick(e.target); if (!t) return; select(t);
      if (t.tagName === 'IMG') ACT.replaceImg(); else startEdit(t);
    }, true);
    document.addEventListener('dragstart', e => { if (!inUI(e.target)) e.preventDefault(); }, true);
    document.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; }, true);
    document.addEventListener('submit', e => e.preventDefault(), true);

    /* inline text editing */
    function startEdit(el) {
      if (el.closest && el.closest('.case') && window.__projOpenAt) { const i = [...document.querySelectorAll('#work .case')].indexOf(el.closest('.case')); toast('Project text is edited here, so it is saved to the site data.', 4000); window.__projOpenAt(Math.max(0, i)); return; }
      if (!el || /^(IMG|SVG|IFRAME|VIDEO|HR|INPUT)$/i.test(el.tagName)) return; stopEdit();
      editingEl = el; el.setAttribute('contenteditable', 'true'); el.focus();
      el.addEventListener('paste', onPaste); el.addEventListener('keydown', onEditKey);
      q('#sTbRich').style.display = 'inline';
    }
    function stopEdit() {
      if (!editingEl) return; const el = editingEl; editingEl = null;
      el.removeAttribute('contenteditable'); el.removeEventListener('paste', onPaste); el.removeEventListener('keydown', onEditKey);
      q('#sTbRich').style.display = 'none'; commit();
    }
    const onPaste = e => { e.preventDefault(); const t = (e.clipboardData || window.clipboardData).getData('text/plain'); document.execCommand && document.execCommand('insertText', false, t); };
    const onEditKey = e => { if (e.key === 'Escape') { e.preventDefault(); stopEdit(); } };
    editBlur: { document.addEventListener('mousedown', e => { if (editingEl && !editingEl.contains(e.target) && !e.target.closest('#sTb')) stopEdit(); }, true); }

    const eff = k => innerWidth < 820 ? 0 : L[k];
    /* ---------------- overlays loop ---------------- */
    function tick() {
      requestAnimationFrame(tick);
      const S = q('#sSel'), TB = q('#sTb'), RZ = q('#sRz'), HV = q('#sHover'), SB = q('#sSpB'), ST = q('#sSpT'), MV = q('#sMv');
      if (sel && !document.contains(sel)) { sel = null; renderInsp(); }
      // hover
      let h = null; if (!drag && document.elementFromPoint && mx >= 0) { const t = document.elementFromPoint(mx, my); h = pick(t); }
      if (h && h !== sel && !editingEl) { const r = h.getBoundingClientRect(); Object.assign(HV.style, { display: 'block', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); } else HV.style.display = 'none';
      if (!sel) { S.style.display = TB.style.display = RZ.style.display = SB.style.display = ST.style.display = MV.style.display = 'none'; return; }
      const r = sel.getBoundingClientRect();
      Object.assign(S.style, { display: 'block', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
      TB.style.display = 'flex'; q('#sTbLb').textContent = lbl(sel) + ' · ' + Math.round(r.width) + '×' + Math.round(r.height);
      const tw = TB.offsetWidth || 260; let top = Math.max(54, r.top - 36), left = Math.min(Math.max(r.left, eff('left') + 6), innerWidth - eff('right') - tw - 6); if (innerWidth < 820) top = Math.min(top, innerHeight * .54 - 44);
      TB.style.top = top + 'px'; TB.style.left = Math.max(eff('left') + 6, left) + 'px';
      const ok = r.right < innerWidth - eff('right') && r.bottom < (innerWidth < 820 ? innerHeight * .54 : innerHeight) && r.bottom > 60 && !/^(HTML|BODY)$/.test(sel.tagName);
      { const lim = innerWidth < 820 ? innerHeight * .54 : innerHeight, can = !editingEl && !sel.matches('main,nav,html,body,section,footer,.case,.case-copy,.case-media') && !(sel.closest && sel.closest('.case-media')), cx = Math.min(Math.max(r.left + r.width / 2 - 23, eff('left') + 4), innerWidth - eff('right') - 50); SB.style.display = can && r.bottom > 60 && r.bottom < lim ? 'block' : 'none'; ST.style.display = can && r.top > 56 && r.top < lim ? 'block' : 'none'; SB.style.left = ST.style.left = cx + 'px'; SB.style.top = (r.bottom - 8) + 'px'; ST.style.top = (r.top - 8) + 'px'; MV.style.display = can && !pan && r.top > 56 && r.top < lim && r.left > eff('left') + 8 ? 'block' : 'none'; MV.style.left = (r.left - 12) + 'px'; MV.style.top = (r.top - 12) + 'px'; }
      RZ.style.display = ok && !editingEl ? 'block' : 'none'; RZ.style.left = (r.right - 7) + 'px'; RZ.style.top = (r.bottom - 7) + 'px';
    }

    /* toolbar */
    q('#sTb').addEventListener('mousedown', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.t === 'drag') { startDrag(e); return; }
      e.preventDefault();
      if (b.dataset.r) { if (b.dataset.r === 'link') { const u = prompt('Link URL:', 'https://'); if (u) document.execCommand('createLink', false, u); } else document.execCommand(b.dataset.r); return; }
      const t = b.dataset.t; if (t === 'up' || t === 'down' || t === 'parent' || t === 'dup' || t === 'del') ACT[t]();
    });

    /* ---------------- drag to move ---------------- */
    function dropAt(x, y, shift, el) {
      let t = document.elementFromPoint(x, y); if (!t || inUI(t) || t === html || t === body) return null;
      if (shift && t.parentElement) t = t.parentElement;
      if (el.matches('main > section')) { t = t.closest('main > section'); if (!t || t === el) return null; }
      if (t === el || el.contains(t)) return null;
      const r = t.getBoundingClientRect(), par = t.parentElement, void_ = /^(IMG|BR|HR|INPUT|IFRAME|VIDEO|SVG)$/i.test(t.tagName);
      if (!void_ && !t.children.length && !t.textContent.trim() && !el.matches('main > section')) return { t, pos: 'inside', r };
      let horiz = false;
      if (par && !el.matches('main > section')) { const ds = getComputedStyle(par), pr = par.getBoundingClientRect(); horiz = (ds.display.includes('flex') && ds.flexDirection.startsWith('row')) || (ds.display.includes('grid') && r.width < pr.width * .7); }
      const pos = horiz ? (x < r.left + r.width / 2 ? 'before' : 'after') : (y < r.top + r.height / 2 ? 'before' : 'after');
      return { t, pos, r, horiz };
    }
    function startDrag(ev) {
      if (!sel || sel.matches('main,nav')) return; ev.preventDefault(); stopEdit(); const el = sel; drag = { el }; let tgt = null; const I = q('#sInd');
      const mv = e => {
        mx = e.clientX; my = e.clientY; tgt = dropAt(e.clientX, e.clientY, e.shiftKey, el);
        if (!tgt) { I.style.display = 'none'; return; }
        const r = tgt.r; I.style.display = 'block';
        if (tgt.pos === 'inside') { I.className = 'box'; Object.assign(I.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); }
        else { I.className = ''; tgt.horiz ? Object.assign(I.style, { left: (tgt.pos === 'before' ? r.left - 2 : r.right) + 'px', top: r.top + 'px', width: '3px', height: r.height + 'px' }) : Object.assign(I.style, { left: r.left + 'px', top: (tgt.pos === 'before' ? r.top - 2 : r.bottom) + 'px', width: r.width + 'px', height: '3px' }); }
      };
      const up = () => {
        document.removeEventListener('mousemove', mv, true); document.removeEventListener('mouseup', up, true); I.style.display = 'none';
        if (tgt) { tgt.pos === 'before' ? tgt.t.before(el) : tgt.pos === 'after' ? tgt.t.after(el) : tgt.t.append(el); commit(); toast('Moved'); }
        setTimeout(() => { drag = null; }, 0); select(el);
      };
      document.addEventListener('mousemove', mv, true); document.addEventListener('mouseup', up, true);
    }
    /* spacing handles */
    function spaceDrag(which) {
      return ev => {
        if (!sel) return; ev.preventDefault(); stopEdit(); const el = sel, cs = getComputedStyle(el), prop = which === 't' ? 'margin-top' : 'margin-bottom', v0 = Math.round(parseFloat(which === 't' ? cs.marginTop : cs.marginBottom) || 0), y0 = ev.clientY; drag = { el };
        const mv = e => { const st = e.shiftKey ? 1 : 4, v = Math.max(0, Math.round((v0 + e.clientY - y0) / st) * st); el.style.setProperty(prop, v + 'px'); status('Space ' + (which === 't' ? 'above' : 'below') + ': ' + v + 'px'); };
        const up = () => { document.removeEventListener('mousemove', mv, true); document.removeEventListener('mouseup', up, true); setTimeout(() => { drag = null; }, 0); commit(); renderInsp(); };
        document.addEventListener('mousemove', mv, true); document.addEventListener('mouseup', up, true);
      };
    }
    q('#sMv').addEventListener('mousedown', ev => {
      if (!sel) return; ev.preventDefault(); stopEdit(); const el = sel, m = (el.style.translate || '').match(/(-?[\d.]+)px\s+(-?[\d.]+)px/) || [0, 0, 0], x0 = +m[1], y0 = +m[2], cx = ev.clientX, cy = ev.clientY; drag = { el };
      const mv = e => { let dx = e.clientX - cx, dy = e.clientY - cy; if (e.shiftKey) { Math.abs(dx) > Math.abs(dy) ? dy = 0 : dx = 0; } el.style.setProperty('translate', Math.round(x0 + dx) + 'px ' + Math.round(y0 + dy) + 'px'); };
      const up = () => { document.removeEventListener('mousemove', mv, true); document.removeEventListener('mouseup', up, true); setTimeout(() => { drag = null; }, 0); commit(); renderInsp(); };
      document.addEventListener('mousemove', mv, true); document.addEventListener('mouseup', up, true);
    });
    q('#sSpB').addEventListener('mousedown', spaceDrag('b')); q('#sSpT').addEventListener('mousedown', spaceDrag('t'));
    /* resize handle */
    q('#sRz').addEventListener('mousedown', ev => {
      if (!sel) return; ev.preventDefault(); const el = sel, r0 = el.getBoundingClientRect(), x0 = ev.clientX, y0 = ev.clientY; drag = { el };
      const mv = e => { const w = Math.max(20, r0.width + e.clientX - x0); el.style.width = Math.round(w) + 'px'; el.style.height = ((el.tagName === 'IMG') !== e.shiftKey) && r0.height ? Math.round(w * r0.height / r0.width) + 'px' : Math.max(10, Math.round(r0.height + e.clientY - y0)) + 'px'; };
      const up = () => { document.removeEventListener('mousemove', mv, true); document.removeEventListener('mouseup', up, true); setTimeout(() => { drag = null; }, 0); commit(); renderInsp(); };
      document.addEventListener('mousemove', mv, true); document.addEventListener('mouseup', up, true);
    });

    /* ---------------- helpers: files, modal ---------------- */
    function pickFile(accept, multiple) {
      return new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.multiple = !!multiple; i.style.display = 'none'; i.onchange = () => { res([...i.files]); i.remove(); }; i.oncancel = () => res([]); rootEl.appendChild(i); i.click(); });
    }
    function toData(f, max = 1600) {
      return new Promise(res => {
        if (!/^image\/(png|jpe?g|webp)$/.test(f.type)) { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(f); return; }
        const url = URL.createObjectURL(f), im = new Image();
        im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL(f.type === 'image/png' && f.size < 250000 ? 'image/png' : 'image/jpeg', .85)); };
        im.onerror = () => res(null); im.src = url;
      });
    }
    function modal(title, fields, ok, okLabel) {
      const m = document.createElement('div'); m.className = 'sm'; m.setAttribute('data-studio', '');
      m.innerHTML = `<div class="smb"><h3>${esc(title)}</h3>${fields.map((f, i) => `<label>${esc(f.label)}${f.type === 'area' ? `<textarea data-i="${i}" rows="${f.rows || 8}"></textarea>` : f.type === 'select' ? `<select data-i="${i}">${f.opts.map(o => `<option>${esc(o)}</option>`).join('')}</select>` : `<input data-i="${i}">`}</label>`).join('')}<div class="sma"><button data-x>Cancel</button><button class="primary" data-ok>${okLabel || 'OK'}</button></div></div>`;
      rootEl.appendChild(m);
      $$('[data-i]', m).forEach(el => { const f = fields[el.dataset.i]; if (f.value != null) el.value = f.value; });
      m.querySelector('[data-x]').onclick = () => m.remove();
      m.querySelector('[data-ok]').onclick = () => { const v = $$('[data-i]', m).map(e => e.value); m.remove(); ok(v); };
      const f1 = $('[data-i]', m); f1 && f1.focus(); return m;
    }

    /* ---------------- actions ---------------- */
    const protectedEl = n => n.matches('main,html,body');
    const SZ = ['margin-top', 'margin-bottom', 'width', 'height', 'min-height', 'max-height', 'max-width', 'translate', 'aspect-ratio', 'grid-column', 'flex'];
    function resetCase(c) { [c, ...c.querySelectorAll('*')].forEach(e => { if (!e.style) return; SZ.forEach(p => e.style.removeProperty(p)); if (e.matches('img')) { e.style.removeProperty('transform'); e.style.removeProperty('object-position'); } if (!e.getAttribute('style')) e.removeAttribute('style'); }); c.querySelectorAll('.imgf').forEach(f => { const im = f.querySelector('img'); if (im) { f.before(im); f.remove(); } }); c.querySelectorAll('.case-media img').forEach(im => im.removeAttribute('style')); const m = c.querySelector('.case-media'); if (m) { ['display', 'grid-template-columns', 'gap', 'overflow-x', 'scroll-snap-type', 'padding', 'align-content', 'flex-wrap'].forEach(p => m.style.removeProperty(p)); if (!m.getAttribute('style')) m.removeAttribute('style'); m.classList.remove('m-slider', 'm-stack'); m.classList.add('m-grid', 'fit-contain'); m.classList.remove('fit-cover'); } }
    function mediaLay(k) {
      const c = sel && sel.closest('.case'), m = c && c.querySelector('.case-media'); if (!m) return; const ims = [...m.querySelectorAll('img')];
      ims.forEach(im => { SZ.forEach(p => im.style.removeProperty(p)); im.style.removeProperty('transform'); im.style.setProperty('width', '100%'); im.style.setProperty('height', 'auto'); im.style.setProperty('min-height', '0'); im.style.setProperty('object-fit', 'contain'); im.style.setProperty('border-radius', '8px'); });
      ['display', 'grid-template-columns', 'gap', 'overflow-x', 'scroll-snap-type', 'align-content'].forEach(p => m.style.removeProperty(p));
      m.style.setProperty('padding', '10px'); m.style.setProperty('gap', '10px'); m.style.setProperty('align-content', 'center'); m.style.setProperty('display', 'grid');
      if (k === 'g2' || k === 'g3' || k === 'big') ims.forEach(im => { im.style.setProperty('aspect-ratio', '1/1'); im.style.setProperty('height', 'auto'); });
      if (k === 'g2') m.style.setProperty('grid-template-columns', 'repeat(2,1fr)');
      else if (k === 'g3') m.style.setProperty('grid-template-columns', 'repeat(3,1fr)');
      else if (k === 's') m.style.setProperty('grid-template-columns', '1fr');
      else if (k === 'big') { m.style.setProperty('grid-template-columns', 'repeat(3,1fr)'); if (ims[0]) { ims[0].style.setProperty('grid-column', '1/-1'); ims[0].style.setProperty('aspect-ratio', '16/10'); } }
      else if (k === 'sl') { m.style.setProperty('display', 'flex'); m.style.setProperty('overflow-x', 'auto'); m.style.setProperty('scroll-snap-type', 'x mandatory'); ims.forEach(im => { im.style.setProperty('flex', '0 0 100%'); im.style.setProperty('max-height', '520px'); im.style.setProperty('scroll-snap-align', 'center'); }); }
      commit(); renderInsp();
    }
    function mediaFitSet(v) { const c = sel && sel.closest('.case'), m = c && c.querySelector('.case-media'); if (!m) return; m.querySelectorAll('img').forEach(im => im.style.setProperty('object-fit', v)); m.classList.toggle('fit-cover', v === 'cover'); m.classList.toggle('fit-contain', v === 'contain'); commit(); renderInsp(); }
    function secPad(px) { const sc = sel && sel.closest('section'); if (!sc) return; sc.style.setProperty('padding-top', 'clamp(' + Math.round(px * .5) + 'px,' + (px / 13.66).toFixed(1) + 'vw,' + px + 'px)'); sc.style.setProperty('padding-bottom', 'clamp(' + Math.round(px * .5) + 'px,' + (px / 13.66).toFixed(1) + 'vw,' + px + 'px)'); commit(); renderInsp(); }
    function secWid(v) { const sc = sel && sel.closest('section'), w = sc && (sc.querySelector(':scope > .wrap') || sc.firstElementChild); if (!w) return; v ? (w.style.setProperty('width', 'min(' + v + ',calc(100% - 32px))'), w.style.setProperty('max-width', 'none')) : (w.style.removeProperty('width'), w.style.removeProperty('max-width')); commit(); renderInsp(); }
    const pIdx = () => { const c = sel && sel.closest('.case'); return c ? [...document.querySelectorAll('#work .case')].indexOf(c) : 0; };
    function pSet(o) { const i = pIdx(); const re = () => { document.removeEventListener('proj-render-end', re); setTimeout(() => { const c = document.querySelectorAll('#work .case')[i]; c && select(c); }, 30); }; document.addEventListener('proj-render-end', re); window.__projSet(i, o); setTimeout(() => { document.removeEventListener('proj-render-end', re); const c = document.querySelectorAll('#work .case')[i]; if (c && !document.contains(sel)) select(c); }, 400); status('Updated ✓'); }
    function setS(o) { if (!sel) return; Object.entries(o).forEach(([k, v]) => v === '' ? sel.style.removeProperty(k) : sel.style.setProperty(k, v)); commit(); renderInsp(); }
    /* crop / pan / zoom mode */
    let pan = null;
    function startPan(img, fr) { pan = { img, fr }; fr.style.outline = '2px dashed #c8ff54'; select(img); toast('Crop mode: drag the image to move it, scroll to zoom, Esc when done', 5000); }
    function endPan() { if (!pan) return; pan.fr.style.removeProperty('outline'); if (!pan.fr.getAttribute('style')) pan.fr.removeAttribute('style'); pan = null; commit(); status('Crop finished'); }
    const posOf = img => { const m = (img.style.objectPosition || '50% 50%').match(/([\d.]+)%\s+([\d.]+)%/); return m ? [+m[1], +m[2]] : [50, 50]; };
    const zoomOf = img => { const m = (img.style.transform || '').match(/scale\(([\d.]+)/); return m ? +m[1] : 1; };
    document.addEventListener('mousedown', e => {
      if (!pan) return; if (e.target.closest && e.target.closest('[data-studio]')) return;
      if (!pan.fr.contains(e.target)) { endPan(); return; }
      e.preventDefault(); const { img, fr } = pan, p0 = posOf(img), z = zoomOf(img), x0 = e.clientX, y0 = e.clientY, w = fr.clientWidth || 1, h = fr.clientHeight || 1; drag = { el: img };
      const mv = ev => { const nx = Math.max(0, Math.min(100, p0[0] - (ev.clientX - x0) / w * 100 / Math.max(.4, z - .0))), ny = Math.max(0, Math.min(100, p0[1] - (ev.clientY - y0) / h * 100 / Math.max(.4, z))); img.style.objectPosition = nx.toFixed(1) + '% ' + ny.toFixed(1) + '%'; img.style.transformOrigin = nx.toFixed(1) + '% ' + ny.toFixed(1) + '%'; };
      const up = () => { document.removeEventListener('mousemove', mv, true); document.removeEventListener('mouseup', up, true); setTimeout(() => { drag = null; }, 0); commit(); };
      document.addEventListener('mousemove', mv, true); document.addEventListener('mouseup', up, true);
    }, true);
    document.addEventListener('wheel', e => { if (!pan || !pan.fr.contains(e.target)) return; e.preventDefault(); const z = Math.max(1, Math.min(5, zoomOf(pan.img) - e.deltaY * .0015)); pan.img.style.transform = 'scale(' + z.toFixed(2) + ')'; commitSoon(); }, { passive: false, capture: true });
    const ACT = {
      dup() { if (!sel) return; const c = sel.cloneNode(true); c.removeAttribute('data-sid'); $$('[data-sid]', c).forEach(n => n.removeAttribute('data-sid')); sel.after(c); commit(); select(c); },
      del() { if (!sel) return; if (protectedEl(sel)) { toast('This element is protected'); return; } const nx = sel.nextElementSibling || sel.previousElementSibling || sel.parentElement; sel.remove(); commit(); select(nx && !protectedEl(nx) ? nx : null); },
      up() { if (sel && sel.previousElementSibling) { sel.previousElementSibling.before(sel); commit(); if (sel.matches('.case')) toast('Tip: for a permanent order that also updates site-data.js, use 📁 Projects', 4200); } },
      down() { if (sel && sel.nextElementSibling) { sel.nextElementSibling.after(sel); commit(); if (sel.matches('.case')) toast('Tip: for a permanent order that also updates site-data.js, use 📁 Projects', 4200); } },
      parent() { const p = sel && sel.parentElement; if (p && p !== body) select(p); },
      child() { const c = sel && sel.firstElementChild; if (c) select(c); },
      editText() { startEdit(sel); },
      editHtml() { const t = sel; modal('Edit HTML (inner HTML of ' + lbl(t) + ') — scripts run on the published page / Preview', [{ label: 'HTML', type: 'area', rows: 16, value: t.innerHTML }], ([h]) => { t.innerHTML = h; commit(); renderInsp(); }); },
      copyStyle() { if (!sel) return; styleClip = { style: sel.getAttribute('style') || '', cls: [...sel.classList].filter(c => /^(glass|fx-|hide-)/.test(c)), anim: sel.getAttribute('data-anim') }; toast('Style copied'); },
      pasteStyle() { if (!sel || !styleClip) { toast('Copy a style first'); return; } sel.setAttribute('style', styleClip.style); [...sel.classList].filter(c => /^(glass|fx-|hide-)/.test(c)).forEach(c => sel.classList.remove(c)); styleClip.cls.forEach(c => sel.classList.add(c)); styleClip.anim ? sel.setAttribute('data-anim', styleClip.anim) : sel.removeAttribute('data-anim'); commit(); renderInsp(); },
      resetStyle() { if (!sel) return; sel.removeAttribute('style'); sel.removeAttribute('data-anim'); [...sel.classList].filter(c => /^(glass|fx-|hide-)/.test(c)).forEach(c => sel.classList.remove(c)); commit(); renderInsp(); },
      wrap() { if (!sel || protectedEl(sel)) return; const w = document.createElement('div'); sel.before(w); w.append(sel); commit(); select(w); },
      unwrap() { if (!sel || protectedEl(sel) || sel.matches('main > section')) return; const p = sel.parentElement, kids = [...sel.childNodes]; kids.forEach(k => sel.before(k)); sel.remove(); commit(); select(p); },
      linkify() { const t = sel; modal('Make it a link', [{ label: 'URL', value: 'https://' }], ([u]) => { if (!u) return; const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noreferrer'; a.style.cssText = 'color:inherit;text-decoration:none;display:block'; t.before(a); a.append(t); commit(); select(a); }); },
      async replaceImg() { if (!sel || sel.tagName !== 'IMG') return; const f = (await pickFile('image/*'))[0]; if (!f) return; const d = await toData(f); if (d) { sel.src = d; sel.removeAttribute('srcset'); commit(); renderInsp(); } },
      async bgUpload() { if (!sel) return; const f = (await pickFile('image/*'))[0]; if (!f) return; const d = await toData(f); if (d) { sel.style.setProperty('background-image', `url(${d})`); sel.style.setProperty('background-size', 'cover'); sel.style.setProperty('background-position', 'center'); commit(); renderInsp(); } },
      bgRemove() { sel.style.setProperty('background-image', 'none'); commit(); renderInsp(); },
      gradApply() { const a = q('#sInsp [data-g=a]').value || 135, c1 = q('#sInsp [data-g=c1]').value, c2 = q('#sInsp [data-g=c2]').value; sel.style.setProperty('background-image', `linear-gradient(${a}deg,${c1},${c2})`); commit(); },
      play() { playAnim(sel); },
      mq() { mqEdit(sel.closest('.mq')); },
      fixCard() { const c = sel && sel.closest('.case'); if (c) { resetCase(c); commit(); renderInsp(); status('Card reset'); } },
      fixAllCards() { $$('.case', document).forEach(resetCase); commit(); renderInsp(); status('All cards reset'); },
      ml_g2() { mediaLay('g2'); }, ml_g3() { mediaLay('g3'); }, ml_stack() { mediaLay('s'); }, ml_slider() { mediaLay('sl'); }, ml_big() { mediaLay('big'); },
      mf_contain() { mediaFitSet('contain'); }, mf_cover() { mediaFitSet('cover'); },
      sp_0() { secPad(0); }, sp_s() { secPad(40); }, sp_m() { secPad(84); }, sp_l() { secPad(130); }, sp_xl() { secPad(190); },
      sw_n() { secWid('860px'); }, sw_m() { secWid(''); }, sw_w() { secWid('1400px'); }, sw_f() { secWid('100%'); },
      pjEdit() { window.__projOpenAt(pIdx()); },
      pj_cards() { pSet({ mediaMode: 'cards' }); }, pj_hover() { pSet({ mediaMode: 'hover' }); }, pj_grid() { pSet({ mediaMode: 'grid' }); }, pj_slider() { pSet({ mediaMode: 'slider' }); }, pj_button() { pSet({ mediaMode: 'button' }); },
      pc_glass() { pSet({ cardStyle: 'glass' }); }, pc_solid() { pSet({ cardStyle: 'solid' }); }, pc_outline() { pSet({ cardStyle: 'outline' }); }, pc_plain() { pSet({ cardStyle: 'plain' }); },
      pf_cover() { pSet({ mediaFit: 'cover' }); }, pf_contain() { pSet({ mediaFit: 'contain' }); },
      pr_45() { pSet({ tileRatio: '4/5' }); }, pr_11() { pSet({ tileRatio: '1/1' }); }, pr_43() { pSet({ tileRatio: '4/3' }); }, pr_169() { pSet({ tileRatio: '16/9' }); },
      imgNatural() { setS({ width: 'auto', 'max-width': '100%', height: 'auto', 'min-height': '0', 'object-fit': 'contain', 'aspect-ratio': '' }); },
      imgFull() { setS({ width: '100%', 'max-width': '100%', height: 'auto', 'min-height': '0', 'object-fit': 'contain', 'aspect-ratio': '' }); },
      imgFill() { setS({ 'object-fit': 'cover' }); },
      imgContain() { setS({ 'object-fit': 'contain' }); },
      alignL() { setS({ display: 'block', 'margin-left': '0', 'margin-right': 'auto' }); },
      alignC() { setS({ display: 'block', 'margin-left': 'auto', 'margin-right': 'auto' }); },
      alignR() { setS({ display: 'block', 'margin-left': 'auto', 'margin-right': '0' }); },
      resetMove() { if (!sel) return; sel.style.removeProperty('translate'); commit(); renderInsp(); },
      cropPan() {
        if (!sel || sel.tagName !== 'IMG') return; const img = sel; let fr = img.parentElement;
        if (!fr.classList.contains('imgf')) {
          const r = img.getBoundingClientRect(); fr = document.createElement('div'); fr.className = 'imgf';
          fr.style.cssText = `position:relative;overflow:hidden;width:${Math.round(r.width)}px;max-width:100%;height:${Math.round(r.height)}px;border-radius:${getComputedStyle(img).borderRadius}`;
          img.before(fr); fr.append(img); img.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;max-width:none;min-height:0;object-fit:cover;object-position:50% 50%;transform:scale(1);transform-origin:50% 50%;border-radius:0';
        }
        commit(); startPan(img, fr);
      },
      spaceAbove() { if (!sel || protectedEl(sel)) return; const d = document.createElement('div'); d.className = 'spacer'; d.style.height = '40px'; sel.before(d); commit(); select(d); toast('Spacer added — change its height in Size & Spacing'); },
      spaceBelow() { if (!sel || protectedEl(sel)) return; const d = document.createElement('div'); d.className = 'spacer'; d.style.height = '40px'; sel.after(d); commit(); select(d); toast('Spacer added — change its height in Size & Spacing'); },
      lbGroup() { const p = sel && sel.parentElement; if (!p) return; p.setAttribute('data-lbgroup', ''); $$('img', p).forEach(i => i.setAttribute('data-lb', '')); commit(); toast('Gallery group created — images open in a lightbox'); },
      clearDev() { const sid = sel && sel.getAttribute('data-sid'); if (sid) { ['t', 'm'].forEach(d => { if (resp[d]) delete resp[d][sid]; }); buildResp(); commit(); renderInsp(); } },
      editCode() { const cb = sel && sel.closest('.cb[data-code]'); if (cb) codeEditor(cb); },
      resetImg() { if (!sel) return; ['filter', 'transform', 'clip-path', 'object-position', 'aspect-ratio', 'width', 'height', 'object-fit', 'border-radius'].forEach(p => sel.style.removeProperty(p)); commit(); renderInsp(); },
    };
    function setHtml(el, h) {
      el.innerHTML = h;
      $$('script', el).forEach(o => { const n = document.createElement('script'); [...o.attributes].forEach(a => n.setAttribute(a.name, a.value)); n.textContent = o.textContent; o.replaceWith(n); });
    }
    function playAnim(el) {
      if (!el) return; const a = el.getAttribute('data-anim'); if (!a) { toast('Choose an animation first'); return; }
      if (a.startsWith('reveal-')) { html.classList.add('js-anim'); el.classList.remove('in'); void el.offsetWidth; setTimeout(() => el.classList.add('in'), 60); setTimeout(() => { html.classList.remove('js-anim'); el.classList.remove('in'); }, 2200); }
      else { el.removeAttribute('data-anim'); void el.offsetWidth; el.setAttribute('data-anim', a); }
    }
    function mqEdit(mq) {
      if (!mq) return; const spans = $$('.mq-track span', mq), items = spans.slice(0, spans.length / 4 || 0).filter((s, i) => i % 2 === 0).map(s => s.textContent);
      modal('Marquee strip', [{ label: 'Items (separate with |)', value: items.join(' | ') }, { label: 'Speed in seconds (lower = faster)', value: parseFloat(mq.style.getPropertyValue('--mq-speed')) || 25 }, { label: 'Direction (left / right)', value: mq.classList.contains('rev') ? 'right' : 'left' }, { label: 'Background (e.g. #c8ff54)', value: mq.style.background || '' }, { label: 'Text color', value: mq.style.color || '' }],
        ([t, s, d, bg, c]) => { fillMq(mq, t); mq.style.setProperty('--mq-speed', (parseFloat(s) || 25) + 's'); mq.classList.toggle('rev', /right/i.test(d)); bg ? mq.style.background = bg : mq.style.removeProperty('background'); c ? mq.style.color = c : mq.style.removeProperty('color'); commit(); });
    }
    const mqInner = text => { const one = text.split('|').map(s => s.trim()).filter(Boolean).map(i => `<span>${esc(i)}</span><span>✦</span>`).join(''), half = one + one; return `<div class="mq-track">${half}${half}</div>`; };
    const fillMq = (mq, text) => { mq.innerHTML = mqInner(text); };

    /* ---------------- style application ---------------- */
    function applyProp(p, v) {
      if (!sel) return; v = String(v).trim();
      if (v === '') sel.style.removeProperty(p); else { if (/^-?\d+(\.\d+)?$/.test(v) && !UNITLESS.has(p) && v !== '0') v += 'px'; sel.style.setProperty(p, v); }
      if (p === 'font-family' && v) ensureFont(v);
      commitSoon();
    }
    function ensureFont(v) {
      const m = v.match(/["']?([A-Za-z ]+)["']?/); const n = m && m[1].trim(); if (!n || ['Manrope', 'DM Mono'].includes(n) || !FONTS.includes(n)) return;
      if ($(`link[data-gfont="${n}"]`)) return; const l = document.createElement('link'); l.rel = 'stylesheet'; l.setAttribute('data-gfont', n); l.href = 'https://fonts.googleapis.com/css2?family=' + n.replace(/ /g, '+') + ':wght@300;400;600;700;800&display=swap'; document.head.appendChild(l);
    }
    function applyBg() {
      const c = q('#iBgC').value, a = parseFloat(q('#iBgA').value), p = parseCol(c); sel.style.setProperty('background-color', a >= 1 ? c : `rgba(${p.r},${p.g},${p.b},${a})`); commitSoon();
    }

    /* ---------------- inspector ---------------- */
    function renderInsp() {
      const R = q('#sInsp');
      if (!sel) { R.innerHTML = `<div class="em"><b>Nothing selected</b><br>• Click any element to select it<br>• Double-click text to type<br>• Drag ⠿ in the toolbar to move (Shift = drop outside)<br>• ＋ Add → blocks &amp; sections<br>• ☰ Layers → reorder anything<br>• Ctrl+Z / Ctrl+Y = undo / redo<br>• ⚙ Page → colors, fonts, custom CSS</div>`; return; }
      const st = sel.style, cs = getComputedStyle(sel), tag = sel.tagName.toLowerCase();
      const inl = p => st.getPropertyValue(p), cm = p => cs.getPropertyValue(p);
      const row = (l, c) => `<div class="r"><span>${l}</span><div class="c">${c}</div></div>`;
      const tx = (p, ph) => `<input data-p="${p}" value="${esc(inl(p))}" placeholder="${esc(ph ?? cm(p))}">`;
      const col = p => `<input type="color" data-pc="${p}" value="${hex(inl(p) || cm(p))}"><input data-p="${p}" value="${esc(inl(p))}" placeholder="${esc(cm(p))}">`;
      const dd = (p, o) => `<select data-p="${p}"><option value="">auto</option>${o.map(v => `<option${inl(p) === v ? ' selected' : ''}>${v}</option>`).join('')}</select>`;
      const seg = (p, vals) => `<div class="seg">${vals.map(v => `<button data-set="${p}:${v}" class="${inl(p) === v ? 'on' : ''}">${v}</button>`).join('')}</div>`;
      const chk = (cls, l) => `<label class="ck"><input type="checkbox" data-cls="${cls}" ${sel.classList.contains(cls) ? 'checked' : ''}> ${l}</label>`;
      const sec = (t, c, open) => `<details class="is" ${open ? 'open' : ''}><summary>${t}</summary><div class="b">${c}</div></details>`;
      const chain = []; for (let a = sel; a && a !== body; a = a.parentElement) chain.unshift(a); crumbRef = chain;
      const bgc = parseCol(cm('background-color')), curFx = FXS.find(f => sel.classList.contains('fx-' + f)) || '';
      const fam = (inl('font-family') || '').replace(/["']/g, '').split(',')[0];
      let h = `<div class="hd">${esc(lbl(sel))}</div>${devBanner()}<div class="crumbs">${chain.slice(-5).map((n, i, a) => `<button data-crumb="${chain.indexOf(n)}">${esc(n.tagName.toLowerCase())}</button>`).join('›')}</div>
<div class="act"><button data-act="dup">⧉ Duplicate</button><button data-act="del" class="danger">🗑 Delete</button><button data-act="up">↑ Up</button><button data-act="down">↓ Down</button><button data-act="parent">⬆ Parent</button><button data-act="child">⬇ Child</button><button data-act="wrap">▣ Wrap</button><button data-act="unwrap">▢ Unwrap</button><button data-act="editText">✎ Type</button><button data-act="editHtml">&lt;/&gt; HTML</button><button data-act="copyStyle">Copy style</button><button data-act="pasteStyle">Paste style</button></div>`;
      if (tag === 'img') h += sec('🖼 Image tools', `<div style="color:#9aa0b0;margin-bottom:4px">Size</div><div class="seg"><button data-act="imgNatural">Natural size</button><button data-act="imgFull">Full width</button><button data-act="imgFill">Fill box</button><button data-act="imgContain">Show all (no crop)</button></div><div style="color:#9aa0b0;margin:10px 0 4px">Align</div><div class="seg"><button data-act="alignL">◧ Left</button><button data-act="alignC">▣ Center</button><button data-act="alignR">◨ Right</button></div><div style="color:#9aa0b0;margin:10px 0 4px">Crop &amp; position</div><div class="seg"><button data-act="cropPan" class="primary">✂ Crop / pan / zoom</button><button data-act="resetMove">Reset position</button></div><small style="color:#8b90a0">Crop mode: drag the image inside its frame, scroll to zoom, Esc to finish. Use the ✥ handle on the image to move it anywhere.</small>`, true);
      { const sc = sel.closest && sel.closest('main > section, section'); if (sc) h += sec('📐 Section size', `<div style="color:#9aa0b0;margin-bottom:4px">Height (space above &amp; below)</div><div class="seg"><button data-act="sp_0">None</button><button data-act="sp_s">Compact</button><button data-act="sp_m">Normal</button><button data-act="sp_l">Spacious</button><button data-act="sp_xl">Extra</button></div><div style="color:#9aa0b0;margin:10px 0 4px">Content width</div><div class="seg"><button data-act="sw_n">Narrow</button><button data-act="sw_m">Normal</button><button data-act="sw_w">Wide</button><button data-act="sw_f">Full</button></div><small style="color:#8b90a0">Safe controls: they scale properly on mobile. Applies to the section containing your selection.</small>`, true); }
      if (sel.closest && sel.closest('.case') && window.__projSet && !$('#work').hasAttribute('data-frozen')) h += sec('🗂 This project', `<button class="primary" data-act="pjEdit" style="width:100%;padding:10px;font-size:14px">✏ Edit this project — images, text, cards</button><div style="color:#9aa0b0;margin:10px 0 4px">How its images are shown</div><div class="seg"><button data-act="pj_cards">🃏 Cards</button><button data-act="pj_hover">🖼 Hover reveal</button><button data-act="pj_grid">Grid</button><button data-act="pj_slider">Slider</button><button data-act="pj_button">Button</button></div><div style="color:#9aa0b0;margin:10px 0 4px">Card style</div><div class="seg"><button data-act="pc_glass">Glass</button><button data-act="pc_solid">Solid</button><button data-act="pc_outline">Outline</button><button data-act="pc_plain">No frame</button></div><div style="color:#9aa0b0;margin:10px 0 4px">Image fit</div><div class="seg"><button data-act="pf_cover">Fill</button><button data-act="pf_contain">Whole image</button></div><div style="color:#9aa0b0;margin:10px 0 4px">Card shape</div><div class="seg"><button data-act="pr_45">Portrait</button><button data-act="pr_11">Square</button><button data-act="pr_43">Landscape</button><button data-act="pr_169">Wide</button></div><small style="color:#8b90a0">Inside "Edit this project" you can add, remove, replace and reorder images, and add or delete the whole project.</small>`, true);
      if (sel.closest && sel.closest('.case') && $('#work').hasAttribute('data-frozen')) h += sec('🗂 Project card layout', `<div style="color:#9aa0b0;margin-bottom:4px">Images layout (this card)</div><div class="seg"><button data-act="ml_g2">Grid 2</button><button data-act="ml_g3">Grid 3</button><button data-act="ml_stack">Stacked</button><button data-act="ml_slider">Slider</button><button data-act="ml_big">1 big + rest</button></div><div style="color:#9aa0b0;margin:10px 0 4px">Fit</div><div class="seg"><button data-act="mf_contain">Show all (no crop)</button><button data-act="mf_cover">Fill (crop)</button></div><div style="color:#9aa0b0;margin:10px 0 4px">Fix a broken layout</div><div class="seg"><button data-act="fixCard" class="primary">✨ Make this card professional</button><button data-act="fixAllCards">✨ Make ALL cards professional</button></div><small style="color:#8b90a0">Applies the clean built-in layout: equal tiles, no stuck sizes, perfect on desktop and mobile. Images inside cards are controlled with the layout buttons (not free drag) so they can't break the page. Images stay clickable to open full-size.</small>`, true);
      {
        const nz = p => Math.round(parseFloat(cm(p)) || 0), tr = (inl('translate') || '').match(/(-?[\d.]+)px\s+(-?[\d.]+)px/) || [0, 0, 0];
        const sp = (lab, p, max) => row(lab, `<input type="range" data-sp="${p}" min="0" max="${max}" step="1" value="${Math.min(nz(p), max)}"><input type="number" data-sp="${p}" min="0" value="${nz(p)}" style="width:64px;flex:none">`);
        const sm = t => `<div style="color:#9aa0b0;margin:10px 0 2px">${t}</div>`;
        h += sec('↕ Spacing — space around & inside',
          `<div class="seg" style="margin-bottom:6px"><button data-act="spaceAbove">＋ Spacer above</button><button data-act="spaceBelow">＋ Spacer below</button></div>`
          + sm('Space outside (margin)') + sp('Above', 'margin-top', 240) + sp('Below', 'margin-bottom', 240) + sp('Left', 'margin-left', 200) + sp('Right', 'margin-right', 200)
          + sm('Space inside (padding)') + sp('Top', 'padding-top', 240) + sp('Bottom', 'padding-bottom', 240) + sp('Left ', 'padding-left', 160) + sp('Right ', 'padding-right', 160)
          + (/flex|grid/.test(cm('display')) ? sm('Space between children') + sp('Gap', 'gap', 120) : '')
          + sm('Move freely (offset)') + row('X', `<input type="number" data-tr="x" value="${tr[1]}">`) + row('Y', `<input type="number" data-tr="y" value="${tr[2]}">`) + `<button data-act="resetMove">Reset position</button>`
          + `<small style="color:#8b90a0">Tip: drag the ⇕ handles on the selected element to change the space above / below (Shift = fine steps).</small>`, true);
      }
      h += sec('✨ Effects &amp; Animation',
        row('Animation', `<select data-anim><option value="">none</option>${ANIMS.map(a => `<option${sel.getAttribute('data-anim') === a ? ' selected' : ''}>${a}</option>`).join('')}</select>`)
        + row('Speed (s)', `<input data-var="--dur" value="${esc((inl('--dur') || '').replace('s', ''))}" placeholder="0.8">`)
        + row('Delay (s)', `<input data-var="--dl" value="${esc((inl('--dl') || '').replace('s', ''))}" placeholder="0">`)
        + `<button data-act="play" style="margin:4px 0 8px">▶ Preview animation</button>`
        + row('On hover', `<select data-fx><option value="">none</option>${FXS.map(f => `<option${curFx === f ? ' selected' : ''}>${f}</option>`).join('')}</select>`)
        + chk('glass', '🧊 Glass effect (frosted)') + chk('hide-m', '📱 Hide on mobile') + chk('hide-d', '🖥 Hide on desktop'), true);
      h += sec('🎁 Quick presets', `<div class="seg">${Object.keys(PRESETS).map(k => `<button data-preset="${k}">${k}</button>`).join('')}</div>`);
      h += sec('🔤 Text',
        row('Font', `<select data-p="font-family"><option value="">inherit</option>${FONTS.map(f => `<option value='"${f}",sans-serif'${fam === f ? ' selected' : ''}>${f}</option>`).join('')}</select>`)
        + row('Size', tx('font-size')) + row('Weight', dd('font-weight', ['300', '400', '500', '600', '700', '800'])) + row('Color', col('color'))
        + row('Align', seg('text-align', ['left', 'center', 'right', 'justify'])) + row('Line height', tx('line-height')) + row('Spacing', tx('letter-spacing'))
        + row('Case', dd('text-transform', ['none', 'uppercase', 'lowercase', 'capitalize'])) + row('Style', seg('font-style', ['normal', 'italic'])) + row('Decoration', dd('text-decoration', ['none', 'underline', 'line-through'])), true);
      h += sec('🎨 Background &amp; Border',
        row('Color', `<input type="color" id="iBgC" value="${hex(cm('background-color')).replace('#000000', hex(cm('background-color')))}"><input type="range" id="iBgA" min="0" max="1" step="0.05" value="${bgc.a}" title="Opacity of background">`)
        + row('Gradient', `<input type="color" data-g="c1" value="#c8ff54"><input type="color" data-g="c2" value="#7e9cff"><input data-g="a" value="135" style="width:48px" title="angle">`)
        + `<div class="seg" style="margin:4px 0 8px"><button data-act="gradApply">Apply gradient</button><button data-act="bgRemove">Remove bg image</button><button data-act="bgUpload">Upload bg image</button></div>`
        + row('Border', tx('border')) + row('Border color', col('border-color')) + row('Radius', tx('border-radius')) + row('Opacity', `<input type="range" data-p="opacity" min="0" max="1" step="0.05" value="${inl('opacity') || 1}">`)
        + row('Shadow', `<select id="iShadow"><option value="">choose…</option><option value="none">none</option><option value="0 10px 30px rgba(0,0,0,.25)">soft</option><option value="0 24px 60px rgba(0,0,0,.45)">strong</option><option value="0 0 40px rgba(200,255,84,.45)">lime glow</option><option value="0 0 40px rgba(126,156,255,.5)">blue glow</option></select>`)
        + row('Blur behind', `<input type="range" id="iBlur" min="0" max="40" step="1" value="${parseFloat((inl('backdrop-filter').match(/blur\(([\d.]+)/) || [])[1]) || 0}">`));
      h += sec('📐 Size &amp; Spacing',
        row('Padding', tx('padding')) + row('Margin', tx('margin')) + row('Width', tx('width')) + row('Max width', tx('max-width')) + row('Height', tx('height')) + row('Min height', tx('min-height')) + row('Overflow', dd('overflow', ['visible', 'hidden', 'auto'])));
      h += sec('🧱 Layout &amp; Position',
        row('Display', dd('display', ['block', 'flex', 'grid', 'inline-flex', 'inline-block', 'none'])) + row('Direction', dd('flex-direction', ['row', 'column'])) + row('Wrap', dd('flex-wrap', ['wrap', 'nowrap']))
        + row('Justify', dd('justify-content', ['flex-start', 'center', 'flex-end', 'space-between', 'space-around'])) + row('Align', dd('align-items', ['flex-start', 'center', 'flex-end', 'stretch'])) + row('Gap', tx('gap')) + row('Columns', tx('grid-template-columns', 'repeat(3,1fr)'))
        + row('Position', dd('position', ['static', 'relative', 'absolute', 'sticky'])) + row('Top / Left', tx('top') + tx('left')) + row('Z-index', tx('z-index')) + row('Transform', tx('transform', 'rotate(3deg)')) + row('Filter', tx('filter', 'blur(2px)')));
      {
        const fv = n => { const m = (inl('filter') || '').match(new RegExp(n + '\\(([-\\d.]+)')); return m ? m[1] : null; };
        const rg = (lab, key, min, max, def, unit) => row(lab, `<input type="range" data-flt="${key}" data-unit="${unit}" data-def="${def}" min="${min}" max="${max}" step="1" value="${fv(key) ?? def}">`);
        const tf = inl('transform') || '', rot = (tf.match(/rotate\(([-\d.]+)deg/) || [])[1] || 0, sc = tf.match(/scale\(([-\d.]+)(?:,\s*([-\d.]+))?\)/), sx = sc ? parseFloat(sc[1]) : 1, sy = sc ? parseFloat(sc[2] ?? sc[1]) : 1;
        const cp = (inl('clip-path') || '').match(/inset\(([\d.]+)%\s+([\d.]+)%\s+([\d.]+)%\s+([\d.]+)%/) || [0, 0, 0, 0, 0];
        const op = (inl('object-position') || '50% 50%').match(/([\d.]+)%\s+([\d.]+)%/) || [0, 50, 50];
        const crop = (lab, i) => row(lab, `<input type="range" data-crop="${i}" min="0" max="50" step="1" value="${cp[i + 1]}">`);
        const lab = t => `<div style="color:#9aa0b0;margin:10px 0 2px">${t}</div>`;
        if (tag === 'img') {
          const isData = (sel.getAttribute('src') || '').startsWith('data:');
          h += sec('🖼 Image — size, crop, filters',
            `<div class="seg" style="margin-bottom:6px"><button data-act="replaceImg">Replace image…</button><button data-act="resetImg">Reset image</button></div>`
            + lab('Quick width') + `<div class="seg">${['25%', '50%', '75%', '100%'].map(v => `<button data-set="width:${v}" class="${inl('width') === v ? 'on' : ''}">${v}</button>`).join('')}<button data-set="width:auto">auto</button></div>`
            + row('Width', tx('width')) + row('Height', tx('height')) + row('Max width', tx('max-width'))
            + row('Ratio', `<select data-p="aspect-ratio"><option value="">auto</option>${['1/1', '4/3', '3/2', '16/9', '9/16', '3/4'].map(v => `<option${(inl('aspect-ratio') || '').replace(/\s/g, '') === v ? ' selected' : ''}>${v}</option>`).join('')}</select>`)
            + row('Fit', dd('object-fit', ['cover', 'contain', 'fill', 'none']))
            + row('Focus X', `<input type="range" data-pos="x" min="0" max="100" value="${op[1]}">`) + row('Focus Y', `<input type="range" data-pos="y" min="0" max="100" value="${op[2]}">`)
            + lab('Crop (cut the edges, %)') + crop('Top', 0) + crop('Right', 1) + crop('Bottom', 2) + crop('Left', 3)
            + lab('Rotate / scale / flip') + row('Rotate', `<input type="range" data-tf="rot" min="-180" max="180" value="${rot}">`) + row('Scale %', `<input type="range" data-tf="scale" min="20" max="200" value="${Math.round(Math.abs(sx) * 100)}">`)
            + `<label class="ck"><input type="checkbox" data-tf="fx" ${sx < 0 ? 'checked' : ''}> Flip horizontal</label><label class="ck"><input type="checkbox" data-tf="fy" ${sy < 0 ? 'checked' : ''}> Flip vertical</label>`
            + lab('Filters') + rg('Brightness', 'brightness', 0, 200, 100, '%') + rg('Contrast', 'contrast', 0, 200, 100, '%') + rg('Saturation', 'saturate', 0, 200, 100, '%') + rg('Blur', 'blur', 0, 20, 0, 'px') + rg('Grayscale', 'grayscale', 0, 100, 0, '%') + rg('Sepia', 'sepia', 0, 100, 0, '%') + rg('Hue', 'hue-rotate', 0, 360, 0, 'deg')
            + lab('Corners') + `<div class="seg">${['0', '12px', '24px', '50%'].map(v => `<button data-set="border-radius:${v}">${v}</button>`).join('')}</div>`
            + `<label class="ck"><input type="checkbox" data-lbchk ${sel.hasAttribute('data-lb') ? 'checked' : ''}> Open full image on click (lightbox)</label><button data-act="lbGroup">Group with siblings as a gallery</button>`
            + row('Alt text', `<input data-attr="alt" value="${esc(sel.getAttribute('alt') || '')}">`)
            + row('Source', `<input data-attr="src" value="${esc(isData ? '(uploaded image)' : sel.getAttribute('src') || '')}" ${isData ? 'readonly' : ''}>`), true);
        } else {
          h += sec('🌄 Background image', `<div class="seg" style="margin-bottom:6px"><button data-act="bgUpload">Upload…</button><button data-act="bgRemove">Remove</button></div>` + row('Size', dd('background-size', ['cover', 'contain', 'auto'])) + row('Position', tx('background-position', 'center')) + row('Repeat', dd('background-repeat', ['no-repeat', 'repeat'])) + row('Parallax', dd('background-attachment', ['scroll', 'fixed'])));
        }
      }
      if (tag === 'a') h += sec('🔗 Link', row('URL', `<input data-attr="href" value="${esc(sel.getAttribute('href') || '')}">`) + `<label class="ck"><input type="checkbox" data-lt ${sel.target === '_blank' ? 'checked' : ''}> Open in new tab</label>`, true);
      else h += sec('🔗 Link', `<button data-act="linkify">Make this element a link…</button>`);
      if (sel.closest('.mq')) h += sec('🎞 Marquee', `<button data-act="mq">Edit marquee text / speed / colors…</button>`, true);
      if (sel.closest('.cb[data-code]')) h += sec('💻 Code block', `<button data-act="editCode">Edit HTML / CSS / JS…</button>`, true);
      h += sec('🛠 Advanced', row('Direction', `<select data-dir><option value="">inherit</option><option${sel.getAttribute('dir') === 'rtl' ? ' selected' : ''}>rtl</option><option${sel.getAttribute('dir') === 'ltr' ? ' selected' : ''}>ltr</option></select>`) + row('ID', `<input data-attr="id" value="${esc(sel.id)}">`) + row('Classes', `<input id="iClasses" value="${esc(sel.className)}">`) + `<div style="margin:6px 0 3px;color:#9aa0b0">Inline CSS</div><textarea id="iCss">${esc(sel.getAttribute('style') || '')}</textarea><div class="seg" style="margin-top:6px"><button data-act="resetStyle">Reset style</button></div>`);
      R.innerHTML = h;
    }
    let crumbRef = [];
    const R = q('#sInsp');
    R.addEventListener('input', e => {
      const t = e.target; if (!sel) return; const d = t.dataset;
      if (d.p !== undefined) applyProp(d.p, t.value);
      else if (d.pc) { applyProp(d.pc, t.value); const n = t.nextElementSibling; if (n) n.value = t.value; }
      else if (d.cls) { sel.classList.toggle(d.cls, t.checked); commitSoon(); }
      else if (d.fx !== undefined) { [...sel.classList].filter(c => c.startsWith('fx-')).forEach(c => sel.classList.remove(c)); if (t.value) sel.classList.add('fx-' + t.value); commitSoon(); }
      else if (d.anim !== undefined) { t.value ? sel.setAttribute('data-anim', t.value) : sel.removeAttribute('data-anim'); commitSoon(); if (t.value) playAnim(sel); }
      else if (d.var) { const v = parseFloat(t.value); isNaN(v) ? sel.style.removeProperty(d.var) : sel.style.setProperty(d.var, v + 's'); commitSoon(); }
      else if (d.flt !== undefined) { buildFilter(); } else if (d.tf !== undefined) { buildTransform(); } else if (d.crop !== undefined) { buildCrop(); } else if (d.pos !== undefined) { buildPos(); }
      else if (d.tr !== undefined) { const x = +$('[data-tr=x]', R).value || 0, y = +$('[data-tr=y]', R).value || 0; (x || y) ? sel.style.setProperty('translate', x + 'px ' + y + 'px') : sel.style.removeProperty('translate'); commitSoon(); }
      else if (d.sp !== undefined) { const v = t.value; applyProp(d.sp, v === '' ? '' : v + 'px'); const o = $$('[data-sp="' + d.sp + '"]', R).find(x => x !== t); if (o) o.value = v; }
      else if (d.lbchk !== undefined) { t.checked ? sel.setAttribute('data-lb', '') : sel.removeAttribute('data-lb'); commitSoon(); }
      else if (d.dir !== undefined) { t.value ? sel.setAttribute('dir', t.value) : sel.removeAttribute('dir'); commitSoon(); }
      else if (d.attr && !t.readOnly) { t.value ? sel.setAttribute(d.attr, t.value) : sel.removeAttribute(d.attr); commitSoon(); }
      else if (d.lt !== undefined) { t.checked ? (sel.target = '_blank', sel.rel = 'noreferrer') : (sel.removeAttribute('target')); commitSoon(); }
      else if (t.id === 'iBgC' || t.id === 'iBgA') applyBg();
      else if (t.id === 'iBlur') { const v = +t.value; if (v) { sel.style.setProperty('backdrop-filter', `blur(${v}px)`); sel.style.setProperty('-webkit-backdrop-filter', `blur(${v}px)`); } else { sel.style.removeProperty('backdrop-filter'); sel.style.removeProperty('-webkit-backdrop-filter'); } commitSoon(); }
      else if (t.id === 'iShadow') { if (t.value) applyProp('box-shadow', t.value); }
      else if (t.id === 'iCss') { sel.setAttribute('style', t.value); commitSoon(); }
      else if (t.id === 'iClasses') { sel.className = t.value; commitSoon(); }
    });
    R.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || !sel) return;
      if (b.dataset.act) { e.preventDefault(); ACT[b.dataset.act](); if (['up', 'down', 'dup', 'wrap'].includes(b.dataset.act)) renderInsp(); }
      else if (b.dataset.set) { const i = b.dataset.set.indexOf(':'), p = b.dataset.set.slice(0, i), v = b.dataset.set.slice(i + 1); inlineToggle(p, v); renderInsp(); }
      else if (b.dataset.preset) { applyPreset(b.dataset.preset); }
      else if (b.dataset.crumb !== undefined) select(crumbRef[+b.dataset.crumb]);
    });
    function inlineToggle(p, v) { sel.style.getPropertyValue(p) === v ? sel.style.removeProperty(p) : sel.style.setProperty(p, v); commit(); }

    function buildFilter() { const parts = []; $$('[data-flt]', R).forEach(i => { if (String(i.value) !== i.dataset.def) parts.push(i.dataset.flt + '(' + i.value + i.dataset.unit + ')'); }); parts.length ? sel.style.setProperty('filter', parts.join(' ')) : sel.style.removeProperty('filter'); commitSoon(); }
    function buildTransform() { const g = k => $('[data-tf=' + k + ']', R), r = +g('rot').value, s = +g('scale').value, fx = g('fx').checked, fy = g('fy').checked; if (!r && s === 100 && !fx && !fy) sel.style.removeProperty('transform'); else sel.style.setProperty('transform', 'rotate(' + r + 'deg) scale(' + ((fx ? -1 : 1) * s / 100) + ',' + ((fy ? -1 : 1) * s / 100) + ')'); commitSoon(); }
    function buildCrop() { const v = [0, 1, 2, 3].map(i => +$('[data-crop="' + i + '"]', R).value); v.every(x => !x) ? sel.style.removeProperty('clip-path') : sel.style.setProperty('clip-path', 'inset(' + v[0] + '% ' + v[1] + '% ' + v[2] + '% ' + v[3] + '%)'); commitSoon(); }
    function buildPos() { sel.style.setProperty('object-position', $('[data-pos=x]', R).value + '% ' + $('[data-pos=y]', R).value + '%'); commitSoon(); }
    const PRESETS = {
      'Glass card': { cls: ['glass', 'glass-pad'] },
      'Neon border': { css: 'border:1px solid #c8ff54;box-shadow:0 0 28px rgba(200,255,84,.35);border-radius:14px;padding:22px' },
      'Gradient card': { css: 'background:linear-gradient(135deg,#c8ff54,#7e9cff);color:#10130b;border-radius:16px;padding:26px' },
      'Dark card': { css: 'background:#111318;border:1px solid #2a2e38;border-radius:14px;padding:24px' },
      'Soft shadow': { css: 'box-shadow:0 18px 50px rgba(0,0,0,.35);border-radius:14px' },
      'Round image': { css: 'border-radius:24px;overflow:hidden' },
      'Circle image': { css: 'border-radius:50%;aspect-ratio:1/1;object-fit:cover' },
      'Center': { css: 'margin-left:auto;margin-right:auto;text-align:center' },
      'Big title': { css: 'font-size:clamp(36px,6vw,80px);letter-spacing:-.06em;line-height:.95' },
      'Badge': { css: 'display:inline-block;background:#6ee7a0;color:#052e16;border-radius:999px;padding:6px 16px;font-weight:800;font-size:14px' },
      'Pill button': { css: 'border-radius:999px;padding:18px 28px;display:flex;justify-content:center' },
      'Strike price': { css: 'text-decoration:line-through;opacity:.6' },
      'Gradient text': { css: 'background:linear-gradient(90deg,#c8ff54,#7e9cff);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent' }
    };
    function applyPreset(k) { const p = PRESETS[k]; if (!sel || !p) return; if (p.cls) p.cls.forEach(c => sel.classList.add(c)); if (p.css) p.css.split(';').filter(Boolean).forEach(d => { const i = d.indexOf(':'); sel.style.setProperty(d.slice(0, i).trim(), d.slice(i + 1).trim()); }); commit(); renderInsp(); }
    /* drop image files onto the page */
    document.addEventListener('dragover', e => { if (!inUI(e.target) && e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files')) e.preventDefault(); }, true);
    document.addEventListener('drop', async e => {
      if (inUI(e.target) || !e.dataTransfer || !e.dataTransfer.files.length) return; e.preventDefault();
      const t = pick(e.target), fs = [...e.dataTransfer.files].filter(f => f.type.startsWith('image/')); if (!fs.length) return;
      for (let i = 0; i < fs.length; i++) { const d = await toData(fs[i]); if (!d) continue; if (t && t.tagName === 'IMG' && i === 0) { t.src = d; t.removeAttribute('srcset'); commit(); select(t); } else { if (t) select(t); insertNode(`<img src="${d}" alt="" style="width:min(100%,560px);height:auto;border-radius:12px;display:block">`, 'el'); } }
      toast('Image added');
    }, true);

    /* ---------- devices + per-device overrides ---------- */
    const DEVW = { t: 768, m: 390 }, DEVQ = { t: 900, m: 600 };
    function styleMap(str) { const t = document.createElement('div'); t.style.cssText = str || ''; const o = {}; for (let i = 0; i < t.style.length; i++) { const k = t.style[i]; o[k] = t.style.getPropertyValue(k); } return o; }
    function buildResp() {
      let out = '';
      ['t', 'm'].forEach(d => { const rules = Object.entries(resp[d] || {}).filter(([, p]) => Object.keys(p).length).map(([sid, p]) => `[data-sid="${sid}"]{${Object.entries(p).map(([k, v]) => `${k}:${v}!important`).join(';')}}`).join(''); if (rules) out += `@media(max-width:${DEVQ[d]}px){${rules}}`; });
      respEl.textContent = out; respEl.setAttribute('data-map', JSON.stringify(resp)); buildSim();
    }
    function buildSim() {
      const W = DEVW[device] || 0; let out = '';
      if (W) {
        for (const ss of [...document.styleSheets]) {
          const o = ss.ownerNode; if (o && o.nodeType === 1 && (o.hasAttribute('data-studio') || o.id === 'studio-resp')) continue;
          let rules; try { rules = ss.cssRules; } catch (e) { continue; }
          for (const r of rules) {
            if (r.type !== 4) continue; const m = (r.conditionText || (r.media && r.media.mediaText) || '').match(/^\(max-width:\s*(\d+)px\)$/); if (!m || +m[1] < W) continue;
            for (const ir of r.cssRules) { if (ir.type !== 1) continue; out += ir.selectorText.split(',').map(s => { s = s.trim(); return /^html(?![-\w])/.test(s) ? s.replace(/^html/, 'html.dev-' + device) : 'html.dev-' + device + ' ' + s; }).join(',') + '{' + ir.style.cssText + '}'; }
          }
        }
        (device === 'm' ? ['t', 'm'] : ['t']).forEach(d => Object.entries(resp[d] || {}).forEach(([sid, p]) => { const b = Object.entries(p).map(([k, v]) => `${k}:${v}!important`).join(';'); if (b) out += `html.dev-${device} [data-sid="${sid}"]{${b}}`; }));
        out += `html.dev-${device} body{width:${W}px;margin-left:auto;margin-right:auto;box-shadow:0 0 0 1px #2a2e38,0 0 60px rgba(0,0,0,.5);overflow-x:hidden}`;
      }
      simEl.textContent = out;
    }
    function captureDevice() {
      if (device === 'd' || !sel || !document.contains(sel)) return;
      const cur = sel.getAttribute('style') || ''; if (cur === selStyle) return;
      const a = styleMap(selStyle), b = styleMap(cur), changed = {}, removed = []; let sid = sel.getAttribute('data-sid');
      Object.keys(b).forEach(k => { if (a[k] !== b[k]) changed[k] = b[k]; }); Object.keys(a).forEach(k => { if (!(k in b)) removed.push(k); });
      if (!sid) { sid = 's' + Math.random().toString(36).slice(2, 8); sel.setAttribute('data-sid', sid); }
      const m = (resp[device] = resp[device] || {}); m[sid] = m[sid] || {}; Object.assign(m[sid], changed); removed.forEach(k => delete m[sid][k]);
      selStyle ? sel.setAttribute('style', selStyle) : sel.removeAttribute('style'); buildResp();
    }
    function setDevice(d) {
      stopEdit(); flush(); device = d; html.classList.remove('dev-t', 'dev-m'); if (d !== 'd') html.classList.add('dev-' + d);
      [['d', '#dvD'], ['t', '#dvT'], ['m', '#dvM']].forEach(([k, id]) => q(id).classList.toggle('on', k === d));
      buildSim(); selStyle = sel ? sel.getAttribute('style') || '' : ''; renderInsp();
      status(d === 'd' ? 'Desktop view' : (d === 't' ? 'Tablet' : 'Mobile') + ' view — style edits (size, spacing, text, layout…) apply to this device only');
    }
    const devBanner = () => device === 'd' ? '' : `<div style="margin:0 12px 10px;padding:8px 10px;border-radius:8px;background:#2a3a14;color:#c8ff54;font-size:11.5px;line-height:1.5">${device === 'm' ? '📱 Mobile' : '📟 Tablet'} mode — style changes (size, spacing, text, layout…) are saved for this device only. Animations, glass and classes apply everywhere.<br><button data-act="clearDev" style="margin-top:6px">Clear this element’s ${device === 'm' ? 'mobile' : 'tablet'} overrides</button></div>`;
    const THEMES = {
      'Lime dark (default)': { '--bg': '#08090c', '--panel': '#111318', '--panel2': '#171a21', '--line': '#2a2e38', '--text': '#f5f5f2', '--muted': '#a4a8b2', '--lime': '#c8ff54', '--blue': '#7e9cff' },
      'Green dark (store)': { '--bg': '#040805', '--panel': '#0b1510', '--panel2': '#10201a', '--line': '#1e3a2a', '--text': '#f2f7f3', '--muted': '#9db3a5', '--lime': '#5ee08a', '--blue': '#3fbf7f' },
      'Midnight blue': { '--bg': '#070b14', '--panel': '#0f1626', '--panel2': '#151d33', '--line': '#243050', '--text': '#eef2ff', '--muted': '#9aa6c6', '--lime': '#6ea8ff', '--blue': '#a78bfa' },
      'Purple dark': { '--bg': '#0b0711', '--panel': '#150e20', '--panel2': '#1d1430', '--line': '#33224d', '--text': '#f6f1ff', '--muted': '#b2a3cc', '--lime': '#c084fc', '--blue': '#f472b6' },
      'Light': { '--bg': '#f6f6f2', '--panel': '#ffffff', '--panel2': '#f0f0ea', '--line': '#dcdcd2', '--text': '#14161a', '--muted': '#5d626d', '--lime': '#0a7a3d', '--blue': '#2f5bea' }
    };
    function applyTheme(k, m) { const t = THEMES[k]; if (!t) return; Object.entries(t).forEach(([v, c]) => html.style.setProperty(v, c)); $$('[data-v]', m).forEach(i => { if (t[i.dataset.v]) i.value = t[i.dataset.v]; }); commit(); toast('Theme applied: ' + k); }

    /* ---------------- layers ---------------- */
    const openSet = new WeakSet(); let layNodes = [], layT = null;
    function kids(n) { return [...n.children].filter(c => !c.matches('script,style,link,meta,noscript') && !c.closest('[data-studio]')).slice(0, 80); }
    function renderLayers() {
      const P = q('#sLayPane'); layNodes = []; let out = '';
      const roots = ['nav', 'main', 'footer'].map(s => $(s)).filter(Boolean); roots.forEach(r => openSet.add(r));
      for (let a = sel; a; a = a.parentElement) openSet.add(a);
      const walk = (n, d) => {
        const k = kids(n), i = layNodes.push(n) - 1, own = [...n.childNodes].filter(c => c.nodeType === 3).map(c => c.textContent).join('').trim().slice(0, 22);
        out += `<div class="ly ${n === sel ? 'on' : ''}" style="padding-left:${d * 12 + 4}px" data-n="${i}"><i class="cr">${k.length ? (openSet.has(n) ? '▾' : '▸') : '·'}</i><span>${esc(lbl(n))}${own ? ' <small style="opacity:.55">“' + esc(own) + '”</small>' : ''}</span><em><b data-a="up">↑</b><b data-a="down">↓</b><b data-a="dup">⧉</b><b data-a="del">×</b></em></div>`;
        if (openSet.has(n) && d < 9) k.forEach(c => walk(c, d + 1));
      };
      roots.forEach(r => walk(r, 0)); P.innerHTML = out;
    }
    function markLayers() { renderLayers(); const on = $('.ly.on', q('#sLayPane')); on && on.scrollIntoView({ block: 'nearest' }); }
    q('#sLayPane').addEventListener('click', e => {
      const row = e.target.closest('.ly'); if (!row) return; const n = layNodes[+row.dataset.n]; if (!n) return;
      const b = e.target.closest('b');
      if (b) { select(n); ACT[b.dataset.a](); renderLayers(); return; }
      if (e.target.closest('.cr')) { openSet.has(n) ? openSet.delete(n) : openSet.add(n); renderLayers(); return; }
      select(n); n.scrollIntoView({ block: 'center', behavior: 'smooth' });
    });

    /* ---------------- add blocks ---------------- */
    const H2 = 'font-size:clamp(30px,4.5vw,56px);letter-spacing:-.06em;line-height:1;margin:0 0 14px';
    const secW = (inner, extra = '') => `<section style="padding:80px 0;${extra}"><div class="wrap">${inner}</div></section>`;
    const ytEmbed = u => { const m = u.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/); return m ? 'https://www.youtube.com/embed/' + m[1] : null; };
    const NOSC = '<' + '/script>';
    const codeInner = (h, c, j) => h + (c ? `<style data-cb>${c}</style>` : '') + (j ? `<script data-cb>${j}${NOSC}` : '');
    const codeBlock = (h, c, j) => `<div class="cb" data-code="1">${codeInner(h, c, j)}</div>`;
    function parseCode(el) {
      const k = el.cloneNode(true), css = $$('style[data-cb]', k).map(s => s.textContent).join('\n'), js = $$('script[data-cb]', k).map(s => s.textContent).join('\n');
      $$('style[data-cb],script[data-cb]', k).forEach(n => n.remove()); return { h: k.innerHTML.trim(), c: css, j: js };
    }
    const tblCard = (n, p, items, hot) => `<div style="padding:28px;border-radius:14px;border:1px solid ${hot ? 'var(--lime)' : 'var(--line)'};background:var(--panel)"><div class="mono" style="color:var(--lime)">${n}</div><div style="font-size:42px;font-weight:800;letter-spacing:-.05em;margin:8px 0">${p}</div><ul style="color:var(--muted);padding-left:18px;margin:0 0 18px">${items.map(i => `<li>${i}</li>`).join('')}</ul><a class="btn${hot ? '' : ' alt'}" href="https://wa.me/201022761049" target="_blank" rel="noreferrer">Get started ↗</a></div>`;
    const SNIPPETS = [
      { id: 'annbar', cat: 'Store style', name: 'Announcement bar (top, closable)', fixed: true, h: `<div class="ann-bar"><span><b>خصم 50% على كل البلاجينز</b> <i>•</i> والخمسة مع بعض بـ 2,798 بدل 4,492</span><button type="button" class="ann-x" aria-label="Close">×</button></div>`, c: `.ann-bar{position:fixed;top:var(--stop,0px);left:var(--sl,0px);right:var(--sr,0px);z-index:90;background:linear-gradient(90deg,#0c2416,#12341f);color:#fff;text-align:center;padding:11px 46px;font:600 14px/1.4 Manrope,Cairo,sans-serif;border-bottom:1px solid rgba(120,255,160,.2)}.ann-bar i{opacity:.5;margin:0 6px;font-style:normal}.ann-x{position:absolute;left:12px;top:50%;transform:translateY(-50%);border:0;background:transparent;color:#fff;font-size:22px;cursor:pointer;opacity:.7}body.ann-on{padding-top:var(--ann-h,0px)}body.ann-on nav{top:var(--ann-h,0px)}`, j: `var b=document.querySelector('.ann-bar');function s(){document.body.style.setProperty('--ann-h',(b.style.display==='none'?0:b.offsetHeight)+'px')}document.body.classList.add('ann-on');s();addEventListener('resize',s);b.querySelector('.ann-x').onclick=function(){b.style.display='none';s()};` },
      { id: 'pillnav', cat: 'Store style', name: 'Floating pill menu (icons)', fixed: true, h: `<div class="pillnav" role="navigation"><a href="#top" class="on" aria-label="Home">🏠</a><a href="#work" aria-label="Store">🛍</a><a href="#faq" aria-label="FAQ">❓</a><span class="pn-logo">✕</span><a href="#" aria-label="Language">EN</a><a href="https://wa.me/201022761049" target="_blank" rel="noreferrer" aria-label="WhatsApp">💬</a></div>`, c: `.pillnav{position:fixed;top:calc(var(--stop,0px) + 14px);left:calc(50% + (var(--sl,0px) - var(--sr,0px))/2);transform:translateX(-50%);z-index:85;display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:999px;background:rgba(12,24,17,.78);border:1px solid rgba(120,255,160,.16);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);box-shadow:0 12px 40px rgba(0,0,0,.4);max-width:calc(100% - 20px)}.pillnav a,.pn-logo{min-width:48px;height:48px;border-radius:16px;display:grid;place-items:center;background:rgba(255,255,255,.07);color:#fff;text-decoration:none;font:700 14px Manrope,sans-serif;padding:0 10px}.pillnav a.on{border:1px solid rgba(120,255,160,.55);background:rgba(60,200,100,.18)}.pn-logo{background:transparent;color:#5ee08a;font-size:30px;font-weight:800}@media(max-width:520px){.pillnav a,.pn-logo{min-width:42px;height:42px}}`, j: '' },
      { id: 'promo', cat: 'Store style', name: 'Floating promo card (bottom, closable)', fixed: true, h: `<div class="promo"><div class="promo-b"><b>خصم 50% على كل البلاجينز</b><span>والسعر مرة واحدة من غير اشتراك.</span><div class="promo-a"><a class="btn" href="#work">اختار البلاجين</a><a class="promo-l" href="#work">شوف البلاجينز</a></div></div><button class="promo-x" type="button" aria-label="Close">×</button></div>`, c: `.promo{position:fixed;left:calc(12px + var(--sl,0px));right:calc(12px + var(--sr,0px));bottom:12px;z-index:80;max-width:560px;margin:0 auto;display:flex;gap:12px;align-items:flex-start;padding:18px 20px;border-radius:24px;background:linear-gradient(135deg,rgba(22,60,38,.94),rgba(8,20,13,.96));border:1px solid rgba(120,255,160,.22);box-shadow:0 18px 50px rgba(0,0,0,.5);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);direction:rtl;font-family:Cairo,Manrope,sans-serif}.promo-x{flex:none;width:42px;height:42px;border-radius:50%;border:1px solid rgba(255,255,255,.2);background:transparent;color:#fff;font-size:20px;cursor:pointer}.promo-b{flex:1;text-align:right}.promo-b b{display:block;font-size:22px;color:#fff;letter-spacing:-.02em}.promo-b span{display:block;color:#a9bdb0;margin:4px 0 12px}.promo-a{display:flex;gap:16px;align-items:center;flex-wrap:wrap}.promo-l{color:#cfe9d8;text-decoration:underline;font-size:15px}`, j: `var p=document.querySelector('.promo');p.querySelector('.promo-x').onclick=function(){p.style.display='none'};` },
      { id: 'scta', cat: 'Store style', name: 'Sticky bottom buy bar', fixed: true, h: `<div class="scta"><span>البلاجينز من <b>500 ج.م</b></span><a class="btn" href="#work">اختار</a></div>`, c: `.scta{position:fixed;left:calc(12px + var(--sl,0px));right:calc(12px + var(--sr,0px));bottom:12px;z-index:75;max-width:560px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px 10px 22px;border-radius:999px;background:rgba(6,18,11,.92);border:1px solid rgba(120,255,160,.3);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);direction:rtl;font:600 16px Cairo,Manrope,sans-serif;color:#fff;transition:.3s}.scta b{font-size:19px}.scta.hid{opacity:0;transform:translateY(30px);pointer-events:none}`, j: `var b=document.querySelector('.scta');b.classList.add('hid');addEventListener('scroll',function(){b.classList.toggle('hid',scrollY<500)},{passive:true});` },
      { id: 'heroglow', cat: 'Store style', name: 'Hero — green glow + pill buttons', h: `<div class="hg" dir="rtl"><div class="hg-tag">X PLUGINS</div><h1>بطّل تعيد نفس الشغل <span>في كل فيديو.</span></h1><p>5 بلاجينز لأفتر إفكتس وبريمير. بتدفع مرة واحدة، من غير اشتراك.</p><a class="btn hg-b1" href="#work">اختار البلاجينز بتاعك · من 500 ج.م</a><a class="btn hg-b2" href="#work">شوف البلاجينز</a></div>`, c: `.hg{position:relative;overflow:hidden;border-radius:28px;padding:64px 20px;text-align:center;font-family:Cairo,Manrope,sans-serif;background:radial-gradient(700px 420px at 75% 0%,rgba(70,220,110,.6),transparent 62%),radial-gradient(600px 400px at 10% 100%,rgba(30,140,70,.5),transparent 60%),#030804;color:#fff}.hg-tag{font:800 22px Manrope,sans-serif;letter-spacing:-.02em;margin-bottom:26px}.hg h1{font-size:clamp(40px,8vw,92px);line-height:1.15;margin:0 0 22px;letter-spacing:-.03em}.hg h1 span{color:#6ee7a0}.hg p{color:#c5d6cb;font-size:clamp(17px,2.4vw,22px);max-width:560px;margin:0 auto 34px}.hg .btn{display:flex;justify-content:center;max-width:520px;margin:0 auto 14px;padding:22px 26px;font-size:19px;border-radius:999px}.hg-b1{background:linear-gradient(180deg,rgba(80,170,110,.6),rgba(30,80,50,.75));color:#fff;border:1px solid rgba(120,255,160,.55)}.hg-b2{background:rgba(0,0,0,.35);color:#fff;border:1px solid rgba(255,255,255,.18)}`, j: '' },
      { id: 'pricecard', cat: 'Store style', name: 'Price card (badge + old price + list)', h: `<div class="pc" dir="rtl"><span class="pc-badge">الأوفر</span><h3>الباقة الكاملة</h3><div class="pc-price"><strong>2,798</strong><span>ج.م</span><s>4,492</s></div><div class="pc-save">وفّر 1,694 ج.م</div><ul class="pc-list"><li><span class="pc-ico">✕</span><b>Caption X</b><em>Premiere Pro + After Effects</em></li><li><span class="pc-ico">✕</span><b>Comp X</b><em>After Effects</em></li><li><span class="pc-ico">✕</span><b>SaaS X</b><em>After Effects</em></li><li><span class="pc-ico">✕</span><b>Shift X</b><em>After Effects</em></li><li><span class="pc-ico">✕</span><b>Search X</b><em>Premiere Pro</em></li></ul><a class="btn pc-btn" href="https://wa.me/201022761049">اشتري الباقة الكاملة</a></div>`, c: `.pc{position:relative;max-width:520px;margin:auto;padding:30px 26px;border-radius:32px;font-family:Cairo,Manrope,sans-serif;background:linear-gradient(160deg,rgba(40,90,58,.75),rgba(10,28,18,.95));border:1px solid rgba(120,255,160,.35);box-shadow:0 30px 80px rgba(0,0,0,.45);color:#fff}.pc-badge{position:absolute;top:-18px;right:22px;background:#6ee7a0;color:#052e16;border-radius:999px;padding:8px 20px;font-weight:800}.pc h3{margin:0 0 10px;font-size:30px}.pc-price{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap}.pc-price strong{font-size:68px;letter-spacing:-.05em;line-height:1}.pc-price span{font-size:20px;color:#cfe9d8}.pc-price s{color:#9db3a5;font-size:22px}.pc-save{color:#6ee7a0;font-weight:700;margin:6px 0 20px}.pc-list{list-style:none;margin:0 0 22px;padding:0;display:grid;gap:14px}.pc-list li{display:flex;align-items:center;gap:14px}.pc-ico{width:50px;height:50px;border-radius:14px;background:#06110b;border:1px solid rgba(120,255,160,.25);display:grid;place-items:center;color:#6ee7a0;font-weight:800;flex:none}.pc-list b{font-size:20px}.pc-list em{margin-inline-start:auto;font-style:normal;color:#a9bdb0;font-size:15px;direction:ltr;text-align:left}.pc-btn{display:flex;justify-content:center;width:100%;padding:20px;font-size:18px;border-radius:999px;background:linear-gradient(180deg,rgba(80,170,110,.55),rgba(30,80,50,.7));color:#fff;border:1px solid rgba(120,255,160,.5)}@media(max-width:520px){.pc-price strong{font-size:54px}.pc-list em{font-size:13px}}`, j: '' },
      { id: 'faqx', cat: 'Store style', name: 'FAQ — rounded dark accordion', h: `<div class="faqx" dir="rtl"><h2>أسئلة بتتسأل كتير</h2><p class="faqx-s">ملقيتش اللي بتدوّر عليه؟ ابعتلنا على واتساب وهنرد عليك.</p><details><summary>أدفع إزاي؟</summary><p>اكتب الإجابة هنا.</p></details><details><summary>كل بلاجين بيعمل إيه؟ ومحتاج أنهي واحد؟</summary><p>اكتب الإجابة هنا.</p></details><details><summary>هستلم البلاجين إزاي؟</summary><p>اكتب الإجابة هنا.</p></details><details><summary>بيشتغل على ويندوز وماك؟</summary><p>اكتب الإجابة هنا.</p></details></div>`, c: `.faqx{font-family:Cairo,Manrope,sans-serif;max-width:760px;margin:auto}.faqx h2{font-size:clamp(34px,6vw,56px);margin:0 0 12px;letter-spacing:-.03em}.faqx-s{color:#a9bdb0;font-size:18px;margin:0 0 32px}.faqx details{background:#070d09;border:1px solid rgba(255,255,255,.07);border-radius:28px;padding:26px 28px;margin:0 0 16px}.faqx summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:20px;font-weight:700}.faqx summary::-webkit-details-marker{display:none}.faqx summary:after{content:"⌄";font-size:22px;color:#8fa797;transition:.25s}.faqx details[open] summary:after{transform:rotate(180deg)}.faqx details p{margin:14px 0 0;color:#a9bdb0}`, j: '' },
      { id: 'wa', name: 'WhatsApp floating button', fixed: true, h: `<a class="wa-fab" href="https://wa.me/201022761049" target="_blank" rel="noreferrer" aria-label="WhatsApp">💬</a>`, c: `.wa-fab{position:fixed;right:calc(20px + var(--sr,0px));bottom:20px;z-index:60;width:58px;height:58px;border-radius:50%;background:#25d366;color:#fff;display:grid;place-items:center;font-size:28px;text-decoration:none;box-shadow:0 10px 30px rgba(0,0,0,.35);animation:waP 2.4s ease-in-out infinite}@keyframes waP{50%{transform:scale(1.08)}}`, j: '' },
      { id: 'progress', name: 'Scroll progress bar', fixed: true, h: `<div class="sp-bar"><i></i></div>`, c: `.sp-bar{position:fixed;top:var(--stop,0px);left:0;right:0;height:3px;z-index:70}.sp-bar i{display:block;height:100%;width:0;background:var(--lime,#c8ff54)}`, j: `var b=document.querySelector('.sp-bar i');function u(){var h=document.documentElement,m=h.scrollHeight-h.clientHeight;b.style.width=(m>0?h.scrollTop/m*100:0)+'%'}addEventListener('scroll',u,{passive:true});u();` },
      { id: 'totop', name: 'Back-to-top button', fixed: true, h: `<button class="totop" type="button" aria-label="Back to top">↑</button>`, c: `.totop{position:fixed;left:calc(20px + var(--sl,0px));bottom:20px;z-index:60;width:46px;height:46px;border-radius:50%;border:1px solid var(--line,#2a2e38);background:var(--panel,#111318);color:var(--lime,#c8ff54);font-size:20px;cursor:pointer;opacity:0;pointer-events:none;transition:.3s}.totop.show{opacity:1;pointer-events:auto}`, j: `var b=document.querySelector('.totop');addEventListener('scroll',function(){b.classList.toggle('show',scrollY>500)},{passive:true});b.onclick=function(){scrollTo({top:0,behavior:'smooth'})};` },
      { id: 'glow', name: 'Cursor glow (desktop)', fixed: true, h: `<div class="cur-glow"></div>`, c: `.cur-glow{position:fixed;left:0;top:0;width:360px;height:360px;margin:-180px 0 0 -180px;border-radius:50%;background:radial-gradient(circle,rgba(200,255,84,.16),transparent 65%);pointer-events:none;z-index:5;transition:transform .12s ease-out}@media(hover:none){.cur-glow{display:none}}`, j: `var g=document.querySelector('.cur-glow');addEventListener('mousemove',function(e){g.style.transform='translate('+e.clientX+'px,'+e.clientY+'px)'});` },
      { id: 'typing', name: 'Typing headline', h: `<h2 class="typing" data-words="Media Buyer|Meta Ads Expert|E-commerce Growth" style="font-size:clamp(34px,6vw,76px);letter-spacing:-.06em;margin:0;line-height:1">I am a <span class="tw" style="color:var(--lime)">Media Buyer</span><span class="caret">|</span></h2>`, c: `.typing .caret{animation:cbk 1s steps(1) infinite}@keyframes cbk{50%{opacity:0}}`, j: `document.querySelectorAll('.typing').forEach(function(el){var t=el.querySelector('.tw'),w=el.dataset.words.split('|'),i=0,k=0,d=false;function s(){var x=w[i];if(!d){k++;t.textContent=x.slice(0,k);if(k===x.length){d=true;return setTimeout(s,1400)}}else{k--;t.textContent=x.slice(0,k);if(k===0){d=false;i=(i+1)%w.length}}setTimeout(s,d?45:85)}s()});` },
      { id: 'counters', name: 'Count-up numbers', h: `<div class="cnt-grid"><div class="cnt-i"><strong data-to="12.1" data-suf="x">12.1x</strong><span>ROAS</span></div><div class="cnt-i"><strong data-to="25" data-suf="+">25+</strong><span>Purchases</span></div><div class="cnt-i"><strong data-to="588" data-suf="">588</strong><span>Conversations</span></div></div>`, c: `.cnt-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px}.cnt-i{padding:26px;border:1px solid var(--line,#2a2e38);background:var(--panel,#111318);border-radius:12px}.cnt-i strong{display:block;font-size:48px;letter-spacing:-.06em;color:var(--lime,#c8ff54);line-height:1}.cnt-i span{color:var(--muted,#a4a8b2);font-size:13px}`, j: `var io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;io.unobserve(e.target);var el=e.target,to=parseFloat(el.dataset.to),suf=el.dataset.suf||'',dec=(String(el.dataset.to).split('.')[1]||'').length,t0=performance.now();(function f(n){var k=Math.min(1,(n-t0)/1200);el.textContent=(to*(1-Math.pow(1-k,3))).toFixed(dec)+suf;if(k<1)requestAnimationFrame(f)})(t0)})},{threshold:.5});document.querySelectorAll('.cnt-i strong').forEach(function(x){io.observe(x)});` },
      { id: 'countdown', name: 'Countdown timer', h: `<div class="cd" data-date="2027-01-01T00:00:00"><div class="cd-b"><strong data-u="d">00</strong><span>Days</span></div><div class="cd-b"><strong data-u="h">00</strong><span>Hours</span></div><div class="cd-b"><strong data-u="m">00</strong><span>Minutes</span></div><div class="cd-b"><strong data-u="s">00</strong><span>Seconds</span></div></div>`, c: `.cd{display:flex;gap:14px;flex-wrap:wrap}.cd-b{min-width:92px;text-align:center;padding:18px;border:1px solid var(--line,#2a2e38);background:var(--panel,#111318);border-radius:12px}.cd-b strong{display:block;font-size:40px;letter-spacing:-.05em;color:var(--lime,#c8ff54);line-height:1}.cd-b span{font-size:12px;color:var(--muted,#a4a8b2);text-transform:uppercase}`, j: `document.querySelectorAll('.cd').forEach(function(c){var T=new Date(c.dataset.date).getTime();function u(){var s=Math.max(0,Math.floor((T-Date.now())/1000)),v={d:Math.floor(s/86400),h:Math.floor(s%86400/3600),m:Math.floor(s%3600/60),s:s%60};for(var k in v)c.querySelector('[data-u='+k+']').textContent=String(v[k]).padStart(2,'0')}u();setInterval(u,1000)});` },
      { id: 'ba', name: 'Before / After slider', h: `<div class="ba"><img src="assets/image-7.jpg" alt="After"><div class="ba-top"><img src="assets/image-6.jpg" alt="Before"></div><input class="ba-r" type="range" min="0" max="100" value="50" aria-label="Compare"></div>`, c: `.ba{position:relative;max-width:760px;margin:auto;border-radius:14px;overflow:hidden}.ba img{width:100%;display:block}.ba-top{position:absolute;inset:0;clip-path:inset(0 50% 0 0)}.ba-top img{height:100%;object-fit:cover}.ba-r{position:absolute;left:0;right:0;bottom:12px;width:70%;margin:auto;accent-color:#c8ff54}.ba:after{content:'';position:absolute;top:0;bottom:0;left:var(--p,50%);width:2px;background:#c8ff54;pointer-events:none}`, j: `document.querySelectorAll('.ba').forEach(function(b){var t=b.querySelector('.ba-top'),r=b.querySelector('.ba-r');function u(){t.style.clipPath='inset(0 '+(100-r.value)+'% 0 0)';b.style.setProperty('--p',r.value+'%')}r.oninput=u;u()});` },
      { id: 'tabs', name: 'Tabs', h: `<div class="tabs2"><div class="tabs2-h"><button type="button" class="on" data-t="1">Meta Ads</button><button type="button" data-t="2">Tracking</button><button type="button" data-t="3">E-commerce</button></div><div class="tabs2-p on" data-t="1">Meta Ads content…</div><div class="tabs2-p" data-t="2">Tracking content…</div><div class="tabs2-p" data-t="3">E-commerce content…</div></div>`, c: `.tabs2-h{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px}.tabs2-h button{border:1px solid var(--line,#2a2e38);background:transparent;color:var(--muted,#a4a8b2);border-radius:99px;padding:9px 16px;font:600 14px Manrope,sans-serif;cursor:pointer}.tabs2-h button.on{border-color:var(--lime,#c8ff54);color:var(--lime,#c8ff54)}.tabs2-p{display:none}.tabs2-p.on{display:block}`, j: `document.querySelectorAll('.tabs2').forEach(function(w){w.querySelectorAll('.tabs2-h button').forEach(function(b){b.onclick=function(){w.querySelectorAll('.tabs2-h button,.tabs2-p').forEach(function(x){x.classList.toggle('on',x.dataset.t===b.dataset.t)})}})});` },
      { id: 'pricing', name: 'Pricing cards', h: `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px">${tblCard('Starter', '$199', ['1 campaign', 'Audience research', 'Weekly report'])}${tblCard('Growth', '$399', ['3 campaigns', 'Tracking setup', 'Optimization', 'Weekly call'], 1)}${tblCard('Scale', '$799', ['Full account', 'Creative testing', 'Daily optimization'])}</div>`, c: '', j: '' },
      { id: 'testi', name: 'Testimonials', h: `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px">${[1, 2, 3].map(i => `<blockquote style="margin:0;padding:24px;border:1px solid var(--line);background:var(--panel);border-radius:14px"><p style="margin:0 0 14px;font-size:16px;font-style:italic">“Client feedback goes here.”</p><cite style="font-style:normal;color:var(--muted);font-size:13px">— Client ${i}</cite></blockquote>`).join('')}</div>`, c: '', j: '' }
    ];
    function galleryHtml(mode, fit, label, srcs) {
      const im = srcs.map(s => `<img data-lb src="${s}" alt="">`).join(''), fc = fit === 'contain' ? ' contain' : '';
      if (mode === 'button') return `<div class="gal gal-btn" data-lbgroup><button type="button" class="btn alt" data-lb-open>🖼 ${esc(label)} (${srcs.length})</button><div class="gal-hidden" hidden>${im}</div></div>`;
      return `<div class="gal gal-${mode}${fc}" data-lbgroup>${im}</div>`;
    }
    function galleryEditor() {
      modal('Gallery — choose how the images are shown', [
        { label: 'Display style', type: 'select', opts: ['Grid — click to zoom', 'Slider — swipe', 'Stacked — full images', 'Button — “View images” opens a gallery'], value: 'Grid — click to zoom' },
        { label: 'Image fit', type: 'select', opts: ['contain — whole image, no crop', 'cover — fills the box (may crop)'], value: 'contain — whole image, no crop' },
        { label: 'Button text (button style)', value: 'عرض الصور' }
      ], async ([m, f, l]) => {
        const mode = m.startsWith('Slider') ? 'slider' : m.startsWith('Stacked') ? 'stack' : m.startsWith('Button') ? 'button' : 'grid';
        const fs = await pickFile('image/*', true); if (!fs.length) return;
        const srcs = []; for (const x of fs) { const d = await toData(x); if (d) srcs.push(d); }
        if (srcs.length) insertNode(galleryHtml(mode, f.startsWith('contain') ? 'contain' : 'cover', l || 'عرض الصور', srcs), 'el');
      }, 'Choose images…');
    }
    function insertSnippet(s) {
      const inner = codeBlock(s.h, s.c, s.j);
      if (s.fixed) { const t = document.createElement('template'); t.innerHTML = inner; const n = t.content.firstElementChild; $('main').append(n); commit(); select(n); toast('Added — floating element, shown on the published page'); return n; }
      return insertNode(secW(inner), 'sec');
    }
    function codeEditor(el) {
      const cur = el ? parseCode(el) : { h: '<div class="glass glass-pad"><h3>Hello</h3><p>Replace this with your code.</p></div>', c: '', j: '' };
      const m = document.createElement('div'); m.className = 'sm'; m.setAttribute('data-studio', '');
      m.innerHTML = `<div class="smb" style="width:min(980px,98vw)"><h3>💻 Code section — HTML / CSS / JS</h3><div style="color:#9aa0b0;margin-bottom:6px">Ask Claude for any section (“اعمل لي قسم …”), then paste the code here. JavaScript runs on the published page and in Live preview, not on the editing canvas.</div>
<label>Start from a ready snippet<select id="cdS"><option value="">— choose —</option>${SNIPPETS.map((s, i) => `<option value="${i}">${esc(s.name)}</option>`).join('')}</select></label>
<div class="row"><label>HTML<textarea id="cdH" rows="9"></textarea></label><label>CSS<textarea id="cdC" rows="9"></textarea></label></div>
<label>JavaScript<textarea id="cdJ" rows="6"></textarea></label>
<div class="sma"><button id="cdP">▶ Live preview</button><button data-x>Cancel</button><button class="primary" id="cdOk">${el ? 'Save code' : 'Insert'}</button></div>
<iframe id="cdF" style="display:none;width:100%;height:300px;border:1px solid #2f3440;border-radius:8px;background:#fff;margin-top:10px"></iframe></div>`;
      rootEl.appendChild(m); const g = s => $(s, m); g('#cdH').value = cur.h; g('#cdC').value = cur.c; g('#cdJ').value = cur.j;
      g('#cdS').onchange = e => { const s = SNIPPETS[e.target.value]; if (!s) return; g('#cdH').value = s.h; g('#cdC').value = s.c; g('#cdJ').value = s.j; };
      g('#cdP').onclick = () => {
        const gs = getComputedStyle(html), vars = ['--bg', '--panel', '--text', '--muted', '--lime', '--line', '--blue'].map(v => v + ':' + gs.getPropertyValue(v)).join(';'), f = g('#cdF'); f.style.display = 'block';
        f.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;800&display=swap" rel="stylesheet"><style>:root{${vars}}body{margin:0;padding:24px;background:var(--bg);color:var(--text);font:16px/1.6 Manrope,sans-serif}*{box-sizing:border-box}.btn{display:inline-flex;padding:12px 18px;border-radius:99px;background:var(--lime);color:#10130b;font-weight:800;text-decoration:none}.btn.alt{background:transparent;color:var(--text);border:1px solid var(--line)}.mono{font:500 12px 'DM Mono',monospace;text-transform:uppercase;letter-spacing:.08em}</style><style>${g('#cdC').value}</style></head><body>${g('#cdH').value}<script>${g('#cdJ').value}${NOSC}</body></html>`;
      };
      m.querySelector('[data-x]').onclick = () => m.remove();
      g('#cdOk').onclick = () => { const h = g('#cdH').value, c = g('#cdC').value, j = g('#cdJ').value; m.remove(); if (el) { el.innerHTML = codeInner(h, c, j); commit(); renderInsp(); } else if (h.trim() || c.trim() || j.trim()) insertNode(codeBlock(h, c, j), 'el'); };
    }
    const getHeadCode = () => $$('[data-hc]', document.head).map(n => n.outerHTML.replace(/\sdata-hc="[^"]*"/, '')).join('\n');
    const getPageJs = () => { const s = $('#studio-js'); return s ? s.textContent : ''; };
    function setPageCode(hc, js) {
      $$('[data-hc]', document.head).forEach(n => n.remove());
      if (hc.trim()) { const t = document.createElement('template'); t.innerHTML = hc; [...t.content.children].forEach(n => { n.setAttribute('data-hc', '1'); document.head.appendChild(n); }); }
      const old = $('#studio-js'); if (old) old.remove();
      if (js.trim()) { const t = document.createElement('template'); t.innerHTML = '<script id="studio-js">' + js + NOSC; body.appendChild(t.content.firstElementChild); }
      dirty = true;
    }
    let pageCodeDirty = false;
    const BLOCKS = [
      ['Text', 'heading', 'Heading', 'el', () => `<h2 style="${H2}">New heading</h2>`],
      ['Text', 'text', 'Paragraph', 'el', () => `<p style="color:var(--muted);max-width:620px;margin:0 0 16px">Write your text here. Double-click to edit.</p>`],
      ['Text', 'label', 'Small label', 'el', () => `<div class="mono" style="color:var(--lime);margin-bottom:10px">Small label</div>`],
      ['Text', 'quote', 'Quote', 'el', () => `<blockquote style="margin:0;padding:18px 22px;border-left:3px solid var(--lime);background:rgba(255,255,255,.04);font-size:18px;font-style:italic">“Client testimonial goes here.”<cite style="display:block;margin-top:8px;font-size:13px;color:var(--muted);font-style:normal">— Client name</cite></blockquote>`],
      ['Buttons', 'btn', 'Button (filled)', 'el', () => `<a class="btn" href="#">Button ↗</a>`],
      ['Buttons', 'btn2', 'Button (outline)', 'el', () => `<a class="btn alt" href="#">Button ↗</a>`],
      ['Buttons', 'social', 'Social row', 'el', () => `<div style="display:flex;gap:10px;flex-wrap:wrap">${[['WhatsApp', 'https://wa.me/201022761049'], ['Facebook', 'https://facebook.com/'], ['Instagram', 'https://instagram.com/'], ['TikTok', 'https://tiktok.com/'], ['YouTube', 'https://youtube.com/']].map(([n, u]) => `<a class="btn alt" href="${u}" target="_blank" rel="noreferrer">${n} ↗</a>`).join('')}</div>`],
      ['Layout', 'cols2', '2 columns', 'el', () => `<div style="display:flex;gap:16px;flex-wrap:wrap">${[1, 2].map(i => `<div style="flex:1;min-width:240px;padding:22px;background:var(--panel);border:1px solid var(--line);border-radius:12px"><h3 style="margin:0 0 8px">Column ${i}</h3><p style="margin:0;color:var(--muted)">Content…</p></div>`).join('')}</div>`],
      ['Layout', 'cols3', '3 columns grid', 'el', () => `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px">${[1, 2, 3].map(i => `<div style="padding:22px;background:var(--panel);border:1px solid var(--line);border-radius:12px"><h3 style="margin:0 0 8px">Card ${i}</h3><p style="margin:0;color:var(--muted)">Content…</p></div>`).join('')}</div>`],
      ['Layout', 'card', 'Card', 'el', () => `<div style="padding:26px;background:var(--panel);border:1px solid var(--line);border-radius:12px"><h3 style="margin:0 0 8px">Card title</h3><p style="margin:0;color:var(--muted)">Card text…</p></div>`],
      ['Layout', 'glass', 'Glass card', 'el', () => `<div class="glass glass-pad" data-anim="reveal-up"><h3>Glass card</h3><p>Frosted glass card. Use the Effects panel to animate it.</p></div>`],
      ['Layout', 'spacer', 'Spacer', 'el', () => `<div style="height:60px"></div>`],
      ['Layout', 'divider', 'Divider line', 'el', () => `<hr style="border:0;border-top:1px solid var(--line);margin:24px 0">`],
      ['Sections', 'blank', 'Blank section', 'sec', () => secW(`<h2 style="${H2}">Section title</h2><p style="color:var(--muted);max-width:560px;margin:0">Describe this section.</p>`)],
      ['Sections', 'glasssec', 'Glass cards section', 'sec', () => secW(`<div class="plus-stage"><span class="blob a"></span><span class="blob b"></span><div class="plus-grid" style="position:relative">${[1, 2, 3].map(i => `<div class="glass glass-pad" data-anim="reveal-up" style="--dl:${(i - 1) * .15}s"><h3>Glass card ${i}</h3><p>Select me to change blur, animation and colors.</p></div>`).join('')}</div></div>`)],
      ['Sections', 'marquee', 'Marquee strip', 'sec', () => `<section style="padding:0;border-top:0"><div class="mq">${mqInner('Meta Ads | 12.1x ROAS | E-commerce | Tracking & Analytics | Growth')}</div></section>`],
      ['Sections', 'stats', 'Stats numbers', 'sec', () => secW(`<div class="plus-stats"><div class="plus-stat" data-anim="reveal-up"><strong>12.1x</strong><span>ROAS</span></div><div class="plus-stat" data-anim="reveal-up" style="--dl:.12s"><strong>25</strong><span>Website purchases</span></div><div class="plus-stat" data-anim="reveal-up" style="--dl:.24s"><strong>588</strong><span>Conversations</span></div></div>`, 'padding:60px 0')],
      ['Sections', 'cta', 'Call to action', 'sec', () => secW(`<div style="background:var(--lime);color:#10130b;padding:50px;border-radius:14px;display:flex;justify-content:space-between;align-items:center;gap:20px;flex-wrap:wrap"><h2 style="${H2};margin:0;max-width:600px">Ready to grow?</h2><a class="btn" style="background:#10130b;color:var(--lime)" href="#">Contact me ↗</a></div>`)],
      ['Sections', 'faq', 'FAQ', 'sec', () => secW(`<h2 style="${H2}">FAQ</h2><div style="display:grid;gap:10px">${[1, 2, 3].map(i => `<details open style="border:1px solid var(--line);background:var(--panel);border-radius:10px;padding:16px 18px"><summary style="cursor:pointer;font-weight:700">Question ${i}?</summary><p style="color:var(--muted);margin:10px 0 0">Answer…</p></details>`).join('')}</div>`)],
      ['Sections', 'shapes', 'Animated shapes', 'sec', () => secW(`<div class="plus-shapes"><div class="shape circle" data-anim="float"></div><div class="shape ring" data-anim="spin"></div><div class="shape blob" data-anim="pulse"></div><div class="shape square" data-anim="float" style="--dl:.4s"></div><div class="shape tri" data-anim="float"></div><div class="shape bar" data-anim="shimmer"></div></div>`, 'padding:40px 0')],
      ['Media', 'img', 'Image (upload)', 'run', async () => { const fs = await pickFile('image/*', true); for (const f of fs) { const d = await toData(f); if (d) insertNode(`<img src="${d}" alt="" style="width:min(100%,560px);height:auto;border-radius:12px;display:block" data-anim="reveal-up">`, 'el'); } }],
      ['Media', 'imgurl', 'Image (URL)', 'run', () => modal('Image URL', [{ label: 'URL or assets/image-9.jpg', value: '' }], ([u]) => u && insertNode(`<img src="${esc(u)}" alt="" style="width:min(100%,560px);height:auto;border-radius:12px;display:block">`, 'el'))],
      ['Media', 'video', 'Video', 'run', () => modal('Video', [{ label: 'YouTube / Vimeo / .mp4 link', value: '' }], ([u]) => { if (!u) return; const y = ytEmbed(u), v = (u.match(/vimeo\.com\/(\d+)/) || [])[1]; const e = y || (v ? 'https://player.vimeo.com/video/' + v : ''); insertNode(e ? `<iframe src="${e}" allowfullscreen loading="lazy" style="width:100%;aspect-ratio:16/9;border:0;border-radius:12px;background:#000;display:block"></iframe>` : `<video controls preload="metadata" src="${esc(u)}" style="width:min(100%,560px);height:auto;border-radius:12px;display:block"></video>`, 'el'); })],
      ['Media', 'embed', 'Embed (map…)', 'run', () => modal('Embed URL', [{ label: 'Iframe URL', value: 'https://' }, { label: 'Height (px)', value: '480' }], ([u, h]) => u && u !== 'https://' && insertNode(`<iframe src="${esc(u)}" loading="lazy" style="width:100%;height:${parseInt(h) || 480}px;border:0;border-radius:12px;background:#fff;display:block"></iframe>`, 'el'))],
      ['Media', 'gallery', 'Gallery (images + popup)', 'run', () => galleryEditor()],
      ['Code', 'code', 'Code section (HTML+CSS+JS)', 'run', () => codeEditor(null)],
      ...SNIPPETS.map(sn => [sn.cat || 'Widgets', 'w-' + sn.id, sn.name, 'run', () => insertSnippet(sn)]),
    ];
    function buildAdd() {
      const P = q('#sAddPane'); let g = '', h = `<label class="ck"><input type="checkbox" id="sInside"> Insert <b>inside</b> selected element</label><div style="color:#8b90a0;margin-bottom:4px">Default: added after the selected element, or as a new section.</div>`;
      BLOCKS.forEach(b => { if (b[0] !== g) { if (g) h += '</div>'; g = b[0]; h += `<h5>${g}</h5><div class="pal">`; } h += `<button data-b="${b[1]}">${b[2]}</button>`; });
      P.innerHTML = h + '</div>';
      P.onclick = e => { const b = e.target.closest('button[data-b]'); if (!b) return; const it = BLOCKS.find(x => x[1] === b.dataset.b); if (it[3] === 'run') it[4](); else insertNode(it[4](), it[3]); };
      $('#sInside', P).onchange = e => { insideMode = e.target.checked; };
    }
    function insertNode(h, kind) {
      const t = document.createElement('template'); t.innerHTML = h.trim(); const node = t.content.firstElementChild, main = $('main');
      if (kind === 'sec') { const top = sel && sel.closest('main > section'); if (top) top.after(node); else { const c = $('#contact'); c ? c.before(node) : main.append(node); } }
      else if (!sel || protectedEl(sel)) { const s = document.createElement('section'); s.style.padding = '60px 0'; s.innerHTML = '<div class="wrap"></div>'; s.firstChild.append(node); const c = $('#contact'); c ? c.before(s) : main.append(s); }
      else if (insideMode || (!sel.children.length && !sel.textContent.trim())) sel.append(node);
      else if (sel.matches('main > section')) (sel.querySelector(':scope > .wrap') || sel).append(node);
      else sel.after(node);
      commit(); select(node); node.scrollIntoView({ behavior: 'smooth', block: 'center' }); toast('Added — now customize it on the right'); return node;
    }
    buildAdd();

    /* ---------------- top bar ---------------- */
    function setTab(t) { $$('.tabs button', rootEl).forEach(b => b.classList.toggle('on', b.dataset.tab === t)); q('#sAddPane').style.display = t === 'add' ? '' : 'none'; q('#sLayPane').style.display = t === 'layers' ? '' : 'none'; if (t === 'layers') renderLayers(); }
    function togglePanel(t) { const lf = q('#sLeft'), open = lf.style.display === 'block' && q('.tabs button.on', lf).dataset.tab === t; if (open) { lf.style.display = 'none'; L.left = 0; } else { lf.style.display = 'block'; L.left = 270; setTab(t); } setLayout(); q('#sAdd').classList.toggle('on', L.left && t === 'add'); q('#sLay').classList.toggle('on', L.left && t === 'layers'); }
    $$('.tabs button', rootEl).forEach(b => b.onclick = () => setTab(b.dataset.tab));
    q('#sAdd').onclick = () => togglePanel('add'); q('#sLay').onclick = () => togglePanel('layers');
    q('#sInsp_t').onclick = () => { const r = q('#sRight'); const open = r.style.display !== 'none'; r.style.display = open ? 'none' : 'block'; L.right = open ? 0 : 300; setLayout(); };
    q('#dvD').onclick = () => setDevice('d'); q('#dvT').onclick = () => setDevice('t'); q('#dvM').onclick = () => setDevice('m');
    q('#sUndo').onclick = undo; q('#sRedo').onclick = redo;
    q('#sSoc').onclick = () => window.__socOpen ? window.__socOpen() : toast('Manager not loaded (projects.js)');
    q('#sProj').onclick = () => window.__projOpen ? window.__projOpen(false) : toast('Projects manager not loaded (projects.js)');
    setTimeout(() => toast('EDIT MODE — your address bar contains “' + (location.search + location.hash) + '”. The real site opens WITHOUT this. Press 🌐 View site.', 9000), 1200);
    q('#sPw').onclick = async () => {
      const cur = (window.__projGetSetting && window.__projGetSetting('editorHash')) || '';
      const pw = prompt(cur ? 'New editor password (leave empty to REMOVE the password):' : 'Choose an editor password (6+ characters). Only people who know it can open the editor:'); if (pw === null) return;
      if (pw && pw.length < 6) { toast('Password must be at least 6 characters', 4000); return; }
      const h = pw ? [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('mw-studio:' + pw)))].map(b => b.toString(16).padStart(2, '0')).join('') : '';
      window.__projSetSetting && window.__projSetSetting('editorHash', h); try { sessionStorage.setItem('studio-ok', h); } catch (e) { }
      toast(pw ? 'Password set ✓ — press 🚀 Publish to activate it on the live site' : 'Password removed — press Publish', 7000);
    };
    q('#sView').onclick = () => window.open(location.origin + location.pathname, '_blank');
    q('#sExit').onclick = () => { if (dirty && !confirm('You have unsaved changes. Exit anyway?')) return; dirty = false; location.href = location.pathname; };

    /* ---------------- save / preview ---------------- */
    const dirtyRegion = id => { const n = $('#' + id); return !!n && n.innerHTML !== bases[id]; };
    function cleanDoc() {
      const c = html.cloneNode(true);
      c.querySelectorAll('[data-studio],.editor-ui,#projModal,#plus-css,#proj-css,script[src^="studio.js"],[data-social]').forEach(n => n.remove());
      c.querySelectorAll('[contenteditable]').forEach(n => n.removeAttribute('contenteditable'));
      c.classList.remove('studio-on', 'js-anim', 'dev-t', 'dev-m'); if (!c.getAttribute('class')) c.removeAttribute('class');
      ['contact'].forEach(id => { const n = c.querySelector('#' + id); if (n && (n.hasAttribute('data-frozen') || dirtyRegion(id))) n.setAttribute('data-frozen', '1'); });
      { const w = c.querySelector('#work'); if (w) { w.removeAttribute('data-frozen'); w.querySelectorAll('.case').forEach(x => x.remove()); } } /* project cards are rebuilt from site-data.js, never saved as raw HTML */
      const cu = c.querySelector('#studio-custom'); if (cu && !cu.textContent.trim()) cu.remove();
      const ver = Date.now().toString(36); /* new version number on every save, so browsers never keep old scripts */
      return ('<!doctype html>\n' + c.outerHTML).replace(/((?:plus|projects|site-data|studio)\.js)(\?v=[\w.]+)?(['"])/g, '$1?v=' + ver + '$3');
    }
    /* minimal ZIP writer (no compression) so ONE download carries every file */
    const crcT = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
    const crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = crcT[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
    function makeZip(files) {
      const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
      const u16 = n => [n & 255, (n >> 8) & 255], u32 = n => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
      files.forEach(([name, text]) => {
        const nm = enc.encode(name), d = enc.encode(text), crc = crc32(d);
        const lh = new Uint8Array([0x50, 0x4b, 3, 4, ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(d.length), ...u32(d.length), ...u16(nm.length), ...u16(0)]);
        parts.push(lh, nm, d);
        cen.push(new Uint8Array([0x50, 0x4b, 1, 2, ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(d.length), ...u32(d.length), ...u16(nm.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), nm);
        off += lh.length + nm.length + d.length;
      });
      let cs = 0; cen.forEach(x => cs += x.length);
      const end = new Uint8Array([0x50, 0x4b, 5, 6, ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(cs), ...u32(off), ...u16(0)]);
      return new Blob([...parts, ...cen, end], { type: 'application/zip' });
    }
    /* ---- one-click publish to GitHub (API, token stays in this browser) ---- */
    const GHK = 'studio-gh-v1', ghGet = () => { try { return JSON.parse(localStorage.getItem(GHK) || '{}'); } catch (e) { return {}; } };
    const b64 = str => { const u = new TextEncoder().encode(str); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
    async function ghPut(c, path, text) {
      const api = `https://api.github.com/repos/${c.owner}/${c.repo}/contents/${path}`, H = { Authorization: 'Bearer ' + c.token, Accept: 'application/vnd.github+json' };
      let sha; const g = await fetch(api + '?ref=' + encodeURIComponent(c.branch), { headers: H });
      if (g.ok) sha = (await g.json()).sha; else if (g.status !== 404) throw new Error(path + ': ' + g.status + (g.status === 401 ? ' (bad token)' : g.status === 403 ? ' (token lacks permission)' : ''));
      const r = await fetch(api, { method: 'PUT', headers: H, body: JSON.stringify({ message: 'Update ' + path + ' from Studio', content: b64(text), branch: c.branch, sha }) });
      const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(path + ': ' + r.status + ' ' + (j.message || ''));
      return j;
    }
    async function ghPages(c) { try { const r = await fetch(`https://api.github.com/repos/${c.owner}/${c.repo}/pages`, { headers: { Authorization: 'Bearer ' + c.token, Accept: 'application/vnd.github+json' } }); return r.ok ? await r.json() : null; } catch (e) { return null; } }
    async function ghBuild(c) { try { const r = await fetch(`https://api.github.com/repos/${c.owner}/${c.repo}/pages/builds/latest`, { headers: { Authorization: 'Bearer ' + c.token, Accept: 'application/vnd.github+json' } }); return r.ok ? await r.json() : null; } catch (e) { return null; } }
    function ghSettings(then) {
      const c = ghGet(), m = document.createElement('div'); m.className = 'sm'; m.setAttribute('data-studio', '');
      m.innerHTML = `<div class="smb" style="width:min(520px,96vw);padding:18px;display:block;color:#e8eaf0"><h3 style="margin:0 0 6px">🚀 Connect GitHub (one time)</h3><p style="color:#9aa0b0;font-size:12px;line-height:1.6;margin:0 0 10px">Create a token: GitHub → Settings → Developer settings → Fine-grained tokens → Generate. Choose only this repository, permission <b>Contents: Read and write</b>. It is stored only in this browser.</p><label style="display:block;margin:6px 0">Username<input data-o value="${c.owner || ''}" style="width:100%"></label><label style="display:block;margin:6px 0">Repository name<input data-r value="${c.repo || ''}" style="width:100%"></label><label style="display:block;margin:6px 0">Branch<input data-b value="${c.branch || 'main'}" style="width:100%"></label><label style="display:block;margin:6px 0">Token<input data-t type="password" value="${c.token || ''}" placeholder="github_pat_..." style="width:100%"></label><div style="display:flex;gap:8px;margin-top:12px"><button class="primary" data-ok>Save &amp; publish</button><button data-x>Cancel</button><button class="danger" data-clr style="margin-left:auto">Forget token</button></div></div>`;
      rootEl.appendChild(m); const v = s => m.querySelector(s).value.trim();
      m.querySelector('[data-x]').onclick = () => m.remove();
      m.querySelector('[data-clr]').onclick = () => { try { localStorage.removeItem(GHK); } catch (e) { } m.remove(); toast('Token removed'); };
      m.querySelector('[data-ok]').onclick = () => { const n = { owner: v('[data-o]'), repo: v('[data-r]'), branch: v('[data-b]') || 'main', token: v('[data-t]') }; if (!n.owner || !n.repo || !n.token) { toast('Fill username, repository and token'); return; } try { localStorage.setItem(GHK, JSON.stringify(n)); } catch (e) { } m.remove(); then && then(n); };
    }
    async function publish(c) {
      stopEdit(); flush(); status('Publishing…'); toast('Publishing to GitHub…', 6000);
      try {
        const pg = await ghPages(c); let warn = '';
        if (pg && pg.source && pg.source.branch && pg.source.branch !== c.branch) { c = { ...c, branch: pg.source.branch }; try { localStorage.setItem(GHK, JSON.stringify(c)); } catch (e) { } warn = ' (your site is served from branch “' + pg.source.branch + '”, so I published there)'; }
        const res = await ghPut(c, 'index.html', cleanDoc()); const sent = ['index.html'];
        if (window.__projDirty && window.__projDirty() && window.__projDataJs) { await ghPut(c, 'site-data.js', window.__projDataJs()); sent.push('site-data.js'); }
        dirty = false; status('Published ✓ — waiting for GitHub Pages…'); toast('Saved to GitHub ✓ → ' + c.owner + '/' + c.repo + ' (' + c.branch + ') · ' + sent.join(' + ') + warn + ' — checking that the site went live…', 9000);
        const t0 = Date.now(); let st = '';
        for (let i = 0; i < 14; i++) { await new Promise(r => setTimeout(r, 6000)); const b = await ghBuild(c); if (!b) break; st = b.status; if (st === 'built') break; if (st === 'errored') break; }
        if (st === 'built') { status('Live ✓'); toast('LIVE ✓ Open the site in a private window (Ctrl+F5). Commit: ' + ((res && res.commit && res.commit.sha || '').slice(0, 7)), 12000); }
        else if (st === 'errored') { status('GitHub build failed'); toast('Saved, but GitHub Pages build FAILED. Check the Actions tab in your repository.', 12000); }
        else { status('Saved — Pages status unknown'); toast('Saved to GitHub ✓. Wait 1–2 minutes, then open the site in a private window.', 9000); }
      } catch (e) {
        if (/: 404/.test(e.message)) {
          try {
            const H = { Authorization: 'Bearer ' + c.token, Accept: 'application/vnd.github+json' };
            const rr = await fetch(`https://api.github.com/repos/${c.owner}/${c.repo}`, { headers: H });
            if (rr.ok) { const info = await rr.json(); if (info.default_branch && info.default_branch !== c.branch) { c = { ...c, branch: info.default_branch }; try { localStorage.setItem(GHK, JSON.stringify(c)); } catch (x) { } toast('Branch fixed to “' + info.default_branch + '” — press Publish again', 9000); status('Press Publish again'); return; } }
            else { const lr = await fetch('https://api.github.com/user/repos?per_page=100&sort=updated', { headers: H }); const list = lr.ok ? (await lr.json()).map(x => x.full_name) : []; toast('Repository “' + c.owner + '/' + c.repo + '” not found for this token. ' + (list.length ? 'Your token can see: ' + list.slice(0, 6).join(' , ') : 'The token sees NO repositories — recreate it and select the repository.'), 20000); status('Publish failed: wrong repository or token'); ghSettings(publish); return; }
          } catch (x) { }
        }
        console.error('Studio publish error', e); status('Publish failed — ' + e.message); toast('Publish failed: ' + e.message + (/Failed to fetch|NetworkError/i.test(e.message) ? ' (no internet / blocked by browser extension?)' : ''), 30000); if (/token|permission|401|403/.test(e.message)) ghSettings(publish); }
    }
    q('#sPub').onclick = () => { if (!guardPending()) return; const c = ghGet(); (c.owner && c.repo && c.token) ? publish(c) : ghSettings(publish); };
    q('#sPub').oncontextmenu = e => { e.preventDefault(); ghSettings(publish); };

    /* ---- auto-save: pushes changes to GitHub a few seconds after you stop editing ---- */
    { let tm = null, busy = false, pg = false, dt = false; const KEY = 'studio-auto';
      const on = () => { try { return localStorage.getItem(KEY) !== '0'; } catch (e) { return true; } };
      const btn = document.createElement('button'); btn.id = 'sAuto'; q('#sPub').insertAdjacentElement('beforebegin', btn);
      const paint = () => { btn.textContent = on() ? '⚡ Auto-save: ON' : '⚡ Auto-save: OFF'; btn.title = 'When ON, every change is sent to your site a few seconds after you stop editing. Needs the one-time GitHub connection (🚀 Publish).'; };
      const sched = () => { clearTimeout(tm); if (on()) tm = setTimeout(run, 5000); };
      async function run() {
        if (busy || !on() || pendingDraft) return; const c = ghGet(); if (!(c.owner && c.repo && c.token)) { if (pg || dt) status('Unsaved — connect GitHub once with 🚀 Publish to enable auto-save'); return; }
        if (!pg && !dt) return; busy = true; const wp = pg, wd = dt; pg = dt = false;
        try { status('Auto-saving…'); flush(); if (wp) await ghPut(c, 'index.html', cleanDoc()); if (wd && window.__projDataJs) await ghPut(c, 'site-data.js', window.__projDataJs()); dirty = false; const d = new Date(); status('Auto-saved ✓ ' + d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0') + ' — live in 1–2 min'); }
        catch (e) { pg = pg || wp; dt = dt || wd; console.error('auto-save', e); status('Auto-save failed — ' + e.message); toast('Auto-save failed: ' + e.message + '. Your work is still saved in this browser. Try 🚀 Publish.', 9000); }
        busy = false; if ((pg || dt) && !document.hidden) sched();
      }
      btn.onclick = () => { try { localStorage.setItem(KEY, on() ? '0' : '1'); } catch (e) { } paint(); toast(on() ? 'Auto-save ON — changes go to the site automatically' : 'Auto-save OFF — use 🚀 Publish', 4000); };
      paint(); window.__autoPage = () => { pg = true; sched(); }; window.__projChanged = () => { dt = true; sched(); };
      const orig = publish; /* manual publish clears pending flags */
      addEventListener('beforeunload', () => { if (on() && (pg || dt)) { try { run(); } catch (e) { } } });
    }

    q('#sSave').onclick = () => {
      if (!guardPending()) return;
      stopEdit(); flush(); const out = cleanDoc(), a = document.createElement('a');
      const two = !!(window.__projDirty && window.__projDirty() && window.__projDataJs);
      if (two) { a.href = URL.createObjectURL(makeZip([['index.html', out], ['site-data.js', window.__projDataJs()]])); a.download = 'portfolio-site.zip'; }
      else { a.href = URL.createObjectURL(new Blob([out], { type: 'text/html' })); a.download = 'index.html'; }
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      dirty = false;
      status('Saved ✓ — upload the downloaded file(s) to GitHub'); toast(two ? 'Downloaded portfolio-site.zip → unzip it, then upload index.html AND site-data.js to GitHub (replace the old ones)' : 'index.html downloaded — upload it to GitHub (replace the old one)', 12000);
    };
    q('#sPrev').onclick = () => {
      stopEdit(); flush(); const m = document.createElement('div'); m.className = 'sm'; m.setAttribute('data-studio', '');
      m.innerHTML = `<div class="smb" style="width:min(1200px,98vw)"><div class="sdev"><button data-w="390">📱 Mobile</button><button data-w="768">📟 Tablet</button><button data-w="100%" class="on">🖥 Desktop</button><span style="flex:1"></span><button class="danger" data-x>Close ×</button></div><iframe class="sprev" style="width:100%"></iframe></div>`;
      rootEl.appendChild(m); const f = $('iframe', m); f.srcdoc = cleanDoc();
      m.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x !== undefined) m.remove(); else if (b.dataset.w) { $$('.sdev button[data-w]', m).forEach(x => x.classList.toggle('on', x === b)); f.style.width = b.dataset.w === '100%' ? '100%' : b.dataset.w + 'px'; } };
    };

    /* ---------------- page settings ---------------- */
    q('#sPage').onclick = () => {
      stopEdit(); const m = document.createElement('div'); m.className = 'sm'; m.setAttribute('data-studio', '');
      const vars = [['--bg', 'Background'], ['--panel', 'Cards'], ['--text', 'Text'], ['--muted', 'Muted text'], ['--lime', 'Accent'], ['--line', 'Lines'], ['--blue', 'Blue accent']];
      const gs = getComputedStyle(html), meta = $('meta[name=description]');
      m.innerHTML = `<div class="smb" style="width:min(640px,96vw)"><h3>⚙ Page settings</h3><div class="seg" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">${Object.keys(THEMES).map(k => `<button data-theme="${k}">${k}</button>`).join('')}</div><div class="row">${vars.map(([v, n]) => `<label>${n}<input type="color" data-v="${v}" value="${hex(gs.getPropertyValue(v).trim())}" style="width:100%"></label>`).join('')}</div>
<label>Page direction<select id="pgDir"><option value="ltr"${html.getAttribute('dir') === 'rtl' ? '' : ' selected'}>Left → Right (English)</option><option value="rtl"${html.getAttribute('dir') === 'rtl' ? ' selected' : ''}>Right → Left (Arabic)</option></select></label>
<label>Page title<input id="pgT" value="${esc(document.title)}"></label><label>Description (Google)<input id="pgD" value="${esc(meta ? meta.content : '')}"></label>
<label>Default font<select id="pgF"><option value="">Manrope (default)</option>${FONTS.map(f => `<option>${f}</option>`).join('')}</select></label>
<label>Global custom CSS<textarea id="pgC" rows="5">${esc(custom.textContent)}</textarea></label>
<label>Head code — Meta Pixel / GTM / Analytics (runs on the published site only)<textarea id="pgH" rows="5">${esc(getHeadCode())}</textarea></label><label>Page JavaScript (runs at the end of the page)<textarea id="pgJ" rows="5">${esc(getPageJs())}</textarea></label>
<div class="seg" style="display:flex;gap:6px;flex-wrap:wrap"><button id="pgW">Re-sync Work from Projects data</button><button id="pgK">Re-sync Contact from site-data.js</button></div>
<div style="color:#8b90a0;margin-top:6px">Editing the Work/Contact sections by hand “freezes” them so your manual changes are kept. Re-sync discards those manual changes.</div>
<div class="sma"><button class="primary" data-x>Done</button></div></div>`;
      rootEl.appendChild(m);
      m.addEventListener('input', e => { const t = e.target; if (t.dataset.v) html.style.setProperty(t.dataset.v, t.value); else if (t.id === 'pgDir') { html.setAttribute('dir', t.value); html.setAttribute('lang', t.value === 'rtl' ? 'ar' : 'en'); } else if (t.id === 'pgT') document.title = t.value; else if (t.id === 'pgD') { let x = $('meta[name=description]'); if (!x) { x = document.createElement('meta'); x.name = 'description'; document.head.appendChild(x); } x.content = t.value; } else if (t.id === 'pgF') { if (t.value) { ensureFont(t.value); body.style.fontFamily = `"${t.value}",sans-serif`; } else body.style.removeProperty('font-family'); } else if (t.id === 'pgC') custom.textContent = t.value; else if (t.id === 'pgH' || t.id === 'pgJ') pageCodeDirty = true; });
      m.onclick = e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.theme) { applyTheme(b.dataset.theme, m); return; }
        if (b.dataset.x !== undefined) { if (pageCodeDirty) { setPageCode($('#pgH', m).value, $('#pgJ', m).value); pageCodeDirty = false; } m.remove(); commit(); }
        else if (b.id === 'pgW') { $('#work').removeAttribute('data-frozen'); window.__projRender ? window.__projRender(true) : toast('projects.js not loaded'); toast('Work re-synced'); }
        else if (b.id === 'pgK') { resyncContact(); }
      };
    };
    function resyncContact() {
      const d = window.PORTFOLIO_DATA, box = $('#contact .contact-box'); if (!d || !d.contacts || !box) { toast('No contact data'); return; }
      const links = $('.contact-links', box); if (links) links.innerHTML = d.contacts.filter(c => c.type !== 'email').map(c => `<a href="${esc(c.href)}">${esc(c.label)} ↗</a>`).join('');
      const em = d.contacts.find(c => c.type === 'email'), ea = $('a[href^="mailto:"]', box); if (em && ea) { ea.href = em.href; ea.textContent = em.label + ' ↗'; }
      $('#contact').removeAttribute('data-frozen'); bases.contact = $('#contact').innerHTML; commit(); toast('Contact re-synced');
    }

    /* ---------------- keyboard ---------------- */
    document.addEventListener('keydown', e => {
      const typing = editingEl || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName) || (document.activeElement && document.activeElement.isContentEditable);
      const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
      if (mod && k === 's') { e.preventDefault(); q('#sSave').click(); return; }
      if (e.key === 'Escape') { if (pan) { endPan(); return; } const m = $('.sm', rootEl); if (m) { m.remove(); return; } if (editingEl) { stopEdit(); return; } if (sel) select(null); return; }
      if (typing) return;
      if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
      else if (mod && k === 'y') { e.preventDefault(); redo(); }
      else if (mod && k === 'd' && sel) { e.preventDefault(); ACT.dup(); }
      else if (mod && k === 'c' && sel) { elClip = sel.outerHTML; toast('Copied'); }
      else if (mod && k === 'v' && elClip) { e.preventDefault(); const t = document.createElement('template'); t.innerHTML = elClip; const n = t.content.firstElementChild; if (sel && !protectedEl(sel)) sel.after(n); else insertNode(elClip, 'el'); commit(); select(n); }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); ACT.del(); }
      else if (e.altKey && e.key === 'ArrowUp' && sel) { e.preventDefault(); ACT.up(); }
      else if (e.altKey && e.key === 'ArrowDown' && sel) { e.preventDefault(); ACT.down(); }
      else if (e.key === 'Enter' && sel) { e.preventDefault(); startEdit(sel); }
    }, true);
    window.addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

    /* projects manager re-render => keep bases + history in sync */
    let pausedHist = false;
    document.addEventListener('proj-render-end', () => { const w = $('#work'); if (w) bases.work = w.innerHTML; commit(); });

    /* ---------------- restore guard ---------------- */
    let pendingBanner = null;
    function restorePending() {
      if (!pendingDraft) return; const d = pendingDraft; pendingDraft = null;
      applySnap(d); commit(); renderLayers(); if (pendingBanner) { pendingBanner.remove(); pendingBanner = null; } toast('Draft restored');
    }
    /* Save / Publish must never run on the OLD page while a newer unsaved session is waiting. Returns true if it is OK to continue. */
    function guardPending() {
      if (!pendingDraft) return true;
      if (confirm('عندك تعديلات جديدة لسه ماتسترجعتش (Restore).\nلو كمّلت دلوقتي هتتحفظ/تتنشر النسخة القديمة.\n\nOK = استرجع تعديلاتي الأول وبعدين كمّل\nCancel = إلغاء العملية')) { restorePending(); return true; }
      return false;
    }

    /* ---------------- start ---------------- */
    ['work', 'contact'].forEach(id => { const n = $('#' + id); if (n) bases[id] = n.innerHTML; });
    hist.push(snap()); histUi(); renderInsp(); renderLayers(); requestAnimationFrame(tick);
    try { localStorage.removeItem('studio-draft-v1'); } catch (e) { }
    try {
      const d = localStorage.getItem('studio-draft-v6');
      if (d && d !== snapRaw() && d.length > 200) {
        const b = document.createElement('div'); b.setAttribute('data-studio', ''); b.style.cssText = 'position:fixed;z-index:2147483200;left:50%;top:60px;transform:translateX(-50%);background:#14161c;border:1px solid #c8ff54;border-radius:10px;padding:10px 14px;display:flex;gap:10px;align-items:center;color:#eee;font:600 12.5px Manrope,sans-serif';
        b.innerHTML = '<span>Restore your last unsaved Studio session?</span><button class="primary" data-y>Restore</button><button data-n>Dismiss</button>'; rootEl.appendChild(b); pendingDraft = d; pendingBanner = b;
        b.querySelector('[data-y]').onclick = () => { restorePending(); };
        b.querySelector('[data-n]').onclick = () => { try { localStorage.setItem('studio-draft-v6-bak', d); localStorage.removeItem('studio-draft-v6'); } catch (e) { } pendingDraft = null; b.remove(); };
      }
    } catch (e) { }
    status('Click anything to edit it · double-click text to type');
    window.__studio = { select, applyProp, commit, undo, redo, insertNode, BLOCKS, cleanDoc, ACT, galleryHtml, setDevice, buildSim, getResp: () => resp, simText: () => simEl.textContent, get sel() { return sel; }, hist };
  }
})();
