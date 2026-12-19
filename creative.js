/* creative.js — the interactive bits. Everything degrades gracefully: with JS off, all content is simply visible. */
(() => {
  const root = document.documentElement; root.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* scroll reveal */
  const rv = $$('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .1, rootMargin: '0px 0px -5% 0px' });
    rv.forEach(el => io.observe(el));
  } else rv.forEach(el => el.classList.add('in'));

  /* flip photos: hover on computers (flips back when the cursor leaves), tap on touch screens */
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  $$('.flip').forEach(b => {
    const cap = b.querySelector('.back b').textContent;
    b.setAttribute('aria-label', 'Photo — ' + cap);
    b.removeAttribute('aria-pressed');
    if (canHover) return;                      // CSS handles hover / keyboard focus
    b.addEventListener('click', () => b.classList.toggle('flipped'));
  });

  /* counters */
  const count = el => {
    const end = +el.dataset.count, suf = el.dataset.suffix || '';
    if (reduce) { el.textContent = end + suf; return; }
    const t0 = performance.now(), dur = 900;
    const tick = t => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(end * e) + suf; if (p < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  };

  /* experience explorer (tabs) */
  $$('[data-xp]').forEach(xp => {
    const tabs = $$('.xp-tab', xp), panels = $$('.xp-panel', xp);
    const show = (i, focus) => {
      tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
      panels.forEach((p, k) => p.classList.toggle('on', k === i));
      $$('[data-count]', panels[i]).forEach(count);
      if (focus) tabs[i].focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => show(i));
      t.addEventListener('keydown', e => {
        const k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (k) { e.preventDefault(); show((i + k + tabs.length) % tabs.length, true); }
        if (e.key === 'Home') { e.preventDefault(); show(0, true); }
        if (e.key === 'End') { e.preventDefault(); show(tabs.length - 1, true); }
      });
    });
    if ('IntersectionObserver' in window) new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { $$('[data-count]', xp.querySelector('.xp-panel.on')).forEach(count); o.disconnect(); } }, { threshold: .3 }).observe(xp);
  });

  /* Ogilvy brand picker */
  $$('.brandpick').forEach(bp => {
    const btns = $$('.brand', bp), notes = $$('.bn', bp);
    btns.forEach((b, i) => b.addEventListener('click', () => {
      btns.forEach((x, k) => x.setAttribute('aria-pressed', String(k === i)));
      notes.forEach((n, k) => n.classList.toggle('on', k === i));
    }));
  });

  /* book covers: your own file first, then Open Library, otherwise the designed cover stays */
  $$('.vbook').forEach(b => {
    const cover = b.querySelector('.bcover'), tries = [b.dataset.local];
    if (b.dataset.isbn) tries.push('https://covers.openlibrary.org/b/isbn/' + b.dataset.isbn + '-L.jpg?default=false');
    const next = () => {
      const src = tries.shift(); if (!src) return;
      const img = new Image(); img.alt = ''; img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
      img.onload = () => { if (img.naturalWidth > 60) { cover.appendChild(img); b.classList.add('has-img'); } else next(); };
      img.onerror = next; img.src = src;
    };
    next();
  });

})();
