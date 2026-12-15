/* הלוגו של שחק: כלי העט מצייר את קו המתאר ליד השם, הופך לראש ולגוף, והציפור מנופפת.
   בגלילה הראשונה היא ממריאה, עפה לפינה העליונה ונוחתת שם כקישור לראש הדף.
   מי שביקש הפחתת תנועה, או מי שכבר ראה את האנימציה בביקור הזה, רואה את הלוגו ישר בפינה. */
(function () {
  var wrap = document.querySelector('.pb-wrap'), svg = wrap && wrap.querySelector('svg.pb');
  if (!wrap || !svg) return;
  var NS = 'http://www.w3.org/2000/svg', VI = '#462C8C', GOLD = '#FBC926', CORNER = 56, GAP = 10;
  var CALM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var seen = false; try { seen = sessionStorage.getItem('pb-seen') === '1'; } catch (e) {}
  var hasLib = !!(window.gsap && window.MorphSVGPlugin);

  // ---------- מיקומים ----------
  function rtl() { return document.documentElement.dir !== 'ltr'; }
  function cornerBox() { // הפינה שמול כפתור השפה (הוא מחליף צד בין עברית לאנגלית)
    var w = document.documentElement.clientWidth, lb = document.getElementById('lang-btn'), r = lb && !lb.hidden ? lb.getBoundingClientRect() : null;
    var langOnRight = r && r.width ? (r.left + r.width / 2) > w / 2 : rtl();
    var c = window.matchMedia && matchMedia('(max-width: 700px)').matches ? 44 : CORNER; // בנייד: קטנה יותר, בתוך עיגול כמו כפתור השפה
    return { x: langOnRight ? GAP : w - GAP - c, y: GAP, s: c };
  }
  function heroBox() { // ליד השם: בצד שאחרי סוף השורה (שמאל בעברית), בגובה השם
    var h1 = document.querySelector('.hero h1'); if (!h1) return cornerBox();
    var rg = document.createRange(); rg.selectNodeContents(h1); // המילים עצמן, לא כל רוחב השורה
    var r = rg.getBoundingClientRect(), w = document.documentElement.clientWidth;
    var room = rtl() ? r.left - 8 : w - r.right - 8, s = Math.round(Math.min(130, r.height * 0.95, room - 8));
    if (s < 52) { s = Math.round(Math.min(72, r.height * 0.6)); return { x: rtl() ? r.left : r.right - s, y: r.top - s - 6, s: s }; }
    return { x: rtl() ? r.left - s - 8 : r.right + 8, y: r.top + (r.height - s) / 2, s: s };
  }
  function place(b) { wrap.style.left = b.x + 'px'; wrap.style.top = b.y + 'px'; wrap.style.width = wrap.style.height = b.s + 'px'; }
  function landed() {
    wrap.classList.add('pb-landed'); wrap.removeAttribute('tabindex'); wrap.removeAttribute('aria-hidden');
    try { sessionStorage.setItem('pb-seen', '1'); } catch (e) {}
  }
  function goCorner() { place(cornerBox()); landed(); }
  window.addEventListener('resize', function () { if (wrap.classList.contains('pb-landed')) place(cornerBox()); else if (!flying) place(heroBox()); });
  document.addEventListener('langchange', function () { if (wrap.classList.contains('pb-landed')) place(cornerBox()); else if (!flying) place(heroBox()); });
  wrap.addEventListener('click', function (e) { // חזרה לראש הדף
    e.preventDefault(); window.scrollTo({ top: 0, behavior: CALM ? 'auto' : 'smooth' });
    var t = document.getElementById('top'); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
  });

  if (CALM || seen || !hasLib || window.scrollY > 120) { goCorner(); return; }

  // ---------- הכנה ----------
  gsap.registerPlugin(MorphSVGPlugin);
  var S2R = MorphSVGPlugin.stringToRawPath, R2S = MorphSVGPlugin.rawPathToString;
  function mapRaw(raw, f) { return raw.map(function (seg) { var o = seg.slice(); for (var i = 0; i < o.length; i += 2) { var p = f(o[i], o[i + 1]); o[i] = p[0]; o[i + 1] = p[1]; } return o; }); }
  function mat(a, b, c, d, e, f) { return function (x, y) { return [a * x + c * y + e, b * x + d * y + f]; }; }
  var all = svg.querySelector('.pb-all'), OL = [].slice.call(svg.querySelectorAll('.pb-ol')), wing = svg.querySelector('.pb-wing'), pen = svg.querySelector('.pb-pen'),
    barrel = svg.querySelector('.pb-barrel'), nibWrap = pen.querySelector('g[mask]'), tails = [].slice.call(svg.querySelectorAll('.pb-tail')),
    tailG = svg.querySelector('.pb-tails'), anchors = svg.querySelector('.pb-anchors');
  var flying = false;
  place(heroBox()); wrap.classList.add('pb-live');

  // החוד בלוגו: קצה, ציר וקו מתאר
  var nibG = pen.querySelector('g[transform]'), nibP = nibG.querySelector('path'), m = nibG.transform.baseVal.consolidate().matrix, best = null, nl = nibP.getTotalLength();
  for (var i = 0; i <= 200; i++) { var q = nibP.getPointAtLength(nl * i / 200); if (!best || q.x > best.x) best = q; }
  var M = mat(m.a, m.b, m.c, m.d, m.e, m.f), tipA = M(best.x, best.y), tip = { x: tipA[0], y: tipA[1] };
  var nibOutline = R2S(mapRaw(S2R(nibP.getAttribute('d')), M));

  // כלי העט: צורת החוד האמיתית בסגנון סמן (לבן עם קו שחור); הקצה ב-0,0 והבסיס כלפי מעלה
  var TOOL_H = 25, k = TOOL_H / best.x, toLocal = function (x, y) { return [-(y - best.y) * k, (x - best.x) * k]; };
  var TOOL_NIB = R2S(mapRaw(S2R(nibP.getAttribute('d')), toLocal)), s1 = toLocal(20.4, 0), s2 = toLocal(best.x - 3, 0), bw = 0;
  S2R(TOOL_NIB).forEach(function (seg) { for (var i = 0; i < seg.length; i += 2) bw = Math.max(bw, Math.abs(seg[i])); });
  var cw = bw * 0.92, cy1 = -TOOL_H - 6.2, cy2 = -TOOL_H - 1.6;
  var TOOL_COLLAR = 'M' + (-cw) + ',' + cy1 + ' L' + cw + ',' + cy1 + ' L' + cw + ',' + cy2 + ' L' + (-cw) + ',' + cy2 + ' Z';
  var tool = document.createElementNS(NS, 'g');
  tool.innerHTML = '<g><path d="' + TOOL_NIB + '" fill="#fff" stroke="#111" stroke-width="1.2" stroke-linejoin="round"/><path d="' + TOOL_COLLAR + '" fill="#fff" stroke="#111" stroke-width="1.2" stroke-linejoin="round"/>' +
    '<path d="M' + s2[0] + ',' + s2[1] + ' L' + s1[0] + ',' + s1[1] + '" stroke="#111" stroke-width="1.1" stroke-linecap="round"/><circle cx="' + s1[0] + '" cy="' + s1[1] + '" r="' + (5 * k) + '" fill="#fff" stroke="#111" stroke-width="1.1"/></g>';
  all.appendChild(tool);
  var toolIn = tool.firstChild, DRAW_ROT = 40, DRAW_S = 1.3, TR = { r: DRAW_ROT, s: DRAW_S * .6 };
  function applyTool() { toolIn.setAttribute('transform', 'rotate(' + TR.r + ') scale(' + TR.s + ')'); }
  var FINAL_ROT = Math.atan2(m.b, m.a) * 180 / Math.PI - 90, FINAL_S = 1 / k;
  while (FINAL_ROT - DRAW_ROT > 180) FINAL_ROT -= 360; while (FINAL_ROT - DRAW_ROT < -180) FINAL_ROT += 360;
  var mNib = document.createElementNS(NS, 'path'), mBody = document.createElementNS(NS, 'path');
  [mBody, mNib].forEach(function (p) { p.setAttribute('stroke', '#111'); p.setAttribute('stroke-width', '1.2'); p.setAttribute('stroke-linejoin', 'round'); p.setAttribute('fill', '#fff'); p.style.display = 'none'; all.appendChild(p); });

  // קווי מתאר לפי הסדר: הכנף, ה-ח' כצורה אחת שלמה, ולבסוף הראש (החוד) – כך הכלי מסיים בקצה החוד והופך אליו
  var LENS = OL.map(function (el) { var L = el.getTotalLength(); el.style.stroke = VI; el.style.strokeWidth = 1.1; el.style.strokeLinejoin = 'round'; el.style.strokeDasharray = L; el.style.strokeDashoffset = L; return L; });
  [wing, barrel].concat(tails).forEach(function (el) { el.style.fillOpacity = 0; });
  gsap.set(nibWrap, { opacity: 0 });
  var handle = null;
  function anchorAt(el, L, len) {
    var p = el.getPointAtLength(len), a = el.getPointAtLength(Math.max(0, len - 2)), b = el.getPointAtLength(Math.min(L, len + 2));
    var ang = Math.atan2(b.y - a.y, b.x - a.x), hx = Math.cos(ang) * 9, hy = Math.sin(ang) * 9;
    if (handle) gsap.to(handle, { opacity: 0, duration: .25 });
    handle = document.createElementNS(NS, 'g');
    handle.innerHTML = '<line x1="' + (p.x - hx) + '" y1="' + (p.y - hy) + '" x2="' + (p.x + hx) + '" y2="' + (p.y + hy) + '" stroke="' + VI + '" stroke-width=".5"/><circle cx="' + (p.x - hx) + '" cy="' + (p.y - hy) + '" r="1.1" fill="' + VI + '"/><circle cx="' + (p.x + hx) + '" cy="' + (p.y + hy) + '" r="1.1" fill="' + VI + '"/>';
    anchors.appendChild(handle);
    var r = document.createElementNS(NS, 'rect'); r.setAttribute('x', p.x - 1.6); r.setAttribute('y', p.y - 1.6); r.setAttribute('width', 3.2); r.setAttribute('height', 3.2); r.setAttribute('fill', '#fff'); r.setAttribute('stroke', VI); r.setAttribute('stroke-width', '.7');
    anchors.appendChild(r); gsap.from(r, { scale: 0, transformOrigin: '50% 50%', duration: .3, ease: 'back.out(3)' });
  }

  // כנף חיה: מה שבתוך גוף העט או קרוב אליו לא זז; החלק הרחוק מסתובב ונפתח כמו מניפה
  var wingRaw = S2R(wing.getAttribute('d')), ROOT = { x: 96, y: 168 }, bb = wing.getBBox();
  var AXA = Math.atan2(bb.y - ROOT.y, bb.x + bb.width - ROOT.x), AL = Math.hypot(bb.x + bb.width - ROOT.x, bb.y - ROOT.y), U0 = .18, W = { rot: 0, curl: 0, fan: 1 };
  function wrapA(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
  var BODY = [barrel].concat(tails), bodyPts = [], probe = svg.createSVGPoint();
  BODY.forEach(function (el) { var L = el.getTotalLength(); for (var t = 0; t <= L; t += 1) { var q = el.getPointAtLength(t); bodyPts.push(q.x, q.y); } });
  function bodyW(x, y) {
    probe.x = x; probe.y = y; for (var i = 0; i < BODY.length; i++) { if (BODY[i].isPointInFill(probe)) return 0; }
    var md = 1e9; for (var j = 0; j < bodyPts.length; j += 2) { var dx = bodyPts[j] - x, dy = bodyPts[j + 1] - y, d = dx * dx + dy * dy; if (d < md) md = d; }
    var t = Math.min(1, Math.sqrt(md) / 26); return t * t * (3 - 2 * t);
  }
  var WGT = wingRaw.map(function (seg) { var w = []; for (var i = 0; i < seg.length; i += 2) { var r = Math.hypot(seg[i] - ROOT.x, seg[i + 1] - ROOT.y), sr = Math.max(0, Math.min(1, (r / AL - U0) / (1 - U0))); sr = sr * sr * (3 - 2 * sr); w.push(sr * bodyW(seg[i], seg[i + 1])); } return w; });
  function bendWing() {
    var R = W.rot * Math.PI / 180, C = W.curl * Math.PI / 180, F = W.fan;
    var out = wingRaw.map(function (seg, si) { var o = seg.slice(), ws = WGT[si]; for (var i = 0; i < o.length; i += 2) {
      var s = ws[i / 2], dx = seg[i] - ROOT.x, dy = seg[i + 1] - ROOT.y, r = Math.hypot(dx, dy), phi = Math.atan2(dy, dx), phi2 = AXA + wrapA(phi - AXA) * (1 + (F - 1) * s) + R * s + C * s * s;
      o[i] = ROOT.x + r * Math.cos(phi2); o[i + 1] = ROOT.y + r * Math.sin(phi2); } return o; });
    wing.setAttribute('d', R2S(out));
  }
  var UP = { rot: -48, curl: 16, fan: 1.75 }, DOWN = { rot: 42, curl: -14, fan: .6 }, BRAKE = { rot: -24, curl: 8, fan: 1.35 }, REST = { rot: 0, curl: 0, fan: 1 }, C0 = '120 130';
  function beat(tl, pose, dur, ease, tilt, lift, at) {
    tl.to(W, Object.assign({}, pose, { duration: dur, ease: ease, onUpdate: bendWing }), at || '>');
    tl.to(all, { rotation: tilt, y: lift, svgOrigin: C0, duration: dur, ease: 'sine.inOut' }, '<');
    tl.to(tailG, { rotation: -tilt * 2, svgOrigin: '95 175', duration: dur, ease: 'sine.inOut' }, '<+.08');
  }
  function rest(tl, dur) {
    tl.to(W, Object.assign({}, REST, { duration: dur, ease: 'back.out(1.2)', onUpdate: bendWing }));
    tl.to(all, { rotation: 0, y: 0, svgOrigin: C0, duration: dur, ease: 'sine.out' }, '<');
    tl.to(tailG, { rotation: 0, svgOrigin: '95 175', duration: dur * .9, ease: 'sine.out' }, '<+.08');
  }

  // ---------- שלב 1: ליד השם (פחות מ-3 שניות) ----------
  var s0 = OL[0].getPointAtLength(0); gsap.set(tool, { x: s0.x, y: s0.y, opacity: 0 }); applyTool();
  var intro = gsap.timeline({ delay: .05, onComplete: function () { introDone = true; if (wantFly) fly(); } }), introDone = false, wantFly = false;
  intro.to(tool, { opacity: 1, duration: .2 }).to(TR, { s: DRAW_S, duration: .3, ease: 'back.out(2.5)', onUpdate: applyTool }, '<');
  var DUR = [.95, .85, .45], NA = [7, 6, 3];
  OL.forEach(function (el, i) {
    var L = LENS[i], st = { v: 0 }, made = 0, n = NA[i], p0 = el.getPointAtLength(0);
    if (i) intro.to(tool, { x: p0.x, y: p0.y, duration: .14, ease: 'power2.inOut' });
    intro.to(st, { v: 1, duration: DUR[i], ease: 'sine.inOut', onUpdate: function () {
      var d = L * st.v, p = el.getPointAtLength(d); el.style.strokeDashoffset = L - d; gsap.set(tool, { x: p.x, y: p.y });
      while (made < n && d >= L * (made + .5) / n) { anchorAt(el, L, L * (made + .5) / n); made++; }
    } });
  });
  intro
    .addLabel('go')
    .to(tool, { x: tip.x, y: tip.y, duration: .3, ease: 'power2.inOut' }, 'go')
    .to(TR, { r: FINAL_ROT, s: FINAL_S, duration: .3, ease: 'power2.inOut', onUpdate: applyTool }, 'go')
    .to(anchors, { opacity: 0, duration: .25 }, 'go')
    .to([wing].concat(tails), { fillOpacity: 1, duration: .4, ease: 'power2.out' }, 'go+=.1')
    .call(function () {
      var A = all.getCTM().inverse();
      function here(el) { var c = A.multiply(el.getCTM()); return R2S(mapRaw(S2R(el.getAttribute('d')), mat(c.a, c.b, c.c, c.d, c.e, c.f))); }
      mNib.setAttribute('d', here(toolIn.children[0])); mBody.setAttribute('d', here(toolIn.children[1]));
      mNib.style.display = mBody.style.display = ''; gsap.set(tool, { opacity: 0 });
    }, null, 'go+=.3')
    .addLabel('morph', 'go+=.3')
    .to(mNib, { morphSVG: { shape: nibOutline, shapeIndex: 'auto' }, fill: GOLD, stroke: 'rgba(17,17,17,0)', duration: .45, ease: 'power2.inOut' }, 'morph')
    .to(nibWrap, { opacity: 1, duration: .4 }, 'morph')
    .to(mBody, { morphSVG: { shape: barrel.getAttribute('d'), shapeIndex: 'auto' }, fill: VI, stroke: 'rgba(17,17,17,0)', duration: .5, ease: 'power3.out' }, 'morph+=.03')
    .to(OL, { strokeOpacity: 0, duration: .3 }, 'morph+=.15')
    .set(barrel, { fillOpacity: 1 }, 'morph+=.53')
    .call(function () { mNib.remove(); mBody.remove(); tool.remove(); anchors.remove(); }, null, 'morph+=.54')
    .addLabel('flap', 'morph+=.35');
  beat(intro, UP, .34, 'sine.inOut', 1, 2, 'flap'); beat(intro, DOWN, .28, 'power2.inOut', -1.2, -4); rest(intro, .36);

  // ---------- שלב 2: בגלילה הראשונה – מעוף לפינה ונחיתה ----------
  function onScroll() { if (window.scrollY < 8) return; window.removeEventListener('scroll', onScroll); wantFly = true; if (introDone) fly(); }
  window.addEventListener('scroll', onScroll, { passive: true });
  function fly() { // כל הורדת כנף דוחפת קדימה ומרימה; בהרמת הכנף הציפור גולשת ושוקעת מעט
    if (flying) return; flying = true;
    var a = { x: parseFloat(wrap.style.left), y: parseFloat(wrap.style.top), s: parseFloat(wrap.style.width) }, b = cornerBox();
    var c = { x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) - 30 }, P = { t: 0, L: 0 }, k = a.s / 100;
    function upd() {
      var t = P.t, u = 1 - t, x = u * u * a.x + 2 * u * t * c.x + t * t * b.x, y = u * u * a.y + 2 * u * t * c.y + t * t * b.y + P.L * k * (1 - t * .7), s = a.s + (b.s - a.s) * t;
      wrap.style.left = x + 'px'; wrap.style.top = y + 'px'; wrap.style.width = wrap.style.height = s + 'px';
    }
    var f = gsap.timeline({ onComplete: function () { place(cornerBox()); landed(); } });
    function stroke(pose, dur, eW, t1, L1, eT, tilt) {
      f.to(W, Object.assign({}, pose, { duration: dur, ease: eW, onUpdate: bendWing }), '>');
      f.to(P, { t: t1, L: L1, duration: dur, ease: eT, onUpdate: upd }, '<');
      f.to(all, { rotation: tilt, svgOrigin: C0, duration: dur, ease: 'sine.inOut' }, '<');
      f.to(tailG, { rotation: -tilt * 2, svgOrigin: '95 175', duration: dur, ease: 'sine.inOut' }, '<+.06');
    }
    // מעוף של יונה: הרבה פעימות מהירות; כל הורדה דוחפת קדימה ומרימה מעט, כל הרמה גולשת ושוקעת מעט
    var PUP = { rot: -38, curl: 12, fan: 1.55 }, PDOWN = { rot: 34, curl: -10, fan: .7 }, BEATS = 6, t = 0;
    for (var n = 0; n < BEATS; n++) {
      var g = 1 - n / BEATS * .35;                       // הדחיפה נחלשת קצת לקראת הנחיתה
      t += .022; stroke(PUP, .11, 'sine.inOut', t, 2, 'sine.out', .8);
      t += .15 * g; stroke(PDOWN, .1, 'power2.inOut', Math.min(.97, t), -5, 'power2.out', -1);
    }
    stroke(BRAKE, .26, 'sine.out', 1, -2, 'sine.out', .5);          // בלימה
    f.to(W, Object.assign({}, REST, { duration: .45, ease: 'back.out(1.2)', onUpdate: bendWing }));
    f.to(P, { L: 0, duration: .45, ease: 'sine.out', onUpdate: upd }, '<');
    f.to(all, { rotation: 0, svgOrigin: C0, duration: .5, ease: 'sine.out' }, '<');
    f.to(tailG, { rotation: 0, svgOrigin: '95 175', duration: .45, ease: 'sine.out' }, '<+.06');
  }
})();
