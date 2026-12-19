/* enhance.js — hover (or tap) a song around the vinyl and a short preview plays right on the page.
   Where the audio comes from, in order:
     1. data-audio="assets/audio/your-clip.mp3"  (optional: your own file, if you ever add one)
     2. the free 30-second preview that Apple's public iTunes Search API serves for the song (looked up by title + artist)
     3. an embedded YouTube player, only if the song has data-yt="VIDEO_ID"
   Optional per song: data-start="12" data-end="40" plays only that part. The visitor is never sent to another site. */
(() => {
  const songs = [...document.querySelectorAll('.song')];
  const stage = document.querySelector('.stage');
  if (!songs.length) return;
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const T = document.querySelector('.np-title'), A = document.querySelector('.np-artist'), L = document.querySelector('.np-initial');
  const idleText = canHover ? 'Hover to play' : 'Tap to play';
  const label = (s, t) => { const e = s.querySelector('.songstate'); if (e) e.textContent = t; };
  const clipStart = s => (s.dataset.start ? +s.dataset.start : 0), clipEnd = s => (s.dataset.end ? +s.dataset.end : null);

  function paint(mode, s) {                                   // idle | loading | playing | paused
    songs.forEach(x => { x.classList.remove('playing', 'loading'); x.setAttribute('aria-pressed', 'false'); label(x, idleText); });
    if (stage) { stage.classList.toggle('on', mode === 'playing'); stage.classList.toggle('paused', mode === 'paused'); }
    if (s && mode !== 'idle') {
      const name = s.querySelector('strong').textContent, artist = s.querySelector('small').textContent;
      if (T) T.textContent = name; if (A) A.textContent = '· ' + artist; if (L) L.textContent = name.charAt(0);
      if (mode === 'playing') { s.classList.add('playing'); s.setAttribute('aria-pressed', 'true'); label(s, 'Playing'); }
      if (mode === 'loading') { s.classList.add('loading'); label(s, 'Loading'); }
      if (mode === 'paused') label(s, 'Paused');
    } else if (mode === 'idle') { if (T) T.textContent = 'pick a song'; if (A) A.textContent = ''; if (L) L.textContent = '♪'; }
  }
  const noClip = s => { switching = false; current = null; paint('idle'); label(s, 'Preview unavailable'); setTimeout(() => { if (!current) label(s, idleText); }, 2800); };

  let current = null, pending = null, mode = null, token = 0;
  const audio = new Audio(); audio.preload = 'auto';
  const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
  let switching = false, unlocked = false;
  const isSilent = () => (audio.currentSrc || audio.src || '').indexOf('data:audio/wav') === 0;
  // iPhone/Safari only starts sound right after a tap. Playing a silent blip on the first tap "unlocks" the player,
  // so the real preview (which arrives a moment later, after the lookup) is allowed to start.
  function unlock() { if (unlocked) return; unlocked = true; audio.src = SILENT; const p = audio.play(); if (p && p.catch) p.catch(() => { unlocked = false; }); }
  audio.addEventListener('playing', () => { if (isSilent()) return; switching = false; if (current && mode === 'audio') paint('playing', current); });
  audio.addEventListener('pause', () => { if (switching || isSilent()) return; if (current && mode === 'audio' && !audio.ended) paint('paused', current); });
  audio.addEventListener('ended', () => { if (isSilent()) return; current = null; paint('idle'); });
  audio.addEventListener('timeupdate', () => {                // stop at data-end (or the end of the preview) and fade the last moment
    if (!current || mode !== 'audio') return;
    const end = clipEnd(current) || audio.duration; if (!end || !isFinite(end)) return;
    const left = end - audio.currentTime; audio.volume = left < 1.2 ? Math.max(0, left / 1.2) : 1;
    if (left <= 0.05) { audio.pause(); current = null; paint('idle'); }
  });

  /* ---------- 1. find the preview (Apple iTunes Search API: free, public, 30-second previews) ---------- */
  const cache = new Map(), urls = new Map();
  const norm = t => (t || '').toLowerCase().replace(/\(.*?\)|\[.*?\]/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
  function jsonp(url) {
    return new Promise((res, rej) => {
      const cb = '__itunes' + Math.random().toString(36).slice(2), sc = document.createElement('script');
      const done = () => { clearTimeout(t); delete window[cb]; sc.remove(); };
      const t = setTimeout(() => { done(); rej(new Error('timeout')); }, 7000);
      window[cb] = d => { done(); res(d); }; sc.onerror = () => { done(); rej(new Error('blocked')); };
      sc.src = url + '&callback=' + cb; document.head.appendChild(sc);
    });
  }
  function getJSON(url) {
    const ctl = 'AbortController' in window ? new AbortController() : null, timer = setTimeout(() => ctl && ctl.abort(), 6000);
    return fetch(url, { signal: ctl && ctl.signal }).then(r => { clearTimeout(timer); if (!r.ok) throw new Error('http'); return r.json(); }).catch(() => jsonp(url));
  }
  function pick(results, title, artist) {
    const want = norm(title), wantsRemix = /remix/i.test(title), a0 = norm(artist.split(/&|,|\bfeat\b|\bft\b|\bx\b/i)[0]);
    let best = null, top = 0;
    (results || []).forEach(r => {
      if (!r.previewUrl) return;
      const tn = norm(r.trackName), an = norm(r.artistName), raw = ((r.trackName || '') + ' ' + (r.collectionName || '')).toLowerCase();
      let sc = 0;
      if (tn === want) sc += 6; else if (tn.includes(want) || want.includes(tn)) sc += 2; else return;
      if (an.includes(a0) || a0.includes(an)) sc += 5;
      if (/sped|slowed|cover|karaoke|instrumental|tribute|lullaby|reverb|8d/.test(raw)) sc -= 4;
      if (/remix/.test(raw)) sc += wantsRemix ? 3 : -3;
      if (sc > top) { top = sc; best = r; }
    });
    return top >= 8 ? best.previewUrl : null;                 // needs the right title AND the right artist
  }
  function preview(s) {
    if (cache.has(s)) return cache.get(s);
    const title = s.querySelector('strong').textContent.trim(), artist = s.querySelector('small').textContent.trim();
    const term = encodeURIComponent(norm(title) + ' ' + norm(artist.split(/&|,/)[0]));
    const p = getJSON('https://itunes.apple.com/search?term=' + term + '&media=music&entity=song&limit=12&country=US')
      .then(d => pick(d && d.results, title, artist)).catch(() => null);
    cache.set(s, p.then(u => { if (u) urls.set(s, u); else cache.delete(s); return u; })); return cache.get(s);
  }

  /* ---------- 2. backup only: embedded YouTube player (needs data-yt) ---------- */
  let player = null, ready = false, apiState = 'idle', queued = null;
  const host = document.createElement('div'); host.setAttribute('aria-hidden', 'true');
  host.style.cssText = 'position:fixed;left:-9999px;bottom:0;width:200px;height:200px;overflow:hidden'; host.innerHTML = '<div id="yt-player"></div>'; document.body.appendChild(host);
  function loadApi() {
    if (apiState !== 'idle') return; apiState = 'loading';
    const prev = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { if (prev) prev(); build(); };
    const tag = document.createElement('script'); tag.src = 'https://www.youtube.com/iframe_api';
    tag.onerror = () => { apiState = 'failed'; const q = queued; queued = null; if (q) noClip(q); };
    document.head.appendChild(tag);
  }
  function build() {
    player = new YT.Player('yt-player', { height: '200', width: '200', playerVars: { playsinline: 1, controls: 0, rel: 0, modestbranding: 1 }, events: {
      onReady: () => { ready = true; apiState = 'ready'; if (queued) { const q = queued; queued = null; ytStart(q); } },
      onStateChange: e => { if (!current || mode !== 'yt') return;
        if (e.data === YT.PlayerState.PLAYING) paint('playing', current);
        else if (e.data === YT.PlayerState.PAUSED) paint('paused', current);
        else if (e.data === YT.PlayerState.ENDED) { current = null; paint('idle'); } },
      onError: () => { if (current) noClip(current); } } });
  }
  function ytStart(s) { const o = { videoId: s.dataset.yt, startSeconds: clipStart(s) }; if (clipEnd(s)) o.endSeconds = clipEnd(s); player.loadVideoById(o); }
  function startYouTube(s) { if (!s.dataset.yt) { noClip(s); return; } mode = 'yt'; if (ready) ytStart(s); else { queued = s; loadApi(); } }

  /* ---------- play / pause ---------- */
  function playUrl(s, url, my, fallback) {
    mode = 'audio'; audio.onerror = () => { if (my === token) fallback(); };
    audio.src = url; audio.volume = 1; audio.onloadedmetadata = () => { try { audio.currentTime = clipStart(s); } catch (e) {} };
    const p = audio.play();
    if (p && p.catch) p.catch(err => {
      if (my !== token) return;
      if (err && err.name === 'NotAllowedError') { current = null; pending = s; paint('idle'); label(s, canHover ? 'Click to play' : 'Tap again to play'); }   // browser wants a click/tap first
      else if (err && err.name !== 'AbortError') fallback();
    });
  }
  function begin(s) {
    switching = true; audio.pause(); if (ready && player && mode === 'yt') player.pauseVideo();
    current = s; const my = ++token; paint('loading', s);
    const queue = []; if (s.dataset.audio) queue.push(s.dataset.audio); queue.push('ITUNES');
    const next = () => {
      const item = queue.shift();
      if (item === undefined) { startYouTube(s); return; }
      if (item !== 'ITUNES') { playUrl(s, item, my, next); return; }
      if (urls.has(s)) { playUrl(s, urls.get(s), my, next); return; }        // already looked up: start inside the tap itself (phones require this)
      preview(s).then(u => { if (my !== token) return; if (u) playUrl(s, u, my, next); else next(); });
    };
    next();
  }
  function toggle() {
    if (mode === 'audio') { if (audio.paused) audio.play(); else audio.pause(); }
    else if (mode === 'yt' && ready) { if (player.getPlayerState() === YT.PlayerState.PLAYING) player.pauseVideo(); else player.playVideo(); }
  }
  function play(s, viaHover) { if (current === s) { if (!viaHover) toggle(); return; } begin(s); }

  songs.forEach(s => {
    label(s, idleText); let t = null;
    if (canHover) {
      s.addEventListener('mouseenter', () => { t = setTimeout(() => play(s, true), 180); });   // brief pause so sweeping the mouse past doesn't trigger songs
      s.addEventListener('mouseleave', () => { clearTimeout(t); if (pending === s) { pending = null; label(s, idleText); } });
    }
    s.addEventListener('click', () => { pending = null; if (!canHover && audio.paused && !current) unlock(); play(s, false); });
  });
  document.addEventListener('click', () => { if (pending && pending.matches(':hover')) { const p = pending; pending = null; begin(p); } });   // browsers allow sound after one click
  document.addEventListener('visibilitychange', () => { if (document.hidden) { audio.pause(); if (ready && player && mode === 'yt') player.pauseVideo(); } });

  // look the previews up ahead of time so the first hover starts instantly
  const warm = () => songs.forEach(preview);
  if (stage && 'IntersectionObserver' in window) new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { warm(); o.disconnect(); } }, { rootMargin: '1500px' }).observe(stage); else setTimeout(warm, 1500);
})();
