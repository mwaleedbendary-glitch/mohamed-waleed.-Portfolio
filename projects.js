/* projects.js — Projects manager + advanced case-study features
   PUBLIC:  re-renders case studies from site-data.js with extra fields
            (tags, links/buttons, video, challenge/outcome, testimonial, featured badge, reversed layout),
            + lightbox for images, count-up numbers, optional category filter.
   ?edit:   adds a "Projects" manager (add / edit / delete / reorder, upload+compress images,
            results, buttons, video...) and "Export site-data.js".
   Load AFTER site-data.js and plus.js. */
(() => {
  const editing = new URLSearchParams(location.search).has('edit') || location.hash === '#edit';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (s, r = document) => r.querySelector(s);
  const yt = u => { const m = String(u).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/); return m ? 'https://www.youtube.com/embed/' + m[1] : null; };
  const vimeo = u => { const m = String(u).match(/vimeo\.com\/(\d+)/); return m ? 'https://player.vimeo.com/video/' + m[1] : null; };

  let data = window.PORTFOLIO_DATA ? JSON.parse(JSON.stringify(window.PORTFOLIO_DATA)) : null;
  let draft = false;
  if (editing) { try { const x = localStorage.getItem('portfolio-plus-data'); if (x) { data = JSON.parse(x); draft = true; } } catch (e) { } }
  if (!data) { if (!editing) return; data = { settings: {}, contacts: [], projects: [] }; }
  data.settings = data.settings || {}; data.contacts = data.contacts || []; data.projects = data.projects || [];
  const norm = p => { p.media = p.media || []; p.metrics = p.metrics || []; p.links = p.links || []; p.tags = Array.isArray(p.tags) ? p.tags : []; return p; };
  data.projects.forEach(norm);

  /* ---------- CSS ---------- */
  if (!$('#proj-css')) {
    const st = document.createElement('style'); st.id = 'proj-css';
    st.textContent = `
.case.rev .case-copy{order:2}
.case.no-media{grid-template-columns:1fr;min-height:0}.case.no-media .case-media{display:none}html.studio-on .case.no-media .case-media{display:grid;grid-template-columns:repeat(auto-fill,minmax(90px,1fr));min-height:0;opacity:.7}
.case-media.m-stack{display:flex;flex-direction:column;gap:6px;min-height:0}.case-media.m-stack img{height:auto;min-height:0;object-fit:contain}
.case-media.m-slider{display:flex;gap:6px;overflow-x:auto;scroll-snap-type:x mandatory;min-height:0;align-items:center}.case-media.m-slider img{flex:0 0 100%;height:auto;max-height:460px;min-height:0;object-fit:contain;scroll-snap-align:center}
.case-media.fit-contain img{object-fit:contain!important;background:#0b0d11}
.case{overflow:hidden;min-width:0;max-width:100%}.case-media{min-width:0;max-width:100%;overflow:hidden}.case-media img,.case-media figure{max-width:100%!important;translate:none!important}
html,body{max-width:100%;overflow-x:clip}
.case-media.m-cards,.case-media.m-hover{display:block;padding:16px}
.case-media.m-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:14px;align-content:center}
.mc{margin:0;position:relative;border-radius:16px;overflow:hidden;aspect-ratio:var(--r,4/5);padding:8px;transition:transform .3s,box-shadow .3s}
.mc img{width:100%;height:100%;min-height:0!important;border-radius:10px;object-fit:cover;background:#12151c;display:block;cursor:zoom-in}
.case-media.fit-contain .mc img{object-fit:contain!important}
.mc:hover{transform:translateY(-4px);box-shadow:0 14px 34px rgba(0,0,0,.45)}
.cs-glass .mc{background:rgba(255,255,255,.07);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.16)}
.cs-solid .mc{background:#171b24;border:1px solid #262c3a}
.cs-outline .mc{background:transparent;border:1px solid var(--accent,#c8ff54);padding:6px}
.cs-plain .mc{background:none;border:0;padding:0}
.m-hover{position:relative}
.mh-cover{position:relative;border-radius:16px;overflow:hidden;aspect-ratio:var(--r,4/5);max-height:560px;margin:0 auto;cursor:zoom-in;border:1px solid rgba(255,255,255,.14)}
.mh-cover img{width:100%;height:100%;object-fit:cover;display:block;min-height:0!important}
.case-media.fit-contain .mh-cover img{object-fit:contain!important;background:#12151c}
.mh-n{position:absolute;right:10px;bottom:10px;background:rgba(0,0,0,.65);color:#fff;border-radius:999px;padding:4px 10px;font-size:12px;backdrop-filter:blur(6px)}
.mh-more{position:absolute;inset:16px;display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:10px;align-content:center;padding:12px;border-radius:16px;background:rgba(10,12,16,.72);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);opacity:0;pointer-events:none;transform:scale(.96);transition:opacity .25s,transform .25s;overflow:auto}
.mh-more .mc{aspect-ratio:1/1;padding:4px}
@media(hover:hover){.m-hover:hover .mh-more{opacity:1;pointer-events:auto;transform:none}}
@media(max-width:600px){.case-media.m-cards{grid-template-columns:repeat(2,1fr);padding:10px;gap:10px}.case-media.m-hover{padding:10px}}
.case-media.m-cards .mc:only-child{grid-column:1/-1;max-width:640px;width:100%;justify-self:center;aspect-ratio:auto!important}.case-media.m-cards .mc:only-child img{height:auto;object-fit:contain;max-height:560px}
.case-media.m-cards:has(.mc:only-child){align-content:center}
.case-media.m-cards:not(:has(img)),.case-media.m-hover:not(:has(img)){display:none}
@media(max-width:800px){.case-media.m-cards,.case-media.m-hover,.case-media.m-grid{min-height:0!important}.case-media.m-cards .mc{aspect-ratio:var(--r,4/5)}}
.case-media.fit-contain{align-content:center}.case-media.fit-contain.single img{height:auto;max-height:620px;min-height:0}
.case-media.m-grid:not(.single){display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;padding:12px;align-content:center;align-items:stretch}
.case-media.m-grid:not(.single) img{width:100%;height:auto;aspect-ratio:1/1;min-height:0;border-radius:10px;object-fit:cover;background:#151922;border:1px solid rgba(255,255,255,.08);transition:transform .25s,filter .25s}
.case-media.m-grid.fit-contain:not(.single) img{object-fit:contain!important}
.case-media.m-grid:not(.single) img:hover{transform:scale(1.03)}
@media(max-width:600px){.case-media.m-grid:not(.single){grid-template-columns:repeat(2,1fr);padding:10px;gap:8px}}
@media(max-width:800px){.case.rev .case-copy{order:0}}
.social-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:20px}.social-row a{display:inline-flex;align-items:center;padding:9px 16px;border-radius:99px;font:600 14px 'Instrument Sans',system-ui,sans-serif;text-decoration:none;transition:transform .25s,background .25s,color .25s,border-color .25s}
.contact-box .social-row a{color:#fff;border:1px solid rgba(255,255,255,.55)}.contact-box .social-row a:hover{background:#fff;color:var(--lime,#2D5BFF);transform:translateY(-3px)}
.footer .social-row{margin:0}.footer .social-row a{color:var(--muted,#56607A);border:1px solid var(--line,#D8DEEA);padding:6px 12px;font-size:13px}.footer .social-row a:hover{color:var(--lime,#2D5BFF);border-color:var(--lime,#2D5BFF);transform:translateY(-2px)}
.case[hidden]{display:none!important}.case.is-hidden{opacity:.4;outline:2px dashed #c8ff54}
.case-media.m-cards{grid-template-columns:var(--tpl,repeat(auto-fit,minmax(170px,1fr)));gap:var(--gap,14px)}
.case-media.m-grid:not(.single){grid-template-columns:var(--tpl,repeat(auto-fit,minmax(150px,1fr)));gap:var(--gap,10px)}
.mc{border-radius:var(--rad,16px)}.mc img{object-position:var(--pos,center);border-radius:calc(var(--rad,16px) - 6px)}
@media(max-width:600px){.case-media.m-cards{grid-template-columns:repeat(var(--colsm,2),1fr)}.case-media.m-grid:not(.single){grid-template-columns:repeat(var(--colsm,2),1fr)}}
.proj-tags{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 20px}.proj-tags span{border:1px solid var(--line);border-radius:99px;padding:4px 10px;font-size:12px;color:var(--muted)}
.proj-badge{display:inline-block;margin-left:10px;background:var(--lime);color:#10130b;border-radius:99px;padding:2px 9px;font-size:10px;letter-spacing:.06em}
.proj-quote{margin:22px 0 0;padding:14px 18px;border-left:3px solid var(--lime);background:rgba(255,255,255,.03);color:var(--text);font-size:15px;font-style:italic}.proj-quote cite{display:block;margin-top:6px;font-size:12px;color:var(--muted);font-style:normal}
.proj-video{width:100%;aspect-ratio:16/9;margin-top:18px;border-radius:8px;border:0;background:#000;display:block}
.case .actions{margin-top:22px}
.work-filter{display:flex;flex-wrap:wrap;gap:8px;margin:-10px 0 22px}.work-filter button{border:1px solid var(--line);background:transparent;color:var(--muted);border-radius:99px;padding:8px 14px;font:600 13px Manrope,sans-serif;cursor:pointer}.work-filter button.on,.work-filter button:hover{border-color:var(--lime);color:var(--lime)}
html:not(.edit-on) .case-media img.zoomable{cursor:zoom-in}
#lightbox{position:fixed;inset:0;z-index:300;background:rgba(0,0,0,.92);display:grid;place-items:center;padding:20px;cursor:zoom-out}#lightbox img{max-width:100%;max-height:92vh;object-fit:contain;border-radius:6px}#lightbox button{position:fixed;top:50%;transform:translateY(-50%);border:0;background:rgba(255,255,255,.14);color:#fff;width:46px;height:46px;border-radius:50%;font-size:22px;cursor:pointer}#lightbox .lb-p{left:16px}#lightbox .lb-n{right:16px}
/* manager */
#projModal{position:fixed;inset:0;z-index:2147483050;background:rgba(0,0,0,.6);display:none;place-items:center;padding:14px;font:13px/1.4 Manrope,sans-serif;color:#10130b}
#projModal .pm-box{background:#f5f5f2;border:2px solid #c8ff54;border-radius:14px;width:min(1080px,100%);height:min(86vh,820px);display:flex;flex-direction:column;overflow:hidden}
#projModal .pm-head{display:flex;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid #ccc}#projModal .pm-head b{font-size:16px;margin-right:auto}#projModal .pm-head span{color:#555;font-size:12px}
#projModal .pm-body{flex:1;display:grid;grid-template-columns:250px 1fr;min-height:0}
#projModal aside{border-right:1px solid #ccc;padding:12px;overflow:auto}#projModal section{padding:14px 18px;overflow:auto}
#projModal button{border:1px solid #b4b7b0;background:#fff;color:#10130b;border-radius:7px;padding:6px 9px;cursor:pointer;font:600 12px Manrope}#projModal button:hover{border-color:#10130b}#projModal button.p{background:#10130b;color:#c8ff54;border-color:#10130b}#projModal button.d{background:#ff6565;border-color:#ff6565;color:#1a0808}
#projModal .pm-actions{display:flex;gap:5px;flex-wrap:wrap;margin-bottom:10px}
#projModal .pm-item{padding:9px 10px;border:1px solid #ccc;border-radius:8px;margin:5px 0;cursor:pointer;background:#fff}#projModal .pm-item.on{border-color:#10130b;background:#eef9d0}#projModal .pm-item small{display:block;color:#666}#projModal .pm-grip{cursor:grab;color:#888}#projModal .pm-mv{display:flex;gap:4px}#projModal .pm-mv b{border:1px solid #b4b7b0;border-radius:6px;padding:2px 8px;cursor:pointer;background:#fff}#projModal .pm-mv b:hover{border-color:#10130b;background:#eef9d0}
#projModal label{display:block;margin:9px 0;font-weight:700;font-size:12px}#projModal input:not([type=checkbox]),#projModal textarea{display:block;width:100%;margin-top:4px;padding:8px;border:1px solid #bbb;border-radius:6px;background:#fff;color:#10130b;font:13px Manrope,sans-serif}
#projModal .pm-grid{display:grid;grid-template-columns:1fr 1fr;gap:0 14px}#projModal .pm-chk{display:flex;gap:6px;align-items:center;font-weight:600}
#projModal h4{margin:18px 0 6px;font-size:13px;border-top:1px solid #ddd;padding-top:12px}
#projModal [hidden]{display:none!important}
#projModal .pm-row{display:grid;grid-template-columns:1fr 1.4fr auto;gap:6px;margin:5px 0;align-items:center}#projModal .pm-row input{margin:0!important}
#projModal .pm-media{display:grid;grid-template-columns:64px 1fr auto;gap:8px;align-items:center;margin:6px 0;border:1px solid #ddd;border-radius:8px;padding:6px;background:#fff}#projModal .pm-media img{width:64px;height:46px;object-fit:cover;border-radius:5px}#projModal .pm-media div{display:flex;gap:4px}
#projModal .pm-foot{display:flex;gap:8px;align-items:center;padding:10px 16px;border-top:1px solid #ccc;flex-wrap:wrap}#projModal .pm-foot small{color:#555;flex:1;min-width:220px}
@media(max-width:800px){#projModal .pm-body{grid-template-columns:1fr}#projModal aside{border-right:0;border-bottom:1px solid #ccc;max-height:180px}#projModal .pm-grid{grid-template-columns:1fr}}`;
    document.head.appendChild(st);
  }

  /* ---------- render case studies ---------- */
  function caseEl(p, n) {
    const media = (p.media || []).filter(Boolean);
    const mode = p.mediaMode || 'cards', fit = p.mediaFit || 'contain', cs = p.cardStyle || 'glass', ratio = p.tileRatio || '4/5';
    const im1 = s => `<img class="zoomable" data-lb loading="lazy" onerror="var f=this.closest('figure');(f||this).style.display='none'" src="${esc(s)}" alt="${esc(p.title)}"${p.mediaHeight && mode === 'grid' ? ` style="height:${parseInt(p.mediaHeight) || 0}px"` : ''}>`;
    let imgs = media.map(im1).join('');
    if (mode === 'cards') imgs = media.map(s => `<figure class="mc">${im1(s)}</figure>`).join('');
    if (mode === 'hover' && media.length) imgs = `<div class="mh-cover" data-lb-open><img loading="lazy" src="${esc(media[0])}" alt="${esc(p.title)}">${media.length > 1 ? `<span class="mh-n">+${media.length - 1}</span>` : ''}</div>` + (media.length > 1 ? `<div class="mh-more">${media.map(s => `<figure class="mc">${im1(s)}</figure>`).join('')}</div>` : '');
    const btnG = mode === 'button' && media.length ? `<button type="button" class="btn alt" data-lb-open>🖼 ${esc(p.galleryLabel || 'عرض الصور')} (${media.length})</button>` : '';
    const metrics = (p.metrics || []).map(m => `<div class="result"><strong>${esc(m.value)}</strong><small>${esc(m.label)}</small></div>`).join('');
    let vid = '';
    if (p.video) { const e = yt(p.video) || vimeo(p.video); vid = e ? `<iframe class="proj-video" src="${e}" allowfullscreen loading="lazy"></iframe>` : `<video class="proj-video" controls preload="metadata" src="${esc(p.video)}"></video>`; }
    const fixHref = h => { h = String(h || '').trim(); return /^(https?:|mailto:|tel:|\/|#)/i.test(h) || /^[\w-]+\.html/i.test(h) ? h : 'https://' + h; };
    const links = (p.links || []).filter(l => l && l.href && l.href.trim() && l.href.trim() !== 'https://').map((l, i) => `<a class="btn${i ? ' alt' : ''}" href="${esc(fixHref(l.href))}" target="_blank" rel="noreferrer">${esc(l.label || 'Open')} ↗</a>`).join('')
      + (p.showBrandPage ? `<a class="btn alt" href="brand.html?brand=${encodeURIComponent(p.id)}" target="_blank" rel="noreferrer">More from this brand ↗</a>` : '') + btnG;
    const n_ = parseInt(p.cols) || 0, mvars = (n_ ? `;--tpl:repeat(${n_},1fr);--colsm:${n_ > 1 ? 2 : 1}` : '') + (p.gap !== undefined && p.gap !== '' ? `;--gap:${parseInt(p.gap) || 0}px` : '') + (p.radius !== undefined && p.radius !== '' ? `;--rad:${parseInt(p.radius) || 0}px` : '') + (p.mediaPos ? `;--pos:${esc(p.mediaPos)}` : '');
    const SPL = { '40/60': '4fr 6fr', '50/50': '1fr 1fr', '60/40': '6fr 4fr', '35/65': '35fr 65fr' };
    const row = (k, v) => v ? `<div><b>${k}</b><span>${esc(v)}</span></div>` : '';
    const a = document.createElement('article');
    a.className = 'case' + (p.reverse ? ' rev' : '') + (mode === 'button' ? ' no-media' : ''); a.setAttribute('data-lbgroup', '');
    a.dataset.cat = p.category || ''; if (SPL[p.split]) a.style.setProperty('--split', SPL[p.split]); if (p.hidden) { if (editing) a.classList.add('is-hidden'); else a.hidden = true; } a.dataset.anim = 'reveal-up';
    a.innerHTML = `<div class="case-copy"><div class="tag">${esc(p.category || 'project')}${p.featured ? '<span class="proj-badge">FEATURED</span>' : ''}</div><h3>${esc(p.title)}</h3><p class="summary">${esc(p.summary)}</p>${(p.tags || []).length ? `<div class="proj-tags">${p.tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}<div class="case-details">${row('Role', p.role)}${row('Challenge', p.challenge)}${row('Work', p.description)}${row('Outcome', p.outcome)}${row('Brand', p.brand)}</div>${metrics ? `<div class="results">${metrics}</div>` : ''}${p.quote ? `<blockquote class="proj-quote">“${esc(p.quote)}”${p.quoteBy ? `<cite>— ${esc(p.quoteBy)}</cite>` : ''}</blockquote>` : ''}${vid}${links ? `<div class="actions">${links}</div>` : ''}</div><div class="case-media ${mode === 'grid' && media.length <= 1 ? 'single' : ''} m-${mode} fit-${fit} cs-${cs}" style="--r:${esc(ratio)}${mvars}">${imgs || '<div class="muted" style="padding:30px">No media added yet.</div>'}</div>`;
    return a;
  }
  function renderWork(force) {
    const work = $('#work .wrap'); if (!work) return;
    $('#work').removeAttribute('data-frozen'); /* cards always come from the data: manual per-card HTML is no longer used */
    if (!data.settings.fitV2) { (data.projects || []).forEach(q => { if (q.mediaFit === 'cover') q.mediaFit = 'contain'; }); data.settings.fitV2 = 1; } /* one-time: older versions saved 'cover' by accident */
    document.dispatchEvent(new Event('proj-render-start'));
    work.querySelectorAll('.case,.work-filter').forEach(x => x.remove());
    const cats = [...new Set(data.projects.map(p => p.category).filter(Boolean))];
    if (data.settings.workFilter && cats.length > 1) {
      const f = document.createElement('div'); f.className = 'work-filter';
      f.innerHTML = ['All', ...cats].map((c, i) => `<button type="button" data-c="${i ? esc(c) : ''}" class="${i ? '' : 'on'}">${esc(c)}</button>`).join('');
      f.onclick = e => { const b = e.target.closest('button'); if (!b) return; f.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); work.querySelectorAll('.case').forEach(c => c.style.display = (!b.dataset.c || c.dataset.cat === b.dataset.c) ? '' : 'none'); };
      work.appendChild(f);
    }
    data.projects.forEach((p, i) => work.appendChild(caseEl(p, i)));
    if (!editing) { initCount(); window.__plusWatch && window.__plusWatch(); }
    document.dispatchEvent(new Event('proj-render-end'));
  }
  window.__projRender = renderWork;

  /* ---------- count-up (public) ---------- */
  function initCount() {
    if (!('IntersectionObserver' in window) || (window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches)) return;
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; io.unobserve(e.target);
      const el = e.target, t = el.textContent, m = t.match(/^(\D*)([\d,]*\.?\d+)(.*)$/); if (!m) return;
      const end = parseFloat(m[2].replace(/,/g, '')), dec = (m[2].split('.')[1] || '').length, t0 = performance.now(), dur = 1000;
      const step = now => { const k = Math.min(1, (now - t0) / dur), v = end * (1 - Math.pow(1 - k, 3)); el.textContent = m[1] + v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: m[2].includes(',') }) + m[3]; if (k < 1) requestAnimationFrame(step); else el.textContent = t; };
      requestAnimationFrame(step);
    }), { threshold: .6 });
    document.querySelectorAll('.case .result strong').forEach(el => io.observe(el));
  }

  renderWork();
  const fixUrl = h => { h = String(h || '').trim(); return /^(https?:|mailto:|tel:|\/|#)/i.test(h) ? h : 'https://' + h; };
  const hostOf = h => { try { return new URL(fixUrl(h)).hostname.replace(/^www\./, ''); } catch (e) { return 'Link'; } };
  function renderSocial() {
    document.querySelectorAll('[data-social]').forEach(n => n.remove());
    const items = ((data.settings && data.settings.social) || []).filter(s => s && s.href && s.href.trim() && s.href.trim() !== 'https://');
    if (!items.length) return;
    const html = items.map(s => `<a href="${esc(fixUrl(s.href))}" target="_blank" rel="noreferrer">${esc(s.label || hostOf(s.href))}</a>`).join('');
    const mk = () => { const d = document.createElement('div'); d.className = 'social-row'; d.setAttribute('data-social', ''); d.setAttribute('contenteditable', 'false'); d.innerHTML = html; return d; };
    const box = document.querySelector('#contact .contact-box > div:last-child'); if (box) box.appendChild(mk());
    const f = document.querySelector('footer .footer'); if (f) f.appendChild(mk());
  }
  renderSocial();
  if (!editing) return;

  /* ================= EDIT MODE: Projects manager ================= */
  let cur = 0, t = null, soc = false;
  const saveDraft = () => { try { localStorage.setItem('portfolio-plus-data', JSON.stringify(data)); window.__projChanged && window.__projChanged(); } catch (e) { alert('Browser storage is full (too many large images). Export site-data.js now.'); } };
  const sizeKB = () => Math.round(JSON.stringify(data).length / 1024);
  function commit(structural) { if (isFrozen() && !askedFrozen) { askedFrozen = true; if (confirm('The Work section was edited manually in Studio, so it ignores this manager.\n\nRebuild it from the projects list now? (manual changes to Work will be replaced)')) unfreezeWork(); } clearTimeout(t); t = setTimeout(() => { renderWork(); saveDraft(); $('#pmStatus').textContent = 'Draft saved · data size ≈ ' + sizeKB() + ' KB'; }, 150); if (structural) { list(); form(); } else list(); }
  const slug = s => (s || 'project').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'project';
  const uid = base => { let id = slug(base), n = 2; while (data.projects.some(p => p.id === id)) id = slug(base) + '-' + n++; return id; };

  const mgr = document.createElement('div'); mgr.id = 'projModal'; mgr.className = 'editor-ui';
  mgr.innerHTML = `<div class="pm-box"><div class="pm-head"><b>Projects manager</b><span id="pmStatus"></span><button id="pmSoc" type="button">🌐 Social links</button><button id="pmClose" type="button" class="d">Close ×</button></div>
<div class="pm-body"><aside><div id="pmFrozen" style="display:none;margin-bottom:10px;padding:9px;border-radius:8px;background:#fff3cd;border:1px solid #e0b100;font-size:12px;line-height:1.45">⚠ The <b>Work</b> section was edited by hand in Studio, so it is frozen and <b>ignores this manager</b>. <button id="pmUnfreeze" type="button" class="p" style="margin-top:6px">Unfreeze &amp; rebuild from projects</button></div><div class="pm-actions"><button id="pmNew" class="p" type="button">+ New project</button><button id="pmDup" type="button">Duplicate</button><button id="pmUp" type="button">↑</button><button id="pmDown" type="button">↓</button><button id="pmDel" class="d" type="button">Delete</button></div><div id="pmList"></div><label class="pm-chk" style="margin-top:14px"><input type="checkbox" id="pmFilter"> Show category filter on the site</label></aside><section id="pmForm"></section></div>
<div class="pm-foot"><button id="pmExport" class="p" type="button">⬇ Export site-data.js</button><button id="pmImport" type="button">Import</button><button id="pmReset" type="button">Reset draft</button><input type="file" id="pmImportFile" accept=".js,.json" hidden><small>Changes show live behind this window. Export, then upload the new <b>site-data.js</b> to GitHub (next to index.html).</small></div></div>`;
  document.body.appendChild(mgr);
  const F = $('#pmForm', mgr), L = $('#pmList', mgr);

  function list() {
    L.innerHTML = data.projects.map((p, i) => `<div class="pm-item ${i === cur ? 'on' : ''}" draggable="true" data-i="${i}"><div style="display:flex;gap:8px;align-items:center"><span class="pm-grip" title="Drag to reorder">⠿</span><div style="flex:1;min-width:0">${esc(p.title || 'Untitled')}<small>${esc(p.category || '')}</small></div><span class="pm-mv"><b data-mv="-1" title="Move up">↑</b><b data-mv="1" title="Move down">↓</b></span></div></div>`).join('') || '<small>No projects yet.</small>';
    $('#pmFilter', mgr).checked = !!data.settings.workFilter;
  }
  const fld = (p, k, label, ta) => ta ? `<label>${label}<textarea data-k="${k}" rows="3">${esc(p[k] || '')}</textarea></label>` : `<label>${label}<input data-k="${k}" value="${esc(p[k] || '')}"></label>`;
  const sc = () => (data.settings.social = data.settings.social || []);
  const SOC_PRESETS = [['Facebook', 'Facebook'], ['TikTok', 'TikTok'], ['LinkedIn', 'LinkedIn'], ['Instagram', 'Instagram'], ['YouTube', 'YouTube'], ['X (Twitter)', 'X'], ['Behance', 'Behance'], ['Website', 'Website']];
  function socForm() {
    return `<h3 style="margin:0 0 6px">🌐 Social media and websites</h3><p style="color:#555;margin:0 0 10px">These links show in the Contact section and the footer. Add as many as you like, then reorder or delete them.</p>
${sc().map((s, i) => `<div class="pm-row" data-si="${i}" style="grid-template-columns:1fr 1.6fr auto auto auto"><input data-f="label" placeholder="Name (Facebook)" value="${esc(s.label)}"><input data-f="href" placeholder="https://" value="${esc(s.href)}"><button type="button" data-sa="up">↑</button><button type="button" data-sa="down">↓</button><button type="button" data-sa="del" class="d">×</button></div>`).join('') || '<p style="color:#555">No links yet. Add one below.</p>'}
<div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:10px">${SOC_PRESETS.map(([n, l]) => `<button type="button" data-sa="add" data-l="${l}">+ ${n}</button>`).join('')}<button type="button" data-sa="add" data-l="">+ Any link</button></div>`;
  }
  function socChanged(structural) { renderSocial(); saveDraft(); $('#pmStatus').textContent = 'Social links saved in this browser'; if (structural) form(); }
  function form() {
    if (soc) { F.innerHTML = socForm(); return; }
    const p = data.projects[cur];
    if (!p) { F.innerHTML = '<p>No projects. Click <b>+ New project</b>.</p>'; return; }
    F.innerHTML = `<div class="pm-grid">${fld(p, 'title', 'Project title')}${fld(p, 'brand', 'Brand / client')}${fld(p, 'category', 'Category label (e.g. paid acquisition)')}<label>Tags (comma separated)<input data-k="tags" value="${esc(p.tags.join(', '))}"></label></div>
${fld(p, 'summary', 'One-sentence context', 1)}
<div class="pm-grid">${fld(p, 'role', 'My role')}${fld(p, 'challenge', 'Challenge (optional)')}</div>
${fld(p, 'description', 'Work delivered', 1)}${fld(p, 'outcome', 'Outcome (optional)', 1)}
<div class="pm-grid"><label class="pm-chk"><input type="checkbox" data-b="featured" ${p.featured ? 'checked' : ''}> Featured badge</label><label class="pm-chk"><input type="checkbox" data-b="reverse" ${p.reverse ? 'checked' : ''}> Flip layout (images on the left)</label><label class="pm-chk"><input type="checkbox" data-b="showBrandPage" ${p.showBrandPage ? 'checked' : ''}> Show "More from this brand" button (brand.html)</label></div>
<h4>Results / numbers (count up when visible)</h4>${p.metrics.map((m, i) => `<div class="pm-row" data-t="m" data-i="${i}"><input data-f="value" placeholder="12.1x" value="${esc(m.value)}"><input data-f="label" placeholder="ROAS, campaign 1" value="${esc(m.label)}"><button type="button" data-act="del" class="d">×</button></div>`).join('')}<button type="button" data-act="addm">+ Add result</button>
<h4>Buttons / links (store, website, case file...)</h4>${p.links.map((m, i) => `<div class="pm-row" data-t="l" data-i="${i}"><input data-f="label" placeholder="View store" value="${esc(m.label)}"><input data-f="href" placeholder="https://" value="${esc(m.href)}"><button type="button" data-act="del" class="d">×</button></div>`).join('')}<div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:4px"><button type="button" data-act="addlp" data-l="Visit website">+ Website</button><button type="button" data-act="addlp" data-l="Instagram">+ Instagram</button><button type="button" data-act="addlp" data-l="Facebook">+ Facebook</button><button type="button" data-act="addlp" data-l="WhatsApp">+ WhatsApp</button><button type="button" data-act="addl">+ Any link</button></div>
<h4>How images are shown</h4><div class="pm-grid"><label>Display style<select data-k="mediaMode" style="display:block;width:100%;margin-top:4px;padding:8px;border:1px solid #bbb;border-radius:6px">${[['cards', '🃏 Each image in its own card (recommended)'], ['hover', '🖼 One card — hover to reveal the rest'], ['grid', 'Plain grid'], ['stack', 'Stacked — full images, no crop'], ['slider', 'Slider (swipe)'], ['button', 'Small button “View images” → opens gallery']].map(([v, n]) => `<option value="${v}"${(p.mediaMode || 'cards') === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label><label>Image fit<select data-k="mediaFit" style="display:block;width:100%;margin-top:4px;padding:8px;border:1px solid #bbb;border-radius:6px">${[['cover', 'Fill the card (may crop edges)'], ['contain', 'Show whole image (no crop)']].map(([v, n]) => `<option value="${v}"${(p.mediaFit || 'contain') === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label><label>Card style<select data-k="cardStyle" style="display:block;width:100%;margin-top:4px;padding:8px;border:1px solid #bbb;border-radius:6px">${[['glass', 'Glass'], ['solid', 'Solid dark'], ['outline', 'Outline'], ['plain', 'No frame']].map(([v, n]) => `<option value="${v}"${(p.cardStyle || 'glass') === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label><label>Card shape<select data-k="tileRatio" style="display:block;width:100%;margin-top:4px;padding:8px;border:1px solid #bbb;border-radius:6px">${[['4/5', 'Portrait 4:5'], ['1/1', 'Square'], ['4/3', 'Landscape 4:3'], ['16/9', 'Wide 16:9'], ['3/4', 'Tall 3:4']].map(([v, n]) => `<option value="${v}"${(p.tileRatio || '4/5') === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>${fld(p, 'galleryLabel', 'Gallery button text (button style)')}${fld(p, 'mediaHeight', 'Image height in px (grid style, optional)')}</div>
<h4>Layout and image control</h4><div class="pm-grid">${[['cols','Images per row',[['','Automatic'],['1','1 (big)'],['2','2'],['3','3'],['4','4']]],['gap','Space between images',[['','Default'],['4','Tight'],['10','Small'],['20','Wide'],['32','Very wide']]],['radius','Image corners',[['','Default'],['0','Square'],['10','Soft'],['20','Round'],['32','Very round']]],['mediaPos','Crop focus (when filling)',[['','Center'],['top','Top'],['bottom','Bottom']]],['split','Text vs images width',[['','Equal'],['40/60','More room for images'],['35/65','Mostly images'],['60/40','More room for text']]]].map(([k, n, o]) => `<label>${n}<select data-k="${k}" style="display:block;width:100%;margin-top:4px;padding:8px;border:1px solid #bbb;border-radius:6px">${o.map(([v, t]) => `<option value="${v}"${String(p[k] === undefined ? '' : p[k]) === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`).join('')}<label class="pm-chk"><input type="checkbox" data-b="hidden" ${p.hidden ? 'checked' : ''}> Hide this project from the site (keep it saved)</label></div>
<h4>Video (YouTube / Vimeo / direct .mp4 link)</h4>${fld(p, 'video', 'Video URL')}
<h4>Testimonial (optional)</h4>${fld(p, 'quote', 'Client quote', 1)}${fld(p, 'quoteBy', 'Quote by')}
<h4>Images (click one on the site to zoom)</h4>${p.media.map((s, i) => `<div class="pm-media" data-t="i" data-i="${i}"><img src="${esc(s)}" alt=""><input data-f="src" value="${s.startsWith('data:') ? '(uploaded image)' : esc(s)}" ${s.startsWith('data:') ? 'readonly' : ''}><div><button type="button" data-act="up">↑</button><button type="button" data-act="down">↓</button><button type="button" data-act="del" class="d">×</button></div></div>`).join('')}
<div class="pm-row" style="grid-template-columns:1fr auto auto"><input id="pmImgUrl" placeholder="Image URL or assets/image-9.jpg"><button type="button" data-act="addurl">Add URL</button><button type="button" data-act="upload">Upload images…</button></div><input id="pmImgFile" type="file" accept="image/*" multiple hidden>
<small style="color:#555">Uploaded images are resized to max 1400px and compressed before being stored in site-data.js. Prefer uploading big images to your repo (assets/) and adding the path.</small>`;
  }

  F.addEventListener('input', e => {
    if (soc) { const r = e.target.closest('[data-si]'); if (r && e.target.dataset.f) { sc()[+r.dataset.si][e.target.dataset.f] = e.target.value; socChanged(false); } return; }
    const p = data.projects[cur]; if (!p) return; const el = e.target;
    if (el.dataset.k) { const k = el.dataset.k; p[k] = k === 'tags' ? el.value.split(',').map(s => s.trim()).filter(Boolean) : el.value; commit(false); return; }
    if (el.dataset.b) { p[el.dataset.b] = el.checked; commit(false); return; }
    const row = el.closest('[data-t]'); if (!row || !el.dataset.f) return; const i = +row.dataset.i, ty = row.dataset.t;
    if (ty === 'm') p.metrics[i][el.dataset.f] = el.value; else if (ty === 'l') p.links[i][el.dataset.f] = el.value; else if (ty === 'i' && !el.readOnly) p.media[i] = el.value;
    commit(false);
  });
  F.addEventListener('click', async e => {
    if (soc) { const b = e.target.closest('button[data-sa]'); if (!b) return; const r = b.closest('[data-si]'), i = r ? +r.dataset.si : -1, a = b.dataset.sa, s = sc();
      if (a === 'add') s.push({ label: b.dataset.l, href: 'https://' }); else if (a === 'del') s.splice(i, 1); else if (a === 'up' && i > 0) [s[i - 1], s[i]] = [s[i], s[i - 1]]; else if (a === 'down' && i < s.length - 1) [s[i + 1], s[i]] = [s[i], s[i + 1]];
      socChanged(true); return; }
    const b = e.target.closest('button[data-act]'); if (!b) return; const p = data.projects[cur]; if (!p) return; const act = b.dataset.act, row = b.closest('[data-t]'), i = row ? +row.dataset.i : -1, ty = row && row.dataset.t;
    const arr = ty === 'm' ? p.metrics : ty === 'l' ? p.links : p.media;
    if (act === 'addm') p.metrics.push({ value: '', label: '' });
    else if (act === 'addl') p.links.push({ label: '', href: 'https://' });
    else if (act === 'addlp') p.links.push({ label: b.dataset.l, href: 'https://' });
    else if (act === 'del') arr.splice(i, 1);
    else if (act === 'up' && i > 0) [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
    else if (act === 'down' && i < arr.length - 1) [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]];
    else if (act === 'addurl') { const u = $('#pmImgUrl', mgr).value.trim(); if (!u) return; p.media.push(u); }
    else if (act === 'upload') { $('#pmImgFile', mgr).click(); return; }
    commit(true);
  });
  F.addEventListener('change', e => { const el = e.target; if (el.tagName === 'SELECT' && el.dataset.k) { const pp = data.projects[cur]; if (pp) { pp[el.dataset.k] = el.value; commit(false); } } });
  F.addEventListener('change', async e => {
    if (e.target.id !== 'pmImgFile') return; const p = data.projects[cur]; if (!p) return;
    $('#pmStatus').textContent = 'Compressing images…';
    for (const f of e.target.files) { const d = await toData(f); if (d) p.media.push(d); }
    e.target.value = ''; commit(true);
  });
  function toData(f, max = 1400) {
    return new Promise(res => {
      if (!/^image\/(png|jpe?g|webp)$/.test(f.type)) { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(f); return; }
      const url = URL.createObjectURL(f), im = new Image();
      im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', .82)); };
      im.onerror = () => res(null); im.src = url;
    });
  }

  function moveProj(i, j) { const n = data.projects.length; if (i === j || i < 0 || j < 0 || i >= n || j >= n) return; const [x] = data.projects.splice(i, 1); data.projects.splice(j, 0, x); cur = j; commit(true); }
  L.onclick = e => { const it = e.target.closest('.pm-item'); if (!it) return; if (soc) { soc = false; const pb = $('#pmSoc', mgr); if (pb) pb.classList.remove('p'); } const mv = e.target.closest('[data-mv]'); if (mv) { e.stopPropagation(); moveProj(+it.dataset.i, +it.dataset.i + +mv.dataset.mv); return; } cur = +it.dataset.i; list(); form(); };
  let dragI = null;
  L.addEventListener('dragstart', e => { const it = e.target.closest('.pm-item'); if (!it) return; dragI = +it.dataset.i; try { e.dataTransfer.setData('text/plain', String(dragI)); e.dataTransfer.effectAllowed = 'move'; } catch (_) { } });
  L.addEventListener('dragover', e => { if (dragI !== null) e.preventDefault(); });
  L.addEventListener('drop', e => { const it = e.target.closest('.pm-item'); if (dragI === null || !it) return; e.preventDefault(); const to = +it.dataset.i, from = dragI; dragI = null; moveProj(from, to); });
  L.addEventListener('dragend', () => { dragI = null; });
  $('#pmNew', mgr).onclick = () => { soc = false; $('#pmSoc', mgr).classList.remove('p'); data.projects.push(norm({ id: uid('new-project'), brand: '', title: 'New project', category: 'new case study', summary: 'One-sentence context.', role: '', description: '', metrics: [], media: [] })); cur = data.projects.length - 1; commit(true); };
  $('#pmDup', mgr).onclick = () => { const p = data.projects[cur]; if (!p) return; const c = JSON.parse(JSON.stringify(p)); c.id = uid(p.id); c.title = 'Copy — ' + p.title; data.projects.splice(cur + 1, 0, c); cur++; commit(true); };
  $('#pmDel', mgr).onclick = () => { const p = data.projects[cur]; if (!p || !confirm('Delete "' + p.title + '"?')) return; data.projects.splice(cur, 1); cur = Math.max(0, cur - 1); commit(true); };
  $('#pmUp', mgr).onclick = () => { if (cur > 0) { [data.projects[cur - 1], data.projects[cur]] = [data.projects[cur], data.projects[cur - 1]]; cur--; commit(true); } };
  $('#pmDown', mgr).onclick = () => { if (cur < data.projects.length - 1) { [data.projects[cur + 1], data.projects[cur]] = [data.projects[cur], data.projects[cur + 1]]; cur++; commit(true); } };
  $('#pmFilter', mgr).onchange = e => { data.settings.workFilter = e.target.checked; commit(false); };
  $('#pmSoc', mgr).onclick = () => { soc = !soc; $('#pmSoc', mgr).classList.toggle('p', soc); form(); };
  $('#pmClose', mgr).onclick = () => { mgr.style.display = 'none'; };
  $('#pmExport', mgr).onclick = () => {
    const js = 'window.PORTFOLIO_DATA = ' + JSON.stringify(data, null, 2) + ';\n';
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([js], { type: 'text/javascript' })); a.download = 'site-data.js'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    $('#pmStatus').textContent = 'Exported site-data.js (' + sizeKB() + ' KB). Upload it to GitHub.';
  };
  $('#pmImport', mgr).onclick = () => $('#pmImportFile', mgr).click();
  $('#pmImportFile', mgr).onchange = e => {
    const f = e.target.files[0]; if (!f) return; const r = new FileReader();
    r.onload = () => { try { const w = {}; try { new Function('window', r.result)(w); } catch (_) { } const d = w.PORTFOLIO_DATA || JSON.parse(r.result); data = d; data.settings = data.settings || {}; data.contacts = data.contacts || []; data.projects = (data.projects || []).map(norm); cur = 0; commit(true); } catch (err) { alert('Could not read this file.'); } };
    r.readAsText(f); e.target.value = '';
  };
  $('#pmReset', mgr).onclick = () => { if (confirm('Discard the local draft and reload from site-data.js?')) { try { localStorage.removeItem('portfolio-plus-data'); } catch (e) { } location.reload(); } };

  window.__projOpen = openMgr;
  window.__socOpen = () => { soc = true; $('#pmSoc', mgr).classList.add('p'); openMgr(false); };
  window.__projOpenAt = i => { cur = Math.max(0, Math.min(i, data.projects.length - 1)); openMgr(); };
  window.__projSet = (i, o) => { const q = data.projects[i]; if (!q) return; Object.assign(q, o); commit(true); };
  window.__projDataJs = () => 'window.PORTFOLIO_DATA = ' + JSON.stringify(data, null, 2) + ';\n';
  window.__projDirty = () => { try { return !!localStorage.getItem('portfolio-plus-data'); } catch (e) { return false; } };
  window.__projGetSetting = k => data.settings[k]; window.__projSetSetting = (k, v) => { if (v) data.settings[k] = v; else delete data.settings[k]; saveDraft(); };
  const isFrozen = () => false;
  function unfreezeWork() { const w = $('#work'); if (w) w.removeAttribute('data-frozen'); renderWork(true); const b = $('#pmFrozen', mgr); if (b) b.style.display = 'none'; saveDraft(); }
  $('#pmUnfreeze', mgr).onclick = () => { if (confirm('Rebuild the Work section from the projects list? Manual changes you made to it in Studio will be replaced.')) { unfreezeWork(); $('#pmStatus').textContent = 'Work section is synced with this manager again.'; } };
  let askedFrozen = false;
  function openMgr(addNew) { mgr.style.display = 'grid'; { const b = $('#pmFrozen', mgr); if (b) b.style.display = isFrozen() ? 'block' : 'none'; } list(); form(); $('#pmStatus').textContent = (draft ? 'Loaded your local draft · ' : '') + 'data size ≈ ' + sizeKB() + ' KB'; if (addNew) $('#pmNew', mgr).click(); }

  /* top bar: Projects button; the old "+ Case Study" now opens the manager (the old one could not be saved) */
  const bar = $('#editorBar');
  if (bar && !$('#projBtn')) {
    const b = document.createElement('button'); b.id = 'projBtn'; b.type = 'button'; b.className = 'edit-btn primary editor-ui'; b.textContent = '📁 Projects';
    b.onclick = () => openMgr(false); bar.insertBefore(b, $('#plusBtn') || $('#saveHtml') || null);
    const old = $('#addCase'); if (old) { old.textContent = '+ New project'; old.onclick = () => openMgr(true); }
  }
})();
