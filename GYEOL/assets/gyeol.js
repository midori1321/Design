{
const B = window.BOOK;
const $ = s => document.querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get(k, d) { try { const v = localStorage.getItem('gyeol.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('gyeol.' + k, JSON.stringify(v)); } catch (e) {} }
};
const ids = B.s.map(s => s.id);
const byId = Object.fromEntries(B.s.map((s, i) => [s.id, i]));
const label = s => s.no + ' · ' + s.name;
const chars = s => s.b.reduce((n, b) => n + (typeof b.x === 'string' ? b.x.length : b.x.reduce((m, l) => m + l[1].length, 0)), 0);
let readSet = store.get('read', {});
let pos = store.get('pos', {});

/* ---------- seeded random ---------- */
const rng = seed => { let s = seed % 2147483647 || 7; return () => (s = s * 16807 % 2147483647) / 2147483647; };

/* ---------- cast ---------- */
const CAST = [
  { k: 'doha', name: '유도화', sub: '열일곱', tag: '결이 보이는 아이', q: '“자는 선 긋는 물건이야. 선을 그으면 닫히기도 해.”', r: '피험체。결이보임。벤만큼뼈로돌아옴。빨리붙음。' },
  { k: 'sowon', name: '한소원', sub: '도화의 친구', tag: '착하다', q: '해 질 녘 정류장의 귀신에게도 고개를 숙이고, “날 춥죠”까지 붙인다.', r: '대답할방법이없는것에게도인사함。밤열한시에시계를봄。' },
  { k: 'moran', name: '모란', sub: '작년 겨울', tag: '셋 중 제일 똑똑했던 아이', q: '“구름이 많아서.” 왜 우리랑 다니냐고 물었을 때, 대답은 그게 다였다.', r: '오늘하늘봤어。열네수뒤에네가져。그림자없음。' },
  { k: 'sion', name: '시온', sub: '가수', tag: '결이 없는 목소리', q: '간을 안 한 흰죽 같은 목소리. 아플 때 넘길 수 있는 유일한 음식.', r: '결없음。손바닥밑에서미끄러짐。아무것도얹히지않음。' }
];
const threads = (seed, part) => {
  const r = rng(seed); let d = '';
  for (let i = 0; i < 9; i++) {
    const y0 = 8 + i * 13 + r() * 6, a = 3 + r() * 5, f = .05 + r() * .06, ph = r() * 6;
    let p = '';
    for (let x = -4; x <= 104; x += 4) {
      let y = y0 + a * Math.sin(x * f + ph);
      if (part) { const dx = x - 50, dy = y - 52, dd = Math.hypot(dx, dy * .8), R = 34; if (dd < R) { const k = 1 - dd / R; y += (dy >= 0 ? 1 : -1) * k * k * R * 1.1; } }
      p += (x < 0 ? 'M' : 'L') + x + ' ' + y.toFixed(1) + ' ';
    }
    d += `<path d="${p}" style="animation-duration:${(7 + r() * 6).toFixed(1)}s"/>`;
  }
  return d;
};
$('#people').innerHTML = CAST.map((c, i) => `
  <figure class="pc ${c.k}">
    <div class="pf"><img src="assets/img/${c.k}.webp" alt="${c.name}" loading="lazy" width="900" height="900">
      <svg viewBox="0 0 100 125" preserveAspectRatio="none" aria-hidden="true">${threads(31 + i * 97, c.k === 'sion')}</svg>
      <p class="read-out">${c.r}</p></div>
    <button class="tap" aria-label="${c.name}의 결 읽기"></button>
    <h3>${c.name}<small>${c.sub}</small></h3>
    <span class="tag">${c.tag}</span>
    <blockquote>${c.q}</blockquote>
  </figure>`).join('');

/* ---------- rules ---------- */
const RULES = ['그림자를 밟지 마십시오.', '누군가 하늘을 봤냐고 물으면 대답하지 마십시오.', '창문은 항상 닫혀 있습니다. 열려 있는 창문은 창문이 아닙니다.', '이 학교에 3층은 없습니다.', '일행이 두 명이라면, 한 명은 일행이 아닙니다.', '종이 울리면 자리에 앉으십시오.'];
const OBS = ['예상과같음。', '이유는모름。', '오늘구름이많음。', '결없음。', '그방법을어디서배웠는지모름。'];
const ruleList = $('#ruleList'), verdict = $('#verdict');
RULES.forEach((t, i) => {
  const li = el('li'), b = el('button', null, t);
  b.type = 'button'; b.setAttribute('aria-pressed', 'false');
  b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', on);
    b.querySelector('em')?.remove();
    if (on) b.append(el('em', null, '피험체가' + (i + 1) + '번을고름。' + OBS[(i * 3 + ruleList.querySelectorAll('[aria-pressed=true]').length) % OBS.length]));
    const n = ruleList.querySelectorAll('[aria-pressed=true]').length;
    verdict.textContent = '';
    if (n === 1) verdict.textContent = '피험체가하나를고름。하나더있음。';
    if (n >= 2) {
      verdict.append('피험체가' + n + '개를고름。정답은알려주지않음。');
      verdict.append(el('br'));
      const a = el('a', null, '제1장 · 읽음에서 확인하기'); a.href = '#ch1'; verdict.append(a);
    }
  });
  li.append(b); ruleList.append(li);
});

/* ---------- table of contents ---------- */
const mins = s => Math.max(1, Math.round(chars(s) / 550));
const renderList = () => {
  readSet = store.get('read', {});
  const L = $('#list'); L.textContent = '';
  B.s.forEach(s => {
    const li = el('li', s.k === 'i' ? 'minor' : s.k === 'o' ? 'obs' : ''), a = el('a');
    a.href = '#' + s.id;
    const m = el('span', 'm', mins(s) + '분');
    m.append(el('span', 'u' + (readSet[s.id] ? ' r' : ''), readSet[s.id] ? '읽음' : '1'));
    a.append(el('span', 'n', s.no), el('span', 't', s.k === 'o' ? s.name.replace(/\s/g, '') + '。' : s.name), m);
    li.append(a); L.append(li);
  });
  const done = Object.keys(readSet).filter(k => k in byId).length;
  if (done) $('#tocLede').textContent = `프롤로그와 열두 장, 다섯 개의 막간, 세 번의 관찰 기록, 그리고 에필로그. ${B.s.length}개 중 ${done}개를 읽었다. 아직 읽지 않은 장에는 1이 남아 있다.`;
  const last = store.get('last', null);
  const r = $('#resume');
  if (last && last in byId) { r.hidden = false; r.textContent = '이어 읽기 · ' + B.s[byId[last]].no; }
};
renderList();

/* ---------- hero: stars, the black point, 결 threads ---------- */
const cv = $('#field'), ctx = cv.getContext('2d'), hero = $('#top'), hole = $('#hole');
let W = 0, H = 0, stars = [], ptr = { x: -999, y: -999, on: false }, dot, heroOn = true, t0 = performance.now();
const R0 = rng(20261204);
const newDot = () => ({ x: W * (.5 + R0() * .4), y: -30, v: H / 14000 });
const sizeCv = () => {
  const d = Math.min(devicePixelRatio || 1, 2), r = cv.getBoundingClientRect();
  W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
  const n = Math.round(W * H / 2600);
  stars = Array.from({ length: n }, () => ({ x: R0() * W, y: R0() * H, r: R0() * 1.2 + .2, a: R0() * .7 + .3, e: 1, back: 0 }));
  dot = newDot();
  if (calm) frame(t0);
};
const lineCols = ['rgba(169,240,224,', 'rgba(169,240,224,', 'rgba(169,240,224,', 'rgba(243,155,184,', 'rgba(169,240,224,', 'rgba(226,57,44,'];
const bend = (x, y, cx, cy, R) => { const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy); if (d >= R) return 0; const k = 1 - d / R; return (dy >= 0 ? 1 : -1) * k * k * R * .85; };
function frame(now) {
  const t = (now - t0) / 1000;
  ctx.clearRect(0, 0, W, H);
  // stars
  const er = 26 + Math.max(0, dot.y) * .09;
  for (const s of stars) {
    if (s.e > 0 && Math.hypot(s.x - dot.x, s.y - dot.y) < er) { s.e = 0; s.back = t + 6 + Math.random() * 10; }
    if (s.e < 1 && s.back && t > s.back) { s.e = Math.min(1, s.e + .01); if (s.e === .01) { s.x = Math.random() * W; s.y = Math.random() * H; } }
    if (s.e <= 0) continue;
    ctx.fillStyle = `rgba(235,240,255,${s.a * s.e * (.75 + .25 * Math.sin(t * 2 + s.x))})`;
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  // threads
  const N = Math.max(14, Math.round(H / 34)), y0 = H * .08, gap = (H * .9) / N;
  ctx.lineWidth = 1;
  for (let i = 0; i < N; i++) {
    const base = y0 + i * gap, a1 = 6 + (i % 5) * 3, col = lineCols[i % lineCols.length];
    ctx.strokeStyle = col + (col[5] === '2' ? .5 : i % 6 === 3 ? .32 : .2) + ')';
    ctx.beginPath();
    for (let x = -10; x <= W + 10; x += 10) {
      let y = base + a1 * Math.sin(x * .006 + t * .35 + i * .7) + 5 * Math.sin(x * .017 - t * .5 + i * 1.3);
      if (ptr.on) y += bend(x, y, ptr.x, ptr.y, 150);
      y += bend(x, y, dot.x, dot.y, er * 1.3);
      x < 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // the black point
  const g = ctx.createRadialGradient(dot.x, dot.y, 0, dot.x, dot.y, er * 1.4);
  g.addColorStop(0, '#000'); g.addColorStop(.35, 'rgba(0,0,0,.95)'); g.addColorStop(1, 'rgba(6,7,11,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(dot.x, dot.y, er * 1.4, 0, 7); ctx.fill();
  if (!calm) {
    dot.y += dot.v * 16; dot.x += Math.sin(t * .3) * .08;
    if (dot.y > H + 60) dot = newDot();
    if (heroOn && !document.body.classList.contains('reading')) requestAnimationFrame(frame); else loopOn = false;
  }
}
let loopOn = false;
const startLoop = () => { if (!calm && !loopOn) { loopOn = true; requestAnimationFrame(frame); } };
const roCv = new ResizeObserver(() => { sizeCv(); });
roCv.observe(cv);
const ioHero = new IntersectionObserver(es => { heroOn = es[0].isIntersecting; if (heroOn) startLoop(); });
ioHero.observe(hero);
hero.addEventListener('pointermove', e => {
  const r = hero.getBoundingClientRect();
  ptr = { x: e.clientX - r.left, y: e.clientY - r.top, on: e.target === cv || e.target === hero };
  hole.style.transform = `translate(${ptr.x}px,${ptr.y}px)`; hole.style.left = hole.style.top = '0';
  hole.style.opacity = ptr.on && e.pointerType === 'mouse' ? 1 : 0;
});
hero.addEventListener('pointerleave', () => { ptr.on = false; hole.style.opacity = 0; });

/* ---------- chat ---------- */
const hhmm = d => { const h = d.getHours(); return (h < 12 ? '오전 ' : '오후 ') + ((h % 12) || 12) + ':' + String(d.getMinutes()).padStart(2, '0'); };
setTimeout(() => { $('#one').style.opacity = 0; }, 2600);
$('#reply').addEventListener('submit', e => {
  e.preventDefault();
  const inp = $('#replyIn'), v = inp.value.trim(), note = $('#note');
  if (!v) { note.textContent = '피험체가답장하지않음。예상과같음。'; return; }
  const b = el('div', 'bub me'); b.append(el('small', null, hhmm(new Date())), el('p', null, v));
  $('#thread').append(b); inp.value = ''; inp.placeholder = '';
  note.textContent = '';
  setTimeout(() => { note.textContent = '답장 옆에 1이 없었다.'; }, 1400);
});

/* ---------- observer log flicker ---------- */
const crt = $('#crt');
const flick = () => { if (!calm && !document.hidden) { crt.classList.add('glitch'); setTimeout(() => crt.classList.remove('glitch'), 420); } setTimeout(flick, 4000 + Math.random() * 6000); };
setTimeout(flick, 3000);

/* ---------- sky: hold to look, the count stops at three ---------- */
const skyS = document.querySelector('section.sky');
const hold = $('#hold'), cnt = $('#count');
let timers = [];
const stopLook = snap => {
  timers.forEach(clearTimeout); timers = [];
  skyS.classList.remove('look');
  if (snap) { skyS.classList.remove('snap'); void skyS.offsetWidth; skyS.classList.add('snap'); cnt.textContent = '넷'; timers.push(setTimeout(() => { cnt.textContent = ''; }, 1400)); }
  else cnt.textContent = '';
};
const startLook = e => {
  if (e) e.preventDefault();
  if (timers.length) return;
  skyS.classList.add('look');
  ['하나', '둘', '셋'].forEach((w, i) => timers.push(setTimeout(() => { cnt.textContent = w; }, 900 + i * 1000)));
  timers.push(setTimeout(() => stopLook(true), 3700));
};
hold.addEventListener('pointerdown', startLook);
['pointerup', 'pointerleave', 'pointercancel'].forEach(t => hold.addEventListener(t, () => { if (!cnt.textContent.startsWith('넷')) stopLook(false); }));
hold.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) startLook(e); });
hold.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') stopLook(false); });

/* ---------- reader ---------- */
const rd = $('#reader'), txt = $('#txt'), bar = $('#bar'), prog = $('#prog'), drawer = $('#drawer');
let cur = null, fs = store.get('fs', 18), mode = store.get('mode', 'night'), glitchIO = null;
const applyPrefs = () => {
  rd.style.setProperty('--rsize', fs + 'px');
  rd.classList.toggle('paper', mode === 'paper');
  $('#mode').textContent = mode === 'paper' ? '밤' : '종이';
};
applyPrefs();
$('#fsUp').onclick = () => { fs = Math.min(24, fs + 1); store.set('fs', fs); applyPrefs(); };
$('#fsDown').onclick = () => { fs = Math.max(14, fs - 1); store.set('fs', fs); applyPrefs(); };
$('#mode').onclick = () => { mode = mode === 'paper' ? 'night' : 'paper'; store.set('mode', mode); applyPrefs(); };
const setDrawer = o => { drawer.classList.toggle('open', o); $('#tocBtn').setAttribute('aria-expanded', o); };
$('#tocBtn').onclick = () => setDrawer(!drawer.classList.contains('open'));
$('#drawerX').onclick = () => setDrawer(false);

const block = b => {
  if (typeof b.x === 'string') {
    const e = el(b.t === 'h2' ? 'h2' : 'p', b.t === 'h2' || b.t === 'p' ? null : b.t, b.x);
    return e;
  }
  const d = el('div', b.t);
  b.x.forEach(([c, t]) => d.append(el('p', c || null, t)));
  return d;
};
const squash = s => s.replace(/\s+/g, '').replace(/\./g, '。');
function openCh(id) {
  const i = byId[id], s = B.s[i];
  if (cur !== id) {
    cur = id;
    txt.textContent = '';
    const frag = document.createDocumentFragment();
    s.b.forEach(b => frag.append(block(b)));
    txt.append(frag);
    $('#chNo').textContent = s.no;
    $('#chName').textContent = s.name;
    $('#where').textContent = label(s);
    document.title = label(s) + ' · 결(缺)';
    rd.classList.toggle('obsmode', s.k === 'o');
    // pager
    const pg = $('#pager'); pg.textContent = '';
    const mk = (j, cls, word) => { const a = el('a', cls); a.href = '#' + ids[j]; a.append(el('small', null, word), el('b', null, label(B.s[j]))); return a; };
    if (i > 0) pg.append(mk(i - 1, 'pv', '이전'));
    if (i < ids.length - 1) pg.append(mk(i + 1, 'nx', '다음'));
    else { const a = el('a', 'nx'); a.href = '#toc'; a.append(el('small', null, '끝'), el('b', null, '목차로 돌아가기')); pg.append(a); }
    // drawer
    const dl = $('#drawerList'); dl.textContent = '';
    readSet = store.get('read', {});
    B.s.forEach(x => { const a = el('a'); a.href = '#' + x.id; if (x.id === id) a.setAttribute('aria-current', 'page'); a.append(el('span', null, label(x)), el('span', 'u', readSet[x.id] ? '' : '1')); dl.append(a); });
    // the observer sometimes takes the spaces out of a line
    if (glitchIO) glitchIO.disconnect();
    if (!calm && s.k !== 'o') {
      const r = rng(i * 7919 + 13);
      glitchIO = new IntersectionObserver(es => es.forEach(en => {
        if (!en.isIntersecting) return;
        const p = en.target; glitchIO.unobserve(p);
        const orig = p.textContent;
        setTimeout(() => { p.textContent = squash(orig); p.classList.add('gl'); setTimeout(() => { p.textContent = orig; p.classList.remove('gl'); }, 1300); }, 700);
      }), { threshold: 1 });
      txt.querySelectorAll(':scope > p').forEach(p => { if (p.textContent.length > 24 && p.textContent.length < 120 && r() < .025) glitchIO.observe(p); });
    }
  }
  document.body.classList.add('reading');
  setDrawer(false);
  store.set('last', id);
  const ratio = pos[id] && !readSet[id] ? pos[id] : 0;
  requestAnimationFrame(() => window.scrollTo(0, ratio * (document.documentElement.scrollHeight - innerHeight)));
}
function closeReader() {
  if (!document.body.classList.contains('reading')) return;
  document.body.classList.remove('reading');
  document.title = '결(缺)';
  cur = null;
  renderList();
  startLoop();
}
function route() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (h === 'read') { const l = store.get('last', 'pro'); location.replace('#' + (l in byId ? l : 'pro')); return; }
  if (h in byId) { openCh(h); return; }
  const was = document.body.classList.contains('reading');
  closeReader();
  const t = h && document.getElementById(h);
  if (t && document.querySelector('.site').contains(t)) requestAnimationFrame(() => t.scrollIntoView({ block: 'start' }));
  else if (was) window.scrollTo(0, 0);
}
addEventListener('hashchange', route);
route();

/* scroll: progress, saving, hiding bars */
let lastY = scrollY, saveT = 0;
addEventListener('scroll', () => {
  const y = scrollY, down = y > lastY + 4, up = y < lastY - 4;
  if (document.body.classList.contains('reading')) {
    const max = document.documentElement.scrollHeight - innerHeight, r = max > 0 ? Math.min(1, y / max) : 1;
    prog.style.width = (r * 100) + '%';
    if (down && y > 120) bar.classList.add('hide'); else if (up) bar.classList.remove('hide');
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      pos[cur] = r; store.set('pos', pos);
      if (r > .92 && !readSet[cur]) { readSet[cur] = true; store.set('read', readSet); const a = $('#drawerList [aria-current] .u'); if (a) a.textContent = ''; }
    }, 250);
  } else {
    const nav = $('#nav');
    if (down && y > 200) nav.classList.add('hide'); else if (up) nav.classList.remove('hide');
  }
  lastY = y;
}, { passive: true });

addEventListener('keydown', e => {
  if (!document.body.classList.contains('reading') || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
  const i = byId[cur];
  if (e.key === 'ArrowRight' && i < ids.length - 1) location.hash = ids[i + 1];
  if (e.key === 'ArrowLeft' && i > 0) location.hash = ids[i - 1];
  if (e.key === 'Escape') setDrawer(false);
});
}
