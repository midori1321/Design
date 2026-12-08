/* 결(缺) — 공통 장치 */
(function(){
'use strict';
var G = window.G = {};
var rm = G.rm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
var mobile = G.mobile = window.matchMedia && matchMedia('(max-width: 720px), (pointer: coarse)').matches;

/* 저장 */
G.get = function(k, d){ try{ var v = localStorage.getItem('gyeol.'+k); return v === null ? d : JSON.parse(v); }catch(e){ return d; } };
G.set = function(k, v){ try{ localStorage.setItem('gyeol.'+k, JSON.stringify(v)); }catch(e){} };
G.sget = function(k){ try{ return sessionStorage.getItem('gyeol.'+k); }catch(e){ return null; } };
G.sset = function(k, v){ try{ sessionStorage.setItem('gyeol.'+k, v); }catch(e){} };

/* 시드 난수 */
G.rng = function(seed){ var a = seed >>> 0; return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
G.hash = function(s){ var h = 0x811c9dc5; for (var i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; };

/* 형광등 깜빡임: 1초에 최대 두 번 */
var flashEl;
G.flash = function(strength){
  if (rm || !flashEl) return;
  var o = strength || .09;
  flashEl.animate([{opacity:0},{opacity:o,offset:.12},{opacity:0,offset:.3},{opacity:0,offset:.62},{opacity:o*.7,offset:.72},{opacity:0}],{duration:1000,easing:'steps(1,end)'});
};

/* 길게 누르기 */
G.longPress = function(el, ms, on, off){
  var t = null;
  el.addEventListener('touchstart', function(e){ var p = e.touches[0]; t = setTimeout(function(){ on(p.clientX, p.clientY); }, ms); }, {passive:true});
  ['touchend','touchcancel','touchmove'].forEach(function(n){ el.addEventListener(n, function(){ clearTimeout(t); off && off(); }, {passive:true}); });
};

/* 깨짐: 방사형 금 */
G.crack = function(parent, x, y, seed, size){
  var r = G.rng(seed), S = size || 90, n = 7 + Math.floor(r() * 5), d = '', f = '', ends = [];
  for (var i = 0; i < n; i++){
    var a = (i / n) * Math.PI * 2 + (r() - .5) * .6, len = S * (.45 + r() * .55), px = 0, py = 0, seg = 3 + Math.floor(r() * 3), pts = [];
    d += 'M0 0';
    for (var j = 1; j <= seg; j++){
      var rr = len * j / seg, aa = a + (r() - .5) * .28;
      px = Math.cos(aa) * rr; py = Math.sin(aa) * rr; d += 'L' + px.toFixed(1) + ' ' + py.toFixed(1); pts.push([px, py]);
    }
    ends.push(pts);
  }
  for (i = 0; i < n; i++){
    var A = ends[i], B = ends[(i + 1) % n], k = Math.min(A.length, B.length) - 1;
    for (j = 0; j < k; j++) if (r() < .45) f += 'M' + A[j][0].toFixed(1) + ' ' + A[j][1].toFixed(1) + 'L' + B[j][0].toFixed(1) + ' ' + B[j][1].toFixed(1);
  }
  var ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'crack'); svg.setAttribute('width', S * 2); svg.setAttribute('height', S * 2);
  svg.setAttribute('viewBox', (-S) + ' ' + (-S) + ' ' + (S * 2) + ' ' + (S * 2));
  svg.style.left = (x - S) + 'px'; svg.style.top = (y - S) + 'px';
  svg.innerHTML = '<path d="' + d + '"/><path class="f" d="' + f + '"/>';
  parent.appendChild(svg);
  if (!rm) [].forEach.call(svg.querySelectorAll('path'), function(p, i){
    var L = p.getTotalLength ? p.getTotalLength() : 600;
    p.style.strokeDasharray = L; p.animate([{strokeDashoffset:L},{strokeDashoffset:0}], {duration: i ? 900 : 380, easing:'cubic-bezier(.2,.8,.2,1)', fill:'both', delay: i ? 220 : 0});
  });
  return svg;
};

/* ───── 결 ───── */
var cv, cx, W, H, DPR, lines = [], mx = -9999, my = -9999, t0 = performance.now();
G.reveal = 1; G.color = '168,230,214'; G.alpha = 1;
function makeLines(){
  var r = G.rng(20261208), n = mobile ? 3 : 6; lines = [];
  for (var i = 0; i < n; i++) lines.push({
    bx: .06 + (i + r() * .8) / n * .88, a1: 24 + r() * 50, f1: Math.PI * 2 / (700 + r() * 900), s1: .12 + r() * .18, p1: r() * 6,
    a2: 8 + r() * 22, f2: Math.PI * 2 / (220 + r() * 300), s2: .05 + r() * .1, p2: r() * 6, al: .07 + r() * .1, dr: r() * 6
  });
}
function resize(){
  DPR = Math.min(window.devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
  cv.width = W * DPR; cv.height = H * DPR; cx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (rm) draw(0);
}
function bend(x, y, sinks){
  var dx = x - mx, dy = y - my, d = Math.sqrt(dx * dx + dy * dy), R = 140;
  if (d < R){ var k = (1 - d / R); x += (dx >= 0 ? 1 : -1) * k * k * 7; }
  for (var i = 0; i < sinks.length; i++){
    var s = sinks[i], ex = s.x - x, ey = s.y - y, dd = Math.sqrt(ex * ex + ey * ey);
    if (dd < s.R){ var q = s.k * Math.pow(1 - dd / s.R, 1.6); x += ex * q; y += ey * q * .5; }
  }
  return [x, y];
}
function stroke(L, t, x0, y0, y1, sinks, alpha, amp){
  cx.beginPath();
  var first = true, lim = G.reveal * H;
  for (var y = y0; y <= y1; y += 10){
    if (y > lim) break;
    var x = x0 + (L.a1 * Math.sin(y * L.f1 - t * L.s1 + L.p1) + L.a2 * Math.sin(y * L.f2 + t * L.s2 + L.p2)) * amp + Math.sin(t * .03 + L.dr) * W * .03 * amp;
    var p = bend(x, y, sinks);
    if (first){ cx.moveTo(p[0], p[1]); first = false; } else cx.lineTo(p[0], p[1]);
  }
  cx.strokeStyle = 'rgba(' + G.color + ',' + (alpha * G.alpha).toFixed(3) + ')';
  cx.stroke();
}
function draw(t){
  cx.clearRect(0, 0, W, H); cx.lineWidth = 1;
  var sinks = [];
  [].forEach.call(document.querySelectorAll('[data-gyeol-sink]'), function(el){
    var r = el.getBoundingClientRect(); if (r.bottom < -H * .5 || r.top > H * 1.5) return;
    sinks.push({x: r.left + r.width / 2, y: r.top + r.height / 2, R: Math.max(r.width, r.height) * 1.5, k: +el.dataset.gyeolSink});
  });
  for (var i = 0; i < lines.length; i++) stroke(lines[i], t, lines[i].bx * W, -20, H + 20, sinks, lines[i].al, 1);
  [].forEach.call(document.querySelectorAll('[data-gyeol-zone]'), function(el){
    var r = el.getBoundingClientRect(); if (r.bottom < -100 || r.top > H + 100) return;
    var n = Math.round(+el.dataset.gyeolZone * (mobile ? .5 : 1)), rr = G.rng(7);
    for (var j = 0; j < n; j++){
      var L = {a1: 18 + rr() * 26, f1: Math.PI * 2 / (300 + rr() * 300), s1: .1 + rr() * .2, p1: rr() * 6, a2: 4 + rr() * 8, f2: Math.PI * 2 / (120 + rr() * 140), s2: .08, p2: rr() * 6, dr: rr() * 6};
      stroke(L, t, r.left - 24 + (j + .5) / n * (r.width + 48), r.top - 90, r.bottom + 90, sinks, .08 + rr() * .1, .9);
    }
  });
}
var last = 0;
function loop(now){
  requestAnimationFrame(loop);
  if (now - last < 33 || document.hidden) return; last = now;
  draw((now - t0) / 1000);
}
G.redraw = function(){ if (rm && cx) draw(0); };

/* ───── 엘리베이터 ───── */
var FLOORS = [
  ['9','회전','hoejeon.html'],['8','뉴턴 계산기','newton.html'],['7','관찰 기록','notes.html'],['6','이용 수칙','rules.html'],
  ['5','읽기','read.html'],null,['3','사람들','people.html'],['2','소개','about.html'],['1','오늘 하늘 봤어?','index.html']
];
function lift(){
  var cur = document.body.dataset.floor || '', nav = document.createElement('nav');
  nav.className = 'lift'; nav.setAttribute('aria-label', '층');
  if (document.body.dataset.liftHidden !== undefined) nav.hidden = true;
  var h = '<button class="lift-disp" type="button" aria-expanded="false"><span class="arr">▲</span><span class="num">' + (cur || '') + '</span></button><ol>';
  FLOORS.forEach(function(f){
    if (!f){ h += '<li class="gap" aria-hidden="true"></li>'; return; }
    h += '<li><a href="' + f[2] + '"' + (f[0] === cur ? ' aria-current="page"' : '') + '><span class="btn">' + f[0] + '</span><span class="nm">' + f[1] + '</span></a></li>';
  });
  h += '</ol><div class="clock"><span data-stopclock>12:04:11</span></div>';
  nav.innerHTML = h; document.body.appendChild(nav);
  var disp = nav.querySelector('.lift-disp');
  disp.addEventListener('click', function(){ if (innerWidth > 860) return; var o = nav.classList.toggle('open'); disp.setAttribute('aria-expanded', o); });
  G.liftEl = nav;
}

/* ───── 멈춘 시계 ───── */
function clocks(){
  if (!G.sget('ticked')){
    setTimeout(function(){
      if (G.sget('ticked')) return; G.sset('ticked', '1');
      var els = document.querySelectorAll('[data-stopclock]');
      [].forEach.call(els, function(e){ e.textContent = '12:04:12'; });
      setTimeout(function(){ [].forEach.call(els, function(e){ e.textContent = '12:04:11'; }); }, 1000);
    }, 25000 + Math.random() * 60000);
  }
  var fired11 = false, firedNoon = false;
  setInterval(function(){
    var d = new Date(), h = d.getHours(), m = d.getMinutes(), s = d.getSeconds();
    if (h === 23 && m === 0 && s === 0 && !fired11){ fired11 = true; eleven(); }
    if (h === 12 && m === 4 && s === 11 && !firedNoon){ firedNoon = true; noon(); }
  }, 250);
}
function eleven(){
  G.flash(.12);
  var btns = document.querySelectorAll('.lift .btn, .lift-disp .num'), old = [].map.call(btns, function(b){ return b.textContent; });
  [].forEach.call(btns, function(b){ b.textContent = '2'; });
  setTimeout(function(){ [].forEach.call(btns, function(b, i){ b.textContent = old[i]; }); }, 60000);
}
function noon(){
  var c = [].filter.call(document.querySelectorAll('[data-stopclock]'), function(e){ return e.offsetParent; })[0];
  if (!c) return;
  var s = document.createElement('span'); s.className = 'saw'; s.textContent = '봤어?';
  c.parentNode.style.position = c.parentNode.style.position || 'relative';
  c.parentNode.appendChild(s);
  requestAnimationFrame(function(){ s.classList.add('on'); });
  setTimeout(function(){ s.classList.remove('on'); setTimeout(function(){ s.remove(); }, 900); }, 2200);
}

/* ───── 레몬 ───── */
var buf = '', lemonOut = false;
var CODES = {KeyL:'l',KeyE:'e',KeyM:'m',KeyO:'o',KeyN:'n'};
function keys(e){
  var tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.isContentEditable)) return;
  buf = (buf + (CODES[e.code] || '_')).slice(-5);
  if (buf === 'lemon' && !lemonOut){ lemonOut = true; lemon(); }
}
function lemon(){
  var b = document.createElement('button'); b.className = 'lemon'; b.type = 'button'; b.setAttribute('aria-label', '레몬 사탕');
  b.innerHTML = '<svg viewBox="0 0 56 34" aria-hidden="true"><path d="M8 17 1 10v14z M48 17l7-7v14z" fill="#f2e27a" opacity=".55"/><g class="rl"><circle cx="28" cy="17" r="13" fill="#f2e27a"/><circle cx="28" cy="17" r="13" fill="none" stroke="#c9b64e" stroke-width=".8"/><path d="M20 11q5-5 11-3" stroke="#fffbe0" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/><circle cx="33" cy="22" r=".8" fill="#fffbe0"/><circle cx="24" cy="23" r=".6" fill="#fffbe0"/><circle cx="35" cy="14" r=".5" fill="#fffbe0"/></g></svg>';
  document.body.appendChild(b);
  var stop = Math.round(innerWidth * (.16 + Math.random() * .12));
  b.style.right = stop + 'px';
  if (!rm){
    b.animate([{transform:'translateX(' + (stop + 90) + 'px)'},{transform:'translateX(0)'}], {duration:2600, easing:'cubic-bezier(.15,.7,.3,1)'});
    b.querySelector('.rl').animate([{transform:'rotate(720deg)'},{transform:'rotate(0)'}], {duration:2600, easing:'cubic-bezier(.15,.7,.3,1)'});
    b.querySelector('.rl').style.transformOrigin = '28px 17px'; b.querySelector('.rl').style.transformBox = 'view-box';
  }
  b.addEventListener('click', function(){
    var s = document.createElement('div'), r = b.getBoundingClientRect();
    s.className = 'lemon-say'; s.textContent = '악, 셔.'; s.style.left = (r.left + 6) + 'px'; s.style.top = (r.top - 26) + 'px';
    document.body.appendChild(s); requestAnimationFrame(function(){ s.style.opacity = 1; });
    setTimeout(function(){ s.style.opacity = 0; setTimeout(function(){ s.remove(); }, 300); }, 1000);
  });
}

/* ───── 두 번째 탭 ───── */
function strip(root){
  var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode: function(n){
    var p = n.parentNode && n.parentNode.nodeName; return (p === 'SCRIPT' || p === 'STYLE' || p === 'TEXTAREA') ? 2 : 1; }}), n;
  while ((n = w.nextNode())) if (/[  ]/.test(n.data) && /\S/.test(n.data)) n.data = n.data.replace(/[  ]+/g, '');
}
function tabs(){
  try{
    var bc = new BroadcastChannel('gyeol'), id = Math.random().toString(36).slice(2), second = false;
    bc.onmessage = function(e){
      var m = e.data || {};
      if (m.t === 'hello' && m.id !== id && !second) bc.postMessage({t:'here', to:m.id});
      if (m.t === 'here' && m.to === id && !second){
        second = true; G.secondTab = true; document.documentElement.classList.add('ghost-tab'); strip(document.body);
        new MutationObserver(function(ms){ ms.forEach(function(x){
          if (x.type === 'characterData') strip(x.target.parentNode || document.body);
          [].forEach.call(x.addedNodes, function(a){ strip(a.nodeType === 3 ? a.parentNode : a); });
        }); }).observe(document.body, {childList:true, subtree:true, characterData:true});
      }
    };
    bc.postMessage({t:'hello', id:id});
  }catch(e){}
}

/* ───── 시작 ───── */
function init(){
  cv = document.createElement('canvas'); cv.id = 'gyeol'; cv.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(cv, document.body.firstChild); cx = cv.getContext('2d');
  flashEl = document.createElement('div'); flashEl.id = 'flash'; document.body.appendChild(flashEl);
  makeLines(); resize(); addEventListener('resize', resize);
  addEventListener('pointermove', function(e){ mx = e.clientX; my = e.clientY; }, {passive:true});
  document.addEventListener('pointerleave', function(){ mx = my = -9999; });
  if (rm){ addEventListener('scroll', function(){ draw(0); }, {passive:true}); draw(0); } else requestAnimationFrame(loop);
  if (document.body.dataset.floor !== undefined) lift();
  clocks(); tabs();
  addEventListener('keydown', keys);
}
if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
})();
