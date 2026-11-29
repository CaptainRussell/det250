/* explore.js: the deck's slider charts, small enough for a phone (Captain Russell, 25 Nov 2026: "for these charts
 * that have a slider or options, have this shown on the user's phone, so they can interact with the chart and see
 * for themselves"). The deck says which one is on the screen; the phone page mounts the same chart here.
 *   FRExplore.mount(el, id)  draws chart id ('life', 'wait', 'tsp', 'zoom', 'funds') into el, returns { destroy }
 *   FRExplore.has(id)        whether there is a phone version of that chart
 * Uses FR.LIFE (../lessons/shared/fr.js) and FR.DATA.fr3 (../lessons/c3-brs/scene.js), the same numbers as the deck.
 * Code organized with help from Claude (Anthropic), Nov 2026.
 */
(function (root) {
  'use strict';
  // what this phone picked on the sliders, for the Day 1 plan at the end (localStorage d250-fr-plan-v1)
  root.FRPlan = {
    get() { try { return JSON.parse(localStorage.getItem('d250-fr-plan-v1')) || {}; } catch (e) { return {}; } },
    set(o) { try { localStorage.setItem('d250-fr-plan-v1', JSON.stringify(Object.assign(this.get(), o))); } catch (e) {} },
  };
  const NS = 'http://www.w3.org/2000/svg';
  const W = 340, H = 210, X0 = 44, X1 = 330, Y0 = 186, Y1 = 14;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
  const kM = (n) => (n >= 1e6 ? '$' + (n / 1e6).toFixed(1) + 'M' : '$' + Math.round(n / 1000).toLocaleString('en-US') + 'K');
  const COL = { green: '#3fd69a', red: '#ff6f7d', cyan: '#4ea8ff', amber: '#e8b54a', line: '#2b4370', faint: '#7083a6', panel: '#152a4d' };
  function sv(tag, a, p) { const n = document.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); if (p) p.appendChild(n); return n; }
  const pathOf = (pts) => 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');

  // the frame every chart shares: a title, the chart, readouts, then the controls
  function frame(el, title, hint) {
    el.innerHTML = `<div class="ex"><h2>${title}</h2><p class="hint">${hint}</p><svg viewBox="0 0 ${W} ${H}" class="exc"></svg><div class="exr"></div><div class="exs"></div></div>`;
    const svg = el.querySelector('svg');
    return { svg, r: el.querySelector('.exr'), s: el.querySelector('.exs') };
  }
  function grid(svg, lo, hi, step, f) {
    const g = sv('g', {}, svg);
    for (let v = lo; v <= hi + 1e-9; v += step) {
      const y = Y0 - (Y0 - Y1) * (v - lo) / (hi - lo);
      sv('line', { x1: X0, x2: X1, y1: y, y2: y, stroke: COL.line, 'stroke-width': 1 }, g);
      sv('text', { x: X0 - 6, y: y + 4, 'text-anchor': 'end', fill: COL.faint, 'font-size': 11, 'font-weight': 700 }, g).textContent = f(v);
    }
    return g;
  }
  function stat(host, lab, cls) { const d = document.createElement('div'); d.className = 'st'; d.innerHTML = `<span>${lab}</span><b class="${cls || ''}"></b>`; host.appendChild(d); return d.querySelector('b'); }
  function range(host, o) {
    const d = document.createElement('label'); d.className = 'rg';
    d.innerHTML = `<span class="rl">${o.label}<b></b></span><input type="range" min="${o.min}" max="${o.max}" step="${o.step}" value="${o.value}">` +
      (o.ends ? `<span class="re"><i>${o.ends[0]}</i><i>${o.ends[1]}</i></span>` : '');
    host.appendChild(d);
    const inp = d.querySelector('input'), out = d.querySelector('.rl b');
    const paint = () => { const v = +inp.value; inp.style.setProperty('--fill', ((v - o.min) / (o.max - o.min) * 100) + '%'); out.textContent = o.show(v); o.on(v); };
    inp.addEventListener('input', () => { paint(); if (o.keep) o.keep(+inp.value); });
    return { paint, get value() { return +inp.value; } };
  }

  const CHARTS = {
    // ---- invest the difference for 4 years, then leave it alone
    life(el) {
      const L = root.FR.LIFE, MAXB = Math.round(L.TAKE - 2000), HI = 2.4e6;
      const f = frame(el, 'How much do you invest?', `Your first month's gross pay: ${money(L.PAY)}. About ${money(L.TAX)} goes to taxes. Slide right to invest more.`);
      // the paycheck bar above the chart, like the big screen: taxes, what you spend, what you invest
      const bar = document.createElementNS(NS, 'svg'); bar.setAttribute('viewBox', `0 0 ${W} 44`); bar.setAttribute('class', 'exc exbar'); f.svg.before(bar);
      const bx = (v) => (W - 4) * v / L.PAY;
      sv('rect', { x: 2, y: 2, width: W - 4, height: 40, rx: 8, fill: COL.panel, stroke: COL.line }, bar);
      sv('rect', { x: 2, y: 2, width: bx(L.TAX), height: 40, rx: 8, fill: COL.red }, bar);
      sv('text', { x: 2 + bx(L.TAX) / 2, y: 27, 'text-anchor': 'middle', fill: '#1c0507', 'font-size': 11, 'font-weight': 850 }, bar).textContent = 'Taxes';
      const spR = sv('rect', { x: 2 + bx(L.TAX), y: 2, height: 40, rx: 8, fill: COL.amber }, bar), inR = sv('rect', { y: 2, height: 40, rx: 8, fill: COL.green }, bar);
      const spT = sv('text', { x: 10 + bx(L.TAX), y: 27, fill: '#1a1203', 'font-size': 13, 'font-weight': 850 }, bar), inT = sv('text', { x: W - 10, y: 27, 'text-anchor': 'end', fill: '#04140e', 'font-size': 13, 'font-weight': 850 }, bar);
      grid(f.svg, 0, 2e6, 5e5, (v) => (v ? '$' + v / 1e6 + 'M' : '$0'));
      const ax = (a) => X0 + (X1 - X0) * (a - L.AGE) / (60 - L.AGE);
      [L.AGE, L.AGE + 4, 40, 60].forEach((a) => { sv('text', { x: ax(a), y: H - 2, 'text-anchor': 'middle', fill: COL.faint, 'font-size': 11, 'font-weight': 700 }, f.svg).textContent = a; });
      sv('line', { x1: ax(L.AGE + 4), x2: ax(L.AGE + 4), y1: Y1, y2: Y0, stroke: COL.faint, 'stroke-dasharray': '3 4' }, f.svg);
      const area = sv('path', { fill: 'rgba(63,214,154,.15)' }, f.svg), ln = sv('path', { fill: 'none', stroke: COL.green, 'stroke-width': 3.5, 'stroke-linejoin': 'round' }, f.svg);
      const b1 = stat(f.r, 'Invest a month', 'g'), b2 = stat(f.r, 'After 4 years', 'g'), b3 = stat(f.r, 'At 60', 'g');
      const rg = range(f.s, { label: 'You invest ', min: 0, max: MAXB, step: 1, value: 0, ends: ['Spend it all', 'Live on $2,000'], show: money, keep: (v) => FRPlan.set({ invest: v }),
        on(v) {
          const pts = L.curve(v).map(([a, b]) => [ax(a), Y0 - (Y0 - Y1) * Math.min(b, HI) / HI]);
          ln.setAttribute('d', pathOf(pts)); area.setAttribute('d', pathOf(pts) + `L${X1} ${Y0}L${X0} ${Y0}Z`);
          const ws = bx(L.TAKE - v); spR.setAttribute('width', Math.max(0, ws)); inR.setAttribute('x', 2 + bx(L.TAX) + ws); inR.setAttribute('width', Math.max(0, bx(v)));
          spT.textContent = ws > 120 ? 'Spend ' + money(L.TAKE - v) : ''; inT.textContent = bx(v) > 92 ? 'Invest ' + money(v) : '';
          const g = L.grow(v); b1.textContent = money(v); b2.textContent = kM(g.f4); b3.textContent = '$' + (g.f60 / 1e6).toFixed(1) + 'M';
        } });
      rg.paint();
      return {};
    },

    // ---- your own numbers: invest each month and a starting debt, on a locked axis (Captain Russell, 25 Nov 2026)
    wait(el) {
      const f = frame(el, 'Your own numbers', 'Pick what you\'d invest each month and any debt you start with. Debt grows at 6%, investments at 7%.');
      const ax = (a) => X0 + (X1 - X0) * (a - 22) / 38, LO = -2e5, HI = 4.5e6, ay = (v) => Y0 - (Y0 - Y1) * (Math.min(v, HI) - LO) / (HI - LO);
      [22, 30, 40, 50, 60].forEach((a) => { sv('text', { x: ax(a), y: H - 2, 'text-anchor': 'middle', fill: COL.faint, 'font-size': 11, 'font-weight': 700 }, f.svg).textContent = a; });
      for (let v = 0; v <= 4e6; v += 1e6) {
        sv('line', { x1: X0, x2: X1, y1: ay(v), y2: ay(v), stroke: v ? COL.line : COL.faint, 'stroke-width': 1 }, f.svg);
        sv('text', { x: X0 - 6, y: ay(v) + 4, 'text-anchor': 'end', fill: COL.faint, 'font-size': 11, 'font-weight': 700 }, f.svg).textContent = v ? '$' + v / 1e6 + 'M' : '$0';
      }
      const aA = sv('path', { fill: 'rgba(63,214,154,.12)' }, f.svg), lA = sv('path', { fill: 'none', stroke: COL.green, 'stroke-width': 3.5 }, f.svg);
      const run = (mo, debt) => { const pts = []; let b = debt, free = debt >= 0 ? 22 : null; for (let m = 0; m <= 456; m++) { if (m % 3 === 0) pts.push([22 + m / 12, b]); b = b * Math.pow(b < 0 ? 1.06 : 1.07, 1 / 12) + mo; if (free == null && b >= 0) free = 22 + (m + 1) / 12; } pts.free = free; return pts; };
      const R = root.FR.fmtR;
      const sA = stat(f.r, 'At 60', 'g'), sB = stat(f.r, 'You put in', ''), sC = stat(f.r, 'Out of debt', 'a');
      let mo = 500, d = 0;
      const draw = () => {
        const A = run(mo, d), pa = A.map(([a, v]) => [ax(a), ay(v)]), z = ay(0);
        lA.setAttribute('d', pathOf(pa)); aA.setAttribute('d', pathOf(pa) + `L${X1} ${z}L${X0} ${z}Z`);
        sA.textContent = R(A[A.length - 1][1]); sB.textContent = R(mo * 12 * 38);
        sC.textContent = d < 0 ? (A.free == null ? 'After 60' : 'Age ' + Math.ceil(A.free * 2) / 2) : 'No debt';
      };
      range(f.s, { label: 'Invest a month ', min: 100, max: 2000, step: 50, value: 500, ends: ['$100', '$2,000'], show: money, keep: (v) => FRPlan.set({ invest: v }), on(v) { mo = v; draw(); } }).paint();
      range(f.s, { label: 'Starting debt ', min: -50000, max: 0, step: 5000, value: 0, ends: ['−$50K', '$0'], show: (v) => (v ? '−' + kM(-v) : '$0'), on(v) { d = v; draw(); } }).paint();
      return {};
    },

    // ---- the TSP: you, the Air Force, 20 years later
    tsp(el) {
      const D3 = root.FR.DATA.fr3, BASE = 4150.20, MAXP = 25, AT = [];
      for (let x = 0; x <= MAXP; x++) AT.push(D3.at20(x));
      const f = frame(el, 'Your TSP contribution', 'The Air Force puts in 1%, then matches you up to 4% more once you hit 2 years.');
      const bw = (X1 - X0) / (MAXP + 1);
      grid(f.svg, 0, AT[MAXP], AT[MAXP] / 4, kM);
      const bars = AT.map((v, x) => {
        const h = (Y0 - Y1) * v / AT[MAXP];
        const r = sv('rect', { x: X0 + x * bw + 2, y: Y0 - h, width: bw - 4, height: h, rx: 2, fill: COL.panel }, f.svg);
        if (x % 5 === 0) sv('text', { x: X0 + x * bw + bw / 2, y: H - 2, 'text-anchor': 'middle', fill: COL.faint, 'font-size': 11, 'font-weight': 700 }, f.svg).textContent = x + '%';
        return r;
      });
      const sY = stat(f.r, 'You a month', 'c'), sG = stat(f.r, 'Air Force', 'g'), s20 = stat(f.r, 'After 20 yrs', 'g');
      range(f.s, { label: 'You put in ', min: 0, max: MAXP, step: 1, value: 0, ends: ['0%', '25%'], show: (v) => v + '%', keep: (v) => FRPlan.set({ tsp: v }),
        on(v) {
          bars.forEach((b, i) => b.setAttribute('fill', i === v ? (i >= 5 ? COL.green : COL.red) : i >= 5 ? '#174a3a' : COL.panel));
          sY.textContent = money(BASE * v / 100); sG.textContent = money(BASE * D3.govPct(v, 3) / 100) + ' (' + D3.govPct(v, 3) + '%)'; s20.textContent = kM(AT[v]);
        } }).paint();
      return {};
    },

    // ---- when in doubt, zoom out
    zoom(el) {
      // five buttons, not a slider (Captain Russell, 25 Nov 2026); the chart itself is FR.DATA.fr3.zoomChart, the same as the big screen
      const D = root.FR.DATA.fr3, Z = D.ZOOMS.filter((z) => !z.off);
      const f = frame(el, 'When in Doubt, Zoom Out', 'The C Fund tracks the S&amp;P 500. Tap a time frame. The gold strip is the one you just saw.');
      f.svg.setAttribute('viewBox', `0 0 ${W} ${H + 14}`);
      const zc = D.zoomChart({ svg: f.svg, box: { x0: X0 + 8, x1: X1, y0: Y0, y1: Y1 + 14 }, sw: 3.5, fs: 11, col: { green: COL.green, red: COL.red, gold: COL.amber, line: COL.line, faint: COL.faint, soft: '#b9c6de' } });
      const when = sv('text', { x: X0 + 8, y: H + 10, fill: COL.faint, 'font-size': 11, 'font-weight': 700 }, f.svg);
      const sW = stat(f.r, 'Window', ''), sC = stat(f.r, 'Change', 'g');
      const seg = document.createElement('div'); seg.className = 'exseg'; seg.setAttribute('role', 'radiogroup'); seg.setAttribute('aria-label', 'Time frame');
      seg.innerHTML = Z.map((z, i) => `<button type="button" role="radio">${z.name.replace('One hundred', '100').replace('Ten', '10')}</button>`).join('');
      f.s.appendChild(seg);
      const btns = [...seg.children];
      const pick = (n, now) => {
        zc.go(n, now); btns.forEach((b, i) => { b.classList.toggle('on', i === n); b.setAttribute('aria-checked', i === n); });
        const c = zc.chg(n), up = c >= 0;
        when.textContent = (Z[n].when || '') + (Z[n].log ? ' (log scale)' : '');
        sW.textContent = Z[n].name; sC.className = up ? 'g' : 'r';
        sC.textContent = (up ? '+' : '−') + Math.abs(c).toLocaleString('en-US', { maximumFractionDigits: 2 }) + '%';
      };
      btns.forEach((b, i) => b.addEventListener('click', () => pick(i)));
      pick(0, true);
      return {};
    },
    // ---- $10,000 in each TSP fund, Nov 2016 to Nov 2026, in today's dollars: tap a fund to draw its line
    // (Captain Russell, 27 Nov 2026: let the class flip through the funds themselves). FR.DATA.fr3.tspSeries, as the big screen.
    funds(el) {
      const D = root.FR.DATA.fr3, HI = 30000;
      const F = [['G', 'Government securities', '#b9c6de'], ['F', 'Bonds', '#a78bfa'], ['C', 'S&amp;P 500', COL.green], ['S', 'Smaller U.S. companies', COL.cyan], ['I', 'Outside the U.S.', COL.amber]];
      const f = frame(el, 'What is in your TSP', '$10,000 in each fund in Nov 2016, never touched, in today\'s dollars. Tap a fund to draw its line.');
      grid(f.svg, 0, HI, 10000, (v) => (v ? '$' + v / 1000 + 'K' : '$0'));
      const px = (t) => X0 + (X1 - X0) * t / 10, py = (v) => Y0 - (Y0 - Y1) * v / HI;
      sv('line', { x1: X0, x2: X1, y1: py(10000), y2: py(10000), stroke: '#e8eefc', 'stroke-width': 1.5, 'stroke-dasharray': '4 5', opacity: 0.5 }, f.svg);
      [[0, '2016'], [5.08, '2021'], [10, '2026']].forEach(([t, s]) => { sv('text', { x: px(t), y: H - 2, 'text-anchor': t ? (t === 10 ? 'end' : 'middle') : 'start', fill: COL.faint, 'font-size': 11, 'font-weight': 700 }, f.svg).textContent = s; });
      const L = F.map(([k, , col]) => {
        const s = D.tspSeries(k), p = sv('path', { d: pathOf(s.pts.map(([t, v]) => [px(t), py(v)])), fill: 'none', stroke: col, 'stroke-width': k === 'C' ? 3.5 : 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, f.svg);
        const len = p.getTotalLength ? p.getTotalLength() : 600; p.style.strokeDasharray = len; p.style.strokeDashoffset = len; p.style.transition = 'stroke-dashoffset .5s ease-out, opacity .2s'; p.style.opacity = 0;
        return { k, p, len, end: s.end, on: false };
      });
      const sF = stat(f.r, 'Fund', ''), sW = stat(f.r, 'Worth now', ''), sC = stat(f.r, 'After inflation', '');
      const seg = document.createElement('div'); seg.className = 'exseg'; seg.setAttribute('aria-label', 'TSP funds');
      seg.innerHTML = F.map(([k, name]) => `<button type="button" aria-pressed="false" title="${name}">${k} Fund</button>`).join('');
      f.s.appendChild(seg);
      const btns = [...seg.children];
      const tell = (i) => {
        if (i == null) { sF.textContent = '-'; sW.textContent = '-'; sC.textContent = '-'; sC.className = ''; return; }
        const e = L[i].end, c = (e / 10000 - 1) * 100, up = c >= 0;
        sF.textContent = F[i][0] + ' Fund'; sF.style.color = F[i][2]; sW.textContent = money(e);
        sC.className = up ? 'g' : 'r'; sC.textContent = (up ? '+' : '−') + Math.abs(c).toFixed(0) + '%';
      };
      btns.forEach((b, i) => b.addEventListener('click', () => {
        const l = L[i]; l.on = !l.on; l.p.style.strokeDashoffset = l.on ? 0 : l.len; if (l.on) l.p.style.opacity = 1; else setTimeout(() => { if (!l.on) l.p.style.opacity = 0; }, 500);
        b.classList.toggle('on', l.on); b.style.background = l.on ? F[i][2] : ''; b.style.borderColor = l.on ? F[i][2] : ''; b.setAttribute('aria-pressed', l.on);
        tell(l.on ? i : (L.map((x, j) => (x.on ? j : -1)).filter((j) => j >= 0).pop() ?? null));
      }));
      tell(null);
      return {};
    },
  };

  // ---- The easiest way to win (Captain Russell, 29 Nov 2026): pick your step of the order of operations and what the
  // extra money attacks, and see your month split. FR.EXTRA (lessons/shared/fr.js), the same plans as the big screen.
  CHARTS.extra = function (el) {
    const L = root.FR.LIFE, E = root.FR.EXTRA, fmt = root.FR.fmt, pc = (v) => (v / L.PAY * 100).toFixed(2) + '%';
    const amt = (v) => fmt(v, { cents: v % 1 !== 0 });
    el.innerHTML = `<div class="ex xw"><h2>The easiest way to win</h2><p class="hint">Your first month's gross pay as a 2d Lt is <b>${amt(L.PAY)}</b>. Keep the $3,000 college budget. Where does the other <b>${amt(E.X)}</b> go?</p>
      <div class="xwbar"><i style="width:${pc(L.TAX)};background:#d9606e"></i><i style="width:${pc(L.BUDGET)};background:#d4a94e"></i><span class="xwp" style="width:${pc(E.X)}"></span></div>
      <div class="xwk"><span><i style="background:#d9606e"></i>Taxes ${fmt(L.TAX)}</span><span><i style="background:#d4a94e"></i>Budget $3,000</span></div>
      <p class="xwq">What step are you on?</p><div class="xws">${E.STEPS.map((t, i) => `<button type="button" data-s="${i}" aria-pressed="false">${t.name}</button>`).join('')}</div>
      <div class="xwsub"></div><div class="xwr"></div><div class="xwlab"></div><p class="xwn"></p></div>`;
    const P0 = el.querySelector('.xwp'), rate = el.querySelector('.xwr'), sub = el.querySelector('.xwsub'), lab = el.querySelector('.xwlab'), note = el.querySelector('.xwn');
    const ic = (src) => (src ? `<img src="../assets/${src}" alt="">` : '<svg viewBox="0 0 24 24" fill="none" stroke="#0a1428" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M6 15h4"/><path d="M15 13l4 4M19 13l-4 4"/></svg>');
    const clear = () => { P0.innerHTML = ''; P0.classList.remove('on'); rate.innerHTML = ''; lab.innerHTML = ''; note.innerHTML = ''; };
    const draw = (P) => {
      P0.innerHTML = P.parts.map(([, v, c]) => `<i style="width:${(v / E.X * 100).toFixed(2)}%;background:${E.COL[c]}"></i>`).join(''); P0.classList.add('on');
      lab.innerHTML = P.parts.map(([t, v, c, src]) => `<div><span class="xi">${ic(src)}</span><span style="color:${E.COL[c]}">${t}</span><b>${amt(v)}</b></div>`).join('');
      note.innerHTML = P.note;
    };
    // a debt gets an interest rate slider (Captain Russell, 29 Nov 2026)
    const opt = (s, o) => {
      const O = E.STEPS[s].opts[o], d = O.debt;
      sub.querySelectorAll('button').forEach((b) => { const on = +b.dataset.o === o; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      rate.innerHTML = '';
      if (d) {
        // the balance and the interest rate (Captain Russell, 29 Nov 2026)
        let bal = d.bal, pct = d.def; const go = () => draw(E.plan(O, pct, bal)), k$ = (v) => '$' + (v / 1000).toLocaleString('en-US') + 'K';
        const b = range(rate, { label: 'Balance ', min: d.blo, max: d.bhi, step: d.bstep, value: d.bal, ends: [k$(d.blo), k$(d.bhi)], show: (v) => money(v), on: (v) => { bal = v; go(); } });
        const p = range(rate, { label: 'Interest rate ', min: d.lo, max: d.hi, step: 0.5, value: d.def, ends: [d.lo + '%', d.hi + '%'], show: (v) => v + '%', on: (v) => { pct = v; go(); } });
        b.paint(); p.paint();
      }
      else draw(E.plan(O));
    };
    const step = (s) => {
      el.querySelectorAll('.xws button').forEach((b) => { const on = +b.dataset.s === s; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      const t = E.STEPS[s];
      rate.innerHTML = ''; sub.innerHTML = `<p class="xwq">${t.ask}</p>` + (t.opts.length > 1 ? `<div class="xws xwo">${t.opts.map((o, j) => `<button type="button" data-o="${j}" aria-pressed="false">${o.name}</button>`).join('')}</div>` : '');
      sub.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => opt(s, +b.dataset.o)));
      if (t.opts.length === 1) opt(s, 0); else clear();
    };
    el.querySelectorAll('.xws button').forEach((b) => b.addEventListener('click', () => step(+b.dataset.s)));
    return {};
  };

  // ---- your Day 1 plan (Captain Russell, 25 Nov 2026: something to take home). Uses the numbers this phone picked on
  // the sliders and the TSP poll, then the order of operations as a checklist. Kept on this phone only.
  CHARTS.plan = function (el) {
    const P = FRPlan.get(), L = root.FR.LIFE;
    const inv = P.invest != null ? P.invest : null, tsp = P.tsp != null ? P.tsp : null;
    const spend = inv != null ? Math.max(1000, Math.round((L.TAKE - inv) / 100) * 100) : 3000;
    const ITEMS = [
      ['tsp', `Set up your TSP in myPay before your first paycheck: <b>Roth, ${tsp != null && tsp >= 5 ? tsp : 5}%</b> or more.` + (tsp != null && tsp < 5 ? ' (You said ' + tsp + '%. 5% gets you the whole match once it starts.)' : '')],
      ['ded', 'Keep <b>$1,000</b> in savings for a deductible or a surprise bill.'],
      ['card', 'Pay any credit card off <b>in full, every month</b>. Carrying a balance? That comes before more investing.'],
      ['ef', `Build an emergency fund of <b>${money(spend * 3)} to ${money(spend * 6)}</b>, 3 to 6 months of what you spend.`],
      ['auto', inv != null ? `Set an allotment so <b>${money(inv)} a month</b> gets invested before you can spend it.` : 'Set an allotment so your investing happens before you can spend it.'],
      ['ira', 'Open a <b>Roth IRA</b> (Fidelity, Vanguard or Schwab) and work up to <b>$625 a month</b>.'],
      ['raise', 'Every raise and promotion: <b>invest at least half of it.</b>'],
    ];
    const done = new Set(P.done || []);
    el.innerHTML = `<div class="ex plan"><h2>Your Day 1 plan</h2><p class="hint">Screenshot this. Tap each one as you do it.</p>
      <ol>${ITEMS.map(([k, t]) => `<li><button type="button" data-k="${k}" class="${done.has(k) ? 'on' : ''}" aria-pressed="${done.has(k)}"><i></i><span>${t}</span></button></li>`).join('')}</ol>
      <p class="hint">In that order. From the Financial Order of Operations, The Money Guy Show.</p></div>`;
    el.querySelectorAll('button[data-k]').forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.k; if (done.has(k)) done.delete(k); else done.add(k);
      b.classList.toggle('on', done.has(k)); b.setAttribute('aria-pressed', done.has(k)); FRPlan.set({ done: [...done] });
    }));
    return {};
  };

  root.FRExplore = {
    has: (id) => !!CHARTS[id],
    mount(el, id) { const c = CHARTS[id]; if (!c) return { destroy() {} }; c(el); return { destroy() { el.innerHTML = ''; } }; },
  };
})(this);
