/* plus.js — Blocks & Animations for Mohamed Waleed portfolio
   - Public pages: injects CSS + runs scroll-reveal animations.
   - ?edit mode: adds a "Blocks & Animations" panel (add blocks, select ANY element, animate, glass, delete...).
   Upload this file next to index.html. */
(() => {
  const editing = new URLSearchParams(location.search).has('edit') || location.hash === '#edit';

  /* ---------- CSS (injected once, survives Save HTML) ---------- */
  {
    const old = document.getElementById('plus-css'); if (old) old.remove();
    const st = document.createElement('style');
    st.id = 'plus-css';
    st.textContent = `
.mq{overflow:hidden;background:var(--lime);color:#10130b;border-block:1px solid rgba(0,0,0,.2);white-space:nowrap}
.mq-track{display:inline-flex;gap:0;animation:plusMq var(--mq-speed,25s) linear infinite;will-change:transform}
.mq.rev .mq-track{animation-direction:reverse}
.mq:hover .mq-track{animation-play-state:paused}
.mq-track span{padding:16px 28px;font:800 clamp(18px,3vw,30px)/1 Manrope,sans-serif;letter-spacing:-.03em;text-transform:uppercase}
@keyframes plusMq{to{transform:translateX(-50%)}}
.plus-sec{position:relative}
.plus-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}
.plus-stage{position:relative;overflow:hidden;border-radius:16px;padding:40px;background:#08090c}
.plus-stage .blob{position:absolute;border-radius:50%;filter:blur(40px);opacity:.75;pointer-events:none}
.plus-stage .blob.a{width:260px;height:260px;background:#7e9cff;left:-40px;top:-40px}
.plus-stage .blob.b{width:300px;height:300px;background:#c8ff54;right:-60px;bottom:-80px;opacity:.55}
.glass{background:linear-gradient(135deg,rgba(255,255,255,.16),rgba(255,255,255,.04));border:1px solid rgba(255,255,255,.28);box-shadow:0 14px 45px rgba(0,0,0,.25),inset 0 1px 0 rgba(255,255,255,.2);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px)}
.glass-pad{position:relative;padding:26px;border-radius:16px;color:var(--text)}
.glass h3{margin:0 0 8px;font-size:22px;letter-spacing:-.04em}.glass p{margin:0;color:var(--muted)}
.plus-video{width:100%;aspect-ratio:16/9;border:0;border-radius:14px;background:#000;display:block}
.plus-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px}
.plus-stat{border:1px solid var(--line);background:var(--panel);padding:24px;border-radius:12px}
.plus-stat strong{display:block;font-size:44px;letter-spacing:-.06em;color:var(--lime);line-height:1}
.plus-stat span{color:var(--muted);font-size:13px}
.plus-btns{display:flex;gap:12px;flex-wrap:wrap}
.plus-shapes{display:flex;gap:24px;align-items:center;justify-content:center;flex-wrap:wrap;padding:20px}
.shape{width:90px;height:90px;background:linear-gradient(135deg,var(--lime),var(--blue))}
.shape.circle{border-radius:50%}.shape.square{border-radius:14px}.shape.ring{border-radius:50%;background:transparent;border:10px solid var(--lime)}
.shape.blob{border-radius:60% 40% 55% 45%/50% 60% 40% 50%}.shape.tri{width:0;height:0;background:none;border-left:50px solid transparent;border-right:50px solid transparent;border-bottom:90px solid var(--lime)}
.shape.bar{width:200px;height:10px;border-radius:99px}
.plus-img{width:100%;border-radius:14px;display:block}
.plus-embed{width:100%;height:480px;border:0;border-radius:14px;background:#fff}
.hover-lift{transition:transform .28s ease,box-shadow .28s ease}.hover-lift:hover{transform:translateY(-8px);box-shadow:0 18px 42px rgba(200,255,84,.16)}
/* animations */
[data-anim]{--dur:.8s;--dl:0s}
html.js-anim:not(.edit-on) [data-anim^=reveal-]{opacity:0;transition:opacity var(--dur) ease var(--dl),transform var(--dur) cubic-bezier(.2,.7,.2,1) var(--dl)}
html.js-anim:not(.edit-on) [data-anim=reveal-up]{transform:translateY(40px)}
html.js-anim:not(.edit-on) [data-anim=reveal-left]{transform:translateX(-60px)}
html.js-anim:not(.edit-on) [data-anim=reveal-right]{transform:translateX(60px)}
html.js-anim:not(.edit-on) [data-anim=reveal-zoom]{transform:scale(.85)}
html.js-anim:not(.edit-on) [data-anim^=reveal-].in{opacity:1;transform:none}
[data-anim=float]{animation:pFloat calc(var(--dur) * 5) ease-in-out infinite}
[data-anim=pulse]{animation:pPulse calc(var(--dur) * 2.5) ease-in-out infinite}
[data-anim=glow]{animation:pGlow calc(var(--dur) * 3) ease-in-out infinite}
[data-anim=spin]{animation:pSpin calc(var(--dur) * 20) linear infinite}
[data-anim=shimmer]{background-image:linear-gradient(110deg,transparent 35%,rgba(255,255,255,.18) 50%,transparent 65%);background-size:250% 100%;animation:pShim calc(var(--dur) * 3) linear infinite}

html.js-anim:not(.edit-on) [data-anim=reveal-down]{transform:translateY(-40px)}
html.js-anim:not(.edit-on) [data-anim=reveal-flip]{transform:perspective(800px) rotateX(-25deg) translateY(30px)}
[data-anim=wiggle]{animation:pWig calc(var(--dur) * 2) ease-in-out infinite}
[data-anim=bounce]{animation:pBounce calc(var(--dur) * 1.6) ease infinite}
[data-anim=gradient]{background-size:220% 220%!important;animation:pGrad calc(var(--dur) * 8) ease infinite}
@keyframes pWig{25%{transform:rotate(-3deg)}75%{transform:rotate(3deg)}}
@keyframes pBounce{40%{transform:translateY(-18px)}60%{transform:translateY(-6px)}}
@keyframes pGrad{50%{background-position:100% 50%}}
.fx-lift,.fx-scale,.fx-glow,.fx-tilt,.fx-border{transition:transform .3s ease,box-shadow .3s ease,border-color .3s ease}
.fx-lift:hover{transform:translateY(-8px);box-shadow:0 18px 42px rgba(200,255,84,.16)}
.fx-scale:hover{transform:scale(1.04)}
.fx-glow:hover{box-shadow:0 0 40px rgba(200,255,84,.5)}
.fx-tilt:hover{transform:perspective(700px) rotateX(3deg) rotateY(-4deg) translateY(-4px)}
.fx-border:hover{border-color:var(--lime)!important}
@media(max-width:800px){html:not(.studio-on) .hide-m{display:none!important}}
@media(min-width:801px){html:not(.studio-on) .hide-d{display:none!important}}

.gal{display:block}
.gal-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}
.gal-grid img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:12px;background:#0b0d11}
.gal.contain img{object-fit:contain!important}
.gal-slider{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:8px;-webkit-overflow-scrolling:touch}
.gal-slider img{flex:0 0 min(86%,640px);height:auto;max-height:520px;object-fit:contain;scroll-snap-align:center;border-radius:12px;background:#0b0d11}
.gal-stack{display:grid;gap:12px}.gal-stack img{width:100%;height:auto;border-radius:12px}
.gal-hidden{display:none}
[data-lb]{cursor:zoom-in}
html.studio-on .gal-hidden{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:6px;margin-top:10px;padding:8px;border:1px dashed #666;border-radius:10px}
html.studio-on .gal-hidden img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px}
#lightbox{position:fixed;inset:0;z-index:2147483300;background:rgba(0,0,0,.94);display:grid;place-items:center;padding:16px;cursor:zoom-out;touch-action:pan-y}
#lightbox img{max-width:100%;max-height:88vh;object-fit:contain;border-radius:8px}
#lightbox button{position:fixed;border:0;background:rgba(255,255,255,.16);color:#fff;width:46px;height:46px;border-radius:50%;font-size:22px;cursor:pointer;display:grid;place-items:center}
#lightbox .lb-p{left:12px;top:50%;transform:translateY(-50%)}#lightbox .lb-n{right:12px;top:50%;transform:translateY(-50%)}#lightbox .lb-x{right:12px;top:12px}
#lightbox .lb-c{position:fixed;bottom:14px;left:50%;transform:translateX(-50%);color:#fff;font:600 13px Manrope,sans-serif;background:rgba(0,0,0,.5);padding:4px 12px;border-radius:99px}
@keyframes pFloat{50%{transform:translateY(-14px)}}
@keyframes pPulse{50%{transform:scale(1.05)}}
@keyframes pGlow{50%{box-shadow:0 0 40px rgba(200,255,84,.55)}}
@keyframes pSpin{to{transform:rotate(360deg)}}
@keyframes pShim{to{background-position:-150% 0}}
@media(prefers-reduced-motion:reduce){[data-anim]{animation:none!important}html.js-anim [data-anim^=reveal-]{opacity:1!important;transform:none!important}}
`;
    document.head.appendChild(st);
  }


  /* ---------- lightbox / galleries (public) ---------- */
  if (!editing) {
    window.__lb = function (srcs, start) {
      if (!srcs || !srcs.length) return; let i = start || 0; const lb = document.createElement('div'); lb.id = 'lightbox';
      lb.innerHTML = '<img alt="">' + (srcs.length > 1 ? '<button class="lb-p" type="button" aria-label="Previous">‹</button><button class="lb-n" type="button" aria-label="Next">›</button><div class="lb-c"></div>' : '') + '<button class="lb-x" type="button" aria-label="Close">✕</button>';
      const show = () => { lb.querySelector('img').src = srcs[i]; const c = lb.querySelector('.lb-c'); if (c) c.textContent = (i + 1) + ' / ' + srcs.length; };
      const close = () => { lb.remove(); document.removeEventListener('keydown', key); document.documentElement.style.overflow = ''; };
      const go = d => { i = (i + d + srcs.length) % srcs.length; show(); };
      const key = ev => { if (ev.key === 'Escape') close(); if (ev.key === 'ArrowRight') go(1); if (ev.key === 'ArrowLeft') go(-1); };
      let x0 = null; lb.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
      lb.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50 && srcs.length > 1) { go(dx < 0 ? 1 : -1); lb._sw = 1; setTimeout(() => lb._sw = 0, 300); } });
      lb.onclick = ev => { if (lb._sw) return; if (ev.target.closest('.lb-p')) go(-1); else if (ev.target.closest('.lb-n')) go(1); else if (ev.target.tagName !== 'IMG' || ev.target.closest('.lb-x')) close(); else if (srcs.length < 2) close(); };
      document.addEventListener('keydown', key); document.documentElement.style.overflow = 'hidden'; document.body.appendChild(lb); show();
    };
    document.addEventListener('click', e => {
      const op = e.target.closest && e.target.closest('[data-lb-open]');
      if (op) { const g = op.closest('[data-lbgroup]'); if (g) { const list = [...g.querySelectorAll('img[data-lb]')].map(x => x.currentSrc || x.src); if (list.length) { e.preventDefault(); window.__lb(list, 0); } } return; }
      const im = e.target.closest && e.target.closest('img[data-lb]'); if (!im) return;
      const g = im.closest('[data-lbgroup]'), list = g ? [...g.querySelectorAll('img[data-lb]')] : [im];
      e.preventDefault(); window.__lb(list.map(x => x.currentSrc || x.src), list.indexOf(im));
    });
  }

  /* ---------- scroll reveal (public) ---------- */
  function initReveal() {
    if (editing || !('IntersectionObserver' in window)) return;
    document.documentElement.classList.add('js-anim');
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
    const watch = () => document.querySelectorAll('[data-anim^=reveal-]:not(.in)').forEach(el => io.observe(el));
    window.__plusWatch = watch; watch(); setTimeout(watch, 600); setTimeout(watch, 1500); // site-data.js renders cards after load
  }
  initReveal();
  if (!editing || window.__STUDIO) return;

  /* ---------- EDIT MODE ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let sel = null, pick = false;
  const isUI = el => el.closest('.editor-ui,#editorBar,.image-controls,.metric-controls,.contact-controls,.frame-controls,.editor-tip,#plusPanel,#plusOverlay,#plusModal');
  const textOn = () => document.documentElement.classList.contains('edit-active');
  const mkEditable = el => { if (textOn()) el.querySelectorAll('h1,h2,h3,p,span,b,small,strong,a,li').forEach(x => x.setAttribute('contenteditable', 'true')); };

  /* panel */
  const panel = document.createElement('div');
  panel.id = 'plusPanel'; panel.className = 'editor-ui';
  panel.style.cssText = 'display:none;position:fixed;z-index:110;left:14px;top:86px;width:290px;max-height:calc(100vh - 110px);overflow:auto;background:#f5f5f2;color:#10130b;border:1px solid #c8ff54;border-radius:10px;padding:12px;box-shadow:0 12px 34px rgba(0,0,0,.4);font:12px/1.35 Manrope,sans-serif';
  panel.innerHTML = `
<style>#plusPanel h4{margin:10px 0 6px;font-size:13px}#plusPanel h4:first-child{margin-top:0}#plusPanel .g{display:grid;grid-template-columns:1fr 1fr;gap:5px}#plusPanel button{border:1px solid #b4b7b0;background:#fff;color:#10130b;border-radius:7px;padding:7px 6px;cursor:pointer;font:600 12px Manrope}#plusPanel button:hover{border-color:#10130b}#plusPanel button.p{background:#10130b;color:#c8ff54}#plusPanel button.d{background:#ff6565;border-color:#ff6565;color:#1a0808}#plusPanel label{display:grid;grid-template-columns:78px 1fr;gap:5px;align-items:center;margin:5px 0}#plusPanel input,#plusPanel select{width:100%;padding:5px;border:1px solid #bbb;border-radius:5px;background:#fff;color:#10130b}#plusPanel small{display:block;color:#555;margin-top:6px}#plusPanel .x{float:right;background:#ff6565;border:0;border-radius:50%;width:22px;height:22px;padding:0}</style>
<h4>Blocks &amp; Animations <button class="x" id="pClose" type="button">×</button></h4>
<h4>1) Add block</h4>
<div class="g">
<button data-add="marquee">Marquee strip</button><button data-add="glass">Glass cards</button>
<button data-add="video">Video</button><button data-add="image">Image</button>
<button data-add="buttons">Buttons row</button><button data-add="stats">Stats numbers</button>
<button data-add="shapes">Shapes</button><button data-add="text">Text section</button>
<button data-add="embed">Embed (iframe)</button><button data-add="html">Custom HTML</button>
</div>
<small>New blocks go after the selected section, or before Contact.</small>
<h4>2) Select &amp; edit ANY element</h4>
<div class="g"><button class="p" id="pPick">Select mode: OFF</button><button id="pParent">Parent ↑</button></div>
<div id="pSelBox" style="display:none">
<div class="g" style="margin-top:6px"><button id="pUp">Move up</button><button id="pDown">Move down</button><button id="pDup">Duplicate</button><button class="d" id="pDel">Delete</button></div>
<h4>Animation</h4>
<label>Type <select id="pAnim"><option value="">None</option><option value="reveal-up">Reveal: fade up</option><option value="reveal-left">Reveal: from left</option><option value="reveal-right">Reveal: from right</option><option value="reveal-zoom">Reveal: zoom</option><option value="float">Float</option><option value="pulse">Pulse</option><option value="glow">Glow</option><option value="spin">Spin slow</option><option value="shimmer">Shimmer</option></select></label>
<label>Speed (s) <input id="pDur" placeholder="0.8"></label>
<label>Delay (s) <input id="pDel2" placeholder="0"></label>
<h4>Style</h4>
<label>Glass <input id="pGlass" type="checkbox"></label>
<label>Hover lift <input id="pLift" type="checkbox"></label>
<label>Background <input id="pBg" type="color" value="#111318"></label>
<label>Radius <input id="pRad" placeholder="16px"></label>
<label>Padding <input id="pPad" placeholder="26px"></label>
<label>Extra CSS <input id="pCss" placeholder="color:#fff;border:1px solid red"></label>
<button class="p" id="pApply" style="width:100%;margin-top:6px">Apply</button>
<div class="g" style="margin-top:6px"><button id="pLink">Make it a link</button><button id="pEditHtml">Edit its HTML</button></div>
<button id="pMq" style="width:100%;margin-top:5px;display:none">Edit marquee text / speed</button>
</div>
<small>Tip: ask Claude to write any HTML/CSS/JS snippet, then paste it in <b>Custom HTML</b>. Finish with <b>Save HTML</b> in the top bar.</small>`;
  document.body.appendChild(panel);

  /* overlay highlight (not saved into HTML) */
  const ov = document.createElement('div');
  ov.id = 'plusOverlay'; ov.className = 'editor-ui';
  ov.style.cssText = 'display:none;position:fixed;z-index:109;pointer-events:none;border:2px solid #7e9cff;background:rgba(126,156,255,.10);border-radius:4px';
  document.body.appendChild(ov);
  const place = () => { if (!sel || !document.contains(sel)) { ov.style.display = 'none'; return; } const r = sel.getBoundingClientRect(); Object.assign(ov.style, { display: 'block', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); };
  addEventListener('scroll', place, true); addEventListener('resize', place);

  /* modal for text input */
  function modal(title, fields, ok) {
    const m = document.createElement('div'); m.id = 'plusModal'; m.className = 'editor-ui';
    m.style.cssText = 'position:fixed;inset:0;z-index:200;background:rgba(0,0,0,.55);display:grid;place-items:center;padding:16px';
    m.innerHTML = `<div style="background:#f5f5f2;color:#10130b;border-radius:12px;padding:18px;width:min(620px,100%);max-height:90vh;overflow:auto;font:13px/1.4 Manrope,sans-serif"><h3 style="margin:0 0 10px">${esc(title)}</h3>${fields.map((f, i) => `<label style="display:block;margin:8px 0"><b>${esc(f.label)}</b>${f.type === 'textarea' ? `<textarea data-i="${i}" rows="${f.rows || 8}" style="width:100%;padding:8px;border:1px solid #bbb;border-radius:6px;font:12px/1.4 DM Mono,monospace"></textarea>` : f.type === 'file' ? `<input data-i="${i}" type="file" accept="${f.accept || ''}" style="display:block;margin-top:4px">` : `<input data-i="${i}" style="width:100%;padding:8px;border:1px solid #bbb;border-radius:6px">`}</label>`).join('')}<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button type="button" id="mCancel" style="padding:8px 14px;border:1px solid #bbb;background:#fff;border-radius:7px;cursor:pointer">Cancel</button><button type="button" id="mOk" style="padding:8px 14px;border:0;background:#10130b;color:#c8ff54;border-radius:7px;cursor:pointer;font-weight:700">OK</button></div></div>`;
    document.body.appendChild(m);
    m.querySelectorAll('[data-i]').forEach(el => { const f = fields[el.dataset.i]; if (f.value != null && f.type !== 'file') el.value = f.value; });
    m.querySelector('#mCancel').onclick = () => m.remove();
    m.querySelector('#mOk').onclick = async () => {
      const vals = [];
      for (const el of m.querySelectorAll('[data-i]')) {
        if (el.type === 'file') { const f = el.files[0]; vals.push(f ? await new Promise(r => { const fr = new FileReader(); fr.onload = () => r({ data: fr.result, type: f.type }); fr.readAsDataURL(f); }) : null); }
        else vals.push(el.value);
      }
      m.remove(); ok(vals);
    };
  }

  /* selection */
  function select(el) {
    sel = el; place();
    const box = $('#pSelBox'); box.style.display = el ? 'block' : 'none';
    if (!el) return;
    $('#pAnim').value = el.dataset.anim || '';
    $('#pDur').value = (el.style.getPropertyValue('--dur') || '').replace('s', '');
    $('#pDel2').value = (el.style.getPropertyValue('--dl') || '').replace('s', '');
    $('#pGlass').checked = el.classList.contains('glass') || el.classList.contains('glass-frame');
    $('#pLift').checked = el.classList.contains('hover-lift');
    $('#pRad').value = el.style.borderRadius; $('#pPad').value = el.style.padding;
    $('#pMq').style.display = el.closest('.mq') ? 'block' : 'none';
  }
  document.addEventListener('click', e => {
    if (!pick || isUI(e.target)) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    select(e.target === document.body || e.target === document.documentElement ? null : e.target);
  }, true);

  $('#pPick').onclick = () => { pick = !pick; $('#pPick').textContent = 'Select mode: ' + (pick ? 'ON — click anything' : 'OFF'); if (!pick) select(null); };
  $('#pParent').onclick = () => { if (sel && sel.parentElement && sel.parentElement !== document.body && sel.parentElement.tagName !== 'MAIN') select(sel.parentElement); };
  $('#pClose').onclick = () => { panel.style.display = 'none'; };

  const protectedEl = el => el.id === 'contact' || el.tagName === 'NAV' || el.tagName === 'MAIN' || el.tagName === 'BODY';
  $('#pDel').onclick = () => { if (!sel) return; if (protectedEl(sel)) { alert('This element is protected.'); return; } if (confirm('Delete the selected element?')) { sel.remove(); select(null); } };
  $('#pDup').onclick = () => { if (!sel) return; const c = sel.cloneNode(true); c.querySelectorAll('.editor-ui').forEach(x => x.remove()); sel.after(c); select(c); };
  $('#pUp').onclick = () => { if (sel && sel.previousElementSibling && !sel.previousElementSibling.classList.contains('editor-ui')) { sel.parentNode.insertBefore(sel, sel.previousElementSibling); place(); } };
  $('#pDown').onclick = () => { if (sel && sel.nextElementSibling && !sel.nextElementSibling.classList.contains('editor-ui')) { sel.parentNode.insertBefore(sel.nextElementSibling, sel); place(); } };
  $('#pApply').onclick = () => {
    if (!sel) return;
    const a = $('#pAnim').value;
    if (a) sel.dataset.anim = a; else sel.removeAttribute('data-anim');
    const d = $('#pDur').value.trim(), dl = $('#pDel2').value.trim();
    d ? sel.style.setProperty('--dur', parseFloat(d) + 's') : sel.style.removeProperty('--dur');
    dl ? sel.style.setProperty('--dl', parseFloat(dl) + 's') : sel.style.removeProperty('--dl');
    sel.classList.toggle('glass', $('#pGlass').checked);
    sel.classList.toggle('hover-lift', $('#pLift').checked);
    const bg = $('#pBg'); if (bg.dataset.touched) sel.style.background = bg.value;
    if ($('#pRad').value) sel.style.borderRadius = $('#pRad').value;
    if ($('#pPad').value) sel.style.padding = $('#pPad').value;
    if ($('#pCss').value.trim()) { sel.style.cssText += ';' + $('#pCss').value.trim(); $('#pCss').value = ''; }
    place();
  };
  $('#pBg').oninput = () => { $('#pBg').dataset.touched = '1'; };
  $('#pLink').onclick = () => {
    if (!sel) return;
    modal('Make it a link', [{ label: 'URL', value: 'https://' }], ([u]) => {
      if (!u) return;
      const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noreferrer'; a.style.cssText = 'color:inherit;text-decoration:none;display:block';
      sel.parentNode.insertBefore(a, sel); a.appendChild(sel); select(a);
    });
  };
  $('#pEditHtml').onclick = () => {
    if (!sel) return;
    const target = sel;
    modal('Edit HTML of the selected element (inner HTML)', [{ label: 'HTML', type: 'textarea', rows: 14, value: target.innerHTML }], ([h]) => { setHtml(target, h); place(); });
  };
  $('#pMq').onclick = () => {
    const mq = sel && sel.closest('.mq'); if (!mq) return;
    const items = [...mq.querySelectorAll('.mq-track span')].slice(0, mq.querySelectorAll('.mq-track span').length / 2).map(s => s.textContent);
    modal('Marquee', [{ label: 'Items (separate with |)', value: items.join(' | ') }, { label: 'Speed in seconds (lower = faster)', value: parseFloat(mq.style.getPropertyValue('--mq-speed')) || 25 }, { label: 'Direction: left or right', value: mq.classList.contains('rev') ? 'right' : 'left' }, { label: 'Background color (e.g. #c8ff54)', value: mq.style.background || '' }, { label: 'Text color', value: mq.style.color || '' }],
      ([t, s, d, bg, c]) => { fillMarquee(mq, t); mq.style.setProperty('--mq-speed', (parseFloat(s) || 25) + 's'); mq.classList.toggle('rev', /right/i.test(d)); bg ? mq.style.background = bg : mq.style.removeProperty('background'); c ? mq.style.color = c : mq.style.removeProperty('color'); place(); });
  };

  /* helpers */
  function setHtml(el, html) {
    el.innerHTML = html;
    el.querySelectorAll('script').forEach(o => { const n = document.createElement('script'); [...o.attributes].forEach(a => n.setAttribute(a.name, a.value)); n.textContent = o.textContent; o.replaceWith(n); });
    mkEditable(el);
  }
  function fillMarquee(mq, text) {
    const items = text.split('|').map(s => s.trim()).filter(Boolean);
    const one = items.map(i => `<span>${esc(i)}</span><span>✦</span>`).join('');
    // track = two identical halves (so translateX(-50%) loops seamlessly), each half repeated to fill wide screens
    const half = one + one;
    mq.innerHTML = `<div class="mq-track">${half}${half}</div>`;
  }
  function insertSection(html, cls = '') {
    const s = document.createElement('section'); s.className = 'plus-sec ' + cls; s.innerHTML = html;
    let anchor = sel && sel.closest('main > section');
    if (anchor) anchor.after(s); else { const c = document.getElementById('contact'); c ? c.before(s) : $('main').appendChild(s); }
    mkEditable(s); s.scrollIntoView({ behavior: 'smooth', block: 'center' }); select(s);
    return s;
  }
  const wrap = inner => `<div class="wrap">${inner}</div>`;
  const ytEmbed = u => { const m = u.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/); return m ? 'https://www.youtube.com/embed/' + m[1] : null; };

  const builders = {
    marquee() {
      modal('Marquee strip', [{ label: 'Items (separate with |)', value: 'Meta Ads | 12.1x ROAS | E-commerce | Tracking & Analytics | Growth' }], ([t]) => {
        const s = insertSection('<div class="mq"></div>', 'plus-mq-sec'); s.style.cssText = 'padding:0;border-top:0';
        fillMarquee(s.querySelector('.mq'), t || 'Your text');
      });
    },
    glass() {
      insertSection(wrap(`<div class="plus-stage"><span class="blob a"></span><span class="blob b"></span><div class="plus-grid" style="position:relative"><div class="glass glass-pad" data-anim="reveal-up"><h3>Glass card</h3><p>Click Edit text to change this. Select it to change animation or style.</p></div><div class="glass glass-pad" data-anim="reveal-up" style="--dl:.15s"><h3>Second card</h3><p>Duplicate, delete or move any card.</p></div><div class="glass glass-pad" data-anim="reveal-up" style="--dl:.3s"><h3>Third card</h3><p>Add links, numbers or anything.</p></div></div></div>`));
    },
    video() {
      modal('Video', [{ label: 'YouTube / Vimeo / .mp4 link', value: '' }, { label: 'OR upload a video file (keep it small, files are embedded in the HTML)', type: 'file', accept: 'video/*' }], ([u, f]) => {
        let h = '';
        if (f) h = `<video class="plus-video" controls preload="metadata" src="${f.data}"></video>`;
        else if (u) { const y = ytEmbed(u); if (y) h = `<iframe class="plus-video" src="${y}" allowfullscreen loading="lazy"></iframe>`; else if (/vimeo\.com\/(\d+)/.test(u)) h = `<iframe class="plus-video" src="https://player.vimeo.com/video/${u.match(/vimeo\.com\/(\d+)/)[1]}" allowfullscreen loading="lazy"></iframe>`; else h = `<video class="plus-video" controls preload="metadata" src="${esc(u)}"></video>`; }
        if (h) insertSection(wrap(h));
      });
    },
    image() {
      modal('Image', [{ label: 'Upload image', type: 'file', accept: 'image/*' }, { label: 'OR image URL', value: '' }], ([f, u]) => {
        const src = f ? f.data : u; if (src) insertSection(wrap(`<img class="plus-img" data-anim="reveal-up" src="${esc(src)}" alt="">`));
      });
    },
    buttons() {
      modal('Buttons row', [{ label: 'Buttons: text=link per line', type: 'textarea', rows: 5, value: 'View store=https://example.com\nWhatsApp=https://wa.me/201022761049' }], ([t]) => {
        const b = t.split('\n').map(l => l.trim()).filter(Boolean).map((l, i) => { const k = l.indexOf('='); const tx = k > 0 ? l.slice(0, k) : l, h = k > 0 ? l.slice(k + 1) : '#'; return `<a class="btn${i ? ' alt' : ''}" href="${esc(h)}" target="_blank" rel="noreferrer">${esc(tx)} ↗</a>`; }).join('');
        insertSection(wrap(`<div class="plus-btns">${b}</div>`));
      });
    },
    stats() {
      insertSection(wrap(`<div class="plus-stats"><div class="plus-stat" data-anim="reveal-up"><strong>12.1x</strong><span>ROAS</span></div><div class="plus-stat" data-anim="reveal-up" style="--dl:.12s"><strong>25</strong><span>Website purchases</span></div><div class="plus-stat" data-anim="reveal-up" style="--dl:.24s"><strong>588</strong><span>Conversations</span></div></div>`));
    },
    shapes() {
      insertSection(wrap(`<div class="plus-shapes"><div class="shape circle" data-anim="float"></div><div class="shape ring" data-anim="spin"></div><div class="shape blob" data-anim="pulse"></div><div class="shape square" data-anim="float" style="--dl:.4s"></div><div class="shape tri" data-anim="float"></div><div class="shape bar" data-anim="shimmer"></div></div>`));
    },
    text() {
      insertSection(wrap(`<div class="section-head"><h2 data-anim="reveal-up">New section title</h2><p>Short description. Click Edit text to change it.</p></div>`));
    },
    embed() {
      modal('Embed (Google Maps, Calendly, Typeform...)', [{ label: 'URL to embed', value: 'https://' }, { label: 'Height in px', value: '480' }], ([u, h]) => { if (u && u !== 'https://') insertSection(wrap(`<iframe class="plus-embed" src="${esc(u)}" style="height:${parseInt(h) || 480}px" loading="lazy"></iframe>`)); });
    },
    html() {
      modal('Custom HTML / CSS / JS (paste code from Claude)', [{ label: 'Code (<style> and <script> are allowed)', type: 'textarea', rows: 14, value: '<div class="glass glass-pad"><h3>Hello</h3><p>Replace this with your own code.</p></div>' }], ([h]) => {
        if (!h.trim()) return; const s = insertSection(wrap('<div class="cb"></div>')); setHtml(s.querySelector('.cb'), h);
      });
    }
  };
  panel.querySelectorAll('[data-add]').forEach(b => b.onclick = () => builders[b.dataset.add]());

  /* button in the top bar (once) */
  const bar = $('#editorBar');
  if (bar && !$('#plusBtn')) {
    const b = document.createElement('button'); b.id = 'plusBtn'; b.className = 'edit-btn primary editor-ui'; b.type = 'button'; b.textContent = '✨ Blocks & Animations';
    b.onclick = () => { panel.style.display = panel.style.display === 'none' ? 'block' : 'none'; };
    bar.insertBefore(b, $('#saveHtml') || null);
  }
  panel.style.display = 'block';
})();
