/* dodeca.js — a dodecahedron for canvas: 20 vertices, 12 pentagon faces (found from the vertices, so there is no face table to get wrong).
 * Dodeca.paint(ctx, {x, y, r, spin, tilt, lit, hue, sat, lum, alpha, glow, ghost,  style, hl,  round, blunt, axis, dwell, gloss, mode, light})
 *   x,y   centre in pixels            r     radius in pixels
 *   spin  turn about the vertical axis (radians)         tilt  lean towards the viewer (default 0.4)
 *   lit   how many of the 12 faces glow (0..12, fractions fade the last one in)      ghost 0..1: see-through, nothing lit
 *   hue/sat/lum  colour of a lit face (degrees, %, %)   alpha  overall opacity     glow 0..1  soft halo behind the die
 *   light        true when the page behind is pale (the road in the light theme): frosted glass and dark lines instead of smoked glass
 *  The rest is what makes the die look right while it turns (all optional; leave them out and you get the plain crystal):
 *   style 'A'..'F'  one of the six looks below, with `hl` (0..1) sharpening the soft ones into crystals when the die is pointed at
 *   round 0..1   0 = a sharp crystal, 1 = a smooth ball with the twelve faces as curved patches; in between the edges swell like a gummy sweet
 *   blunt 0..0.5 faces stay flat and edges stay straight, but each corner is ground off like a tumbled stone: the share of every edge that is lost at each end
 *   axis         what it turns about: 'edge' (the old way, a 2-fold axis), 'face' (through two opposite faces: a 5-fold crown that always looks tidy), 'vertex' (3-fold)
 *   dwell 0..1   the turn lingers on the symmetric poses and sweeps through the awkward ones in between (0 = even speed)
 *   gloss 0..1   soft shading on every patch, a rim and a glint (default 1 when round > 0, else 0)
 *   mode         'stars' draws the twelve faces as twelve stars joined into a constellation instead
 *   smallMark    heavier lines and round dots for the small, unlit Twelve Stars logo
 *   labels       up to 12 short texts printed on the faces (see "words on the faces" below); font = font family; labelOut = {} receives .front and .hits (Dodeca.hit(labelOut, x, y) says which text is under a point)
 * Dodeca.styleOf(id, long) deals a look to each die, evenly (a new die gets the look used least so far) and keeps it in this browser (tf-looks), so a die looks the same
 * on the road, in the universe and in the corner orb. Add ?dice=C to the address to force one look, ?dice=new to deal everything again. */
(function (global) {
  'use strict';
  var PHI = (1 + Math.sqrt(5)) / 2, SQ3 = Math.sqrt(3), TAU = Math.PI * 2, DV = [], DF = [];
  function vnorm(v) { var l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }
  function vdot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function vcross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  (function () {
    var sg = [-1, 1], A = [], B = [];
    sg.forEach(function (x) { sg.forEach(function (y) { sg.forEach(function (z) { DV.push([x, y, z]); }); }); });
    sg.forEach(function (y) { sg.forEach(function (z) { DV.push([0, y / PHI, z * PHI]); DV.push([y / PHI, z * PHI, 0]); DV.push([y * PHI, 0, z / PHI]); }); });
    sg.forEach(function (a) { sg.forEach(function (b) {
      A.push([0, a, b * PHI], [a, b * PHI, 0], [a * PHI, 0, b]);
      B.push([0, a * PHI, b], [a * PHI, b, 0], [a, 0, b * PHI]);
    }); });
    [A, B].forEach(function (set) {                       // one of the two candidate sets is the real face normals: each has 5 vertices level at the top
      if (DF.length === 12) return;
      var out = [];
      set.forEach(function (n) {
        var d = DV.map(function (v, i) { return [vdot(v, n), i]; }).sort(function (p, q) { return q[0] - p[0]; });
        if (Math.abs(d[0][0] - d[4][0]) < 1e-6 && d[4][0] - d[5][0] > 1e-3) out.push({ n: vnorm(n), idx: d.slice(0, 5).map(function (p) { return p[1]; }) });
      });
      if (out.length === 12) DF = out;
    });
    DF.forEach(function (f) {                             // walk each face's corners in order
      var u = vcross(f.n, [0, 0, 1]); if (Math.abs(u[0]) + Math.abs(u[1]) + Math.abs(u[2]) < 1e-3) u = vcross(f.n, [0, 1, 0]);
      u = vnorm(u); var w = vcross(f.n, u);
      f.idx.sort(function (a, b) { return Math.atan2(vdot(DV[a], w), vdot(DV[a], u)) - Math.atan2(vdot(DV[b], w), vdot(DV[b], u)); });
    });
    var ord = DF.slice().sort(function (a, b) { return a.n[1] - b.n[1]; });   // faces light from the bottom of the die upward
    DF.forEach(function (f) { f.rank = ord.indexOf(f); });
  })();
  var INR = vdot(DF[0].n, DV[DF[0].idx[0]]);               // how far a face is from the centre (the corners are SQ3 away)
  var LIGHT = vnorm([-0.4, 0.7, 0.6]);

  /* ---------- which way it stands: the die is turned so that the axis it spins about is the vertical one ---------- */
  function mmul(a, b) { var o = [], i, j, k; for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) { var s = 0; for (k = 0; k < 3; k++) s += a[i * 3 + k] * b[k * 3 + j]; o.push(s); } return o; }
  function mapply(m, v) { return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]]; }
  function matY(a) { var c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; }
  function matTo(a, b) {                                   // the turn that carries unit vector a onto unit vector b
    var v = vcross(a, b), c = vdot(a, b), s2 = vdot(v, v);
    if (s2 < 1e-12) return c > 0 ? [1, 0, 0, 0, 1, 0, 0, 0, 1] : [1, 0, 0, 0, -1, 0, 0, 0, -1];
    var k = (1 - c) / s2;
    return [1 - k * (v[1] * v[1] + v[2] * v[2]), -v[2] + k * v[0] * v[1], v[1] + k * v[0] * v[2],
            v[2] + k * v[0] * v[1], 1 - k * (v[0] * v[0] + v[2] * v[2]), -v[0] + k * v[1] * v[2],
            -v[1] + k * v[0] * v[2], v[0] + k * v[1] * v[2], 1 - k * (v[0] * v[0] + v[1] * v[1])];
  }
  function upright(m, v) {                                 // roll about the vertical so that v lies in the plane of the screen's depth: a mirror plane then faces us at spin 0
    var p = mapply(m, v); return mmul(matY(-Math.atan2(p[0], p[2])), m);
  }
  var FOLD = { edge: 2, face: 5, vertex: 3 }, ORI = {}, RANK = {};
  (function () {
    ORI.edge = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    var top = DF.slice().sort(function (a, b) { return b.n[1] - a.n[1] || b.n[0] - a.n[0] || b.n[2] - a.n[2]; })[0];
    ORI.face = upright(matTo(top.n, [0, 1, 0]), DV[top.idx[0]]);
    var v0 = DV[0], near = DV.map(function (v, i) { return [Math.pow(v[0] - v0[0], 2) + Math.pow(v[1] - v0[1], 2) + Math.pow(v[2] - v0[2], 2), i]; }).sort(function (a, b) { return a[0] - b[0]; })[1][1];
    ORI.vertex = upright(matTo(vnorm(v0), [0, 1, 0]), DV[near]);
    RANK.edge = DF.map(function (f) { return f.rank; });
    ['face', 'vertex'].forEach(function (ax) {
      var M = ORI[ax], key = DF.map(function (f, i) {
        var n = mapply(M, f.n), az = (Math.atan2(n[0], n[2]) + Math.PI) / TAU;
        var y = n[1]; if (ax === 'face') y = y < -0.99 ? 0.5 : y;   // the face underneath is hidden by the lean: let it light near the end, and the top one last
        return [y + 0.05 * az, i];
      }).sort(function (a, b) { return a[0] - b[0]; });
      RANK[ax] = []; key.forEach(function (k, rank) { RANK[ax][k[1]] = rank; });
    });
  })();

  /* ---------- the shape: for each face, its outline as points along the edges; the edges swell outwards towards the sphere by `round` ---------- */
  var SHAPES = {};
  function shapeFor(axis, m, N) {
    var key = axis + ':' + Math.round(m * 24) + ':' + N, sh = SHAPES[key]; if (sh) return sh;
    var M = ORI[axis], pts = new Float32Array(12 * 5 * N * 3), nrm = new Float32Array(36), rad = INR + m * (SQ3 - INR), q = 0, fi, j, s;
    for (fi = 0; fi < 12; fi++) {
      var f = DF[fi], n = mapply(M, f.n); nrm[fi * 3] = n[0]; nrm[fi * 3 + 1] = n[1]; nrm[fi * 3 + 2] = n[2];
      for (j = 0; j < 5; j++) {
        var va = DV[f.idx[j]], vb = DV[f.idx[(j + 1) % 5]];
        for (s = 0; s < N; s++) {
          var t = s / N, c = [va[0] + (vb[0] - va[0]) * t, va[1] + (vb[1] - va[1]) * t, va[2] + (vb[2] - va[2]) * t];
          var L = Math.sqrt(vdot(c, c)), g = 1 + m * (SQ3 / L - 1), p = mapply(M, [c[0] * g, c[1] * g, c[2] * g]);
          pts[q++] = p[0]; pts[q++] = p[1]; pts[q++] = p[2];
        }
      }
    }
    return (SHAPES[key] = { pts: pts, nrm: nrm, rad: rad, N: N });
  }

  function spinMap(a, axis, d) {                            // linger on the tidy poses (a mirror plane facing us, every pi/fold), hurry through the rest
    if (!(d > 0)) return a;
    var s = Math.PI / FOLD[axis]; return a - d * (s / TAU) * Math.sin(TAU * a / s);
  }

  /* ---------- drawing ---------- */
  var X = new Float32Array(600), Y = new Float32Array(600), Z = new Float32Array(600);
  var PROF = new Float32Array(48), HX = [], HY = [];
  function hull(n) {                                        // the outline of the projected points (monotone chain)
    var idx = [], i; for (i = 0; i < n; i++) idx.push(i);
    idx.sort(function (a, b) { return HX[a] - HX[b] || HY[a] - HY[b]; });
    function cross(o, a, b) { return (HX[a] - HX[o]) * (HY[b] - HY[o]) - (HY[a] - HY[o]) * (HX[b] - HX[o]); }
    var lo = [], up = [];
    for (i = 0; i < idx.length; i++) { while (lo.length > 1 && cross(lo[lo.length - 2], lo[lo.length - 1], idx[i]) <= 0) lo.pop(); lo.push(idx[i]); }
    for (i = idx.length - 1; i >= 0; i--) { while (up.length > 1 && cross(up[up.length - 2], up[up.length - 1], idx[i]) <= 0) up.pop(); up.push(idx[i]); }
    lo.pop(); up.pop(); return lo.concat(up);
  }
  function profile(poly, m, R0) {                           // how far the outline reaches in each of 48 directions: the outline of the swollen crystal, and nearly a perfect circle when it is nearly a ball
    for (var b = 0; b < 48; b++) {
      var ang = b / 48 * TAU, dx = Math.cos(ang), dy = Math.sin(ang), best = 0;
      for (var i = 0; i < poly.length; i++) {                // where the ray from the centre leaves this edge of the outline
        var a = poly[i], c = poly[(i + 1) % poly.length], ex = HX[c] - HX[a], ey = HY[c] - HY[a], den = dx * ey - dy * ex;
        if (Math.abs(den) < 1e-9) continue;
        var t = (HX[a] * ey - HY[a] * ex) / den, u = (HX[a] * dy - HY[a] * dx) / den;
        if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6 && t > best) best = t;
      }
      var w = m * m * m * m; PROF[b] = best + w * (R0 - best);
    }
  }
  function radiusAt(ang) { var f = (ang < 0 ? ang + TAU : ang) / TAU * 48, b0 = Math.floor(f) % 48, b1 = (b0 + 1) % 48, w = f - Math.floor(f); return PROF[b0] + (PROF[b1] - PROF[b0]) * w; }
  function smoothPath(cx, cy, pts) {                        // a closed curve through the 48 outline points
    var n = 48, p = new Path2D(), mx = (pts[2 * (n - 1)] + pts[0]) / 2, my = (pts[2 * (n - 1) + 1] + pts[1]) / 2;
    p.moveTo(cx + mx, cy + my);
    for (var i = 0; i < n; i++) { var j = (i + 1) % n; p.quadraticCurveTo(cx + pts[2 * i], cy + pts[2 * i + 1], cx + (pts[2 * i] + pts[2 * j]) / 2, cy + (pts[2 * i + 1] + pts[2 * j + 1]) / 2); }
    p.closePath(); return p;
  }
  var OUT = new Float32Array(96);

  function halo(ctx, o, hue, sat, lum) {
    var g = ctx.createRadialGradient(o.x, o.y, o.r * 0.4, o.x, o.y, o.r * 2.1);
    g.addColorStop(0, 'hsla(' + hue + ',' + Math.min(100, sat + 14) + '%,' + Math.min(88, lum + 12) + '%,' + (0.5 * o.glow).toFixed(3) + ')');
    g.addColorStop(1, 'hsla(' + hue + ',' + sat + '%,' + lum + '%,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o.x, o.y, o.r * 2.1, 0, TAU); ctx.fill();
  }

  /* ---------- colours: smoked glass on a dark page, frosted glass with dark lines on a pale one ---------- */
  function pal(o, gloss) { return { hue: o.hue == null ? 215 : o.hue, sat: o.sat == null ? 78 : o.sat, lum: o.lum == null ? 62 : o.lum, ghost: o.ghost || 0, gloss: gloss, light: !!o.light }; }
  function bodyCol(c) {                                     // what sits behind the faces
    if (c.light) return c.ghost > 0.5 ? 'hsla(' + c.hue + ',40%,45%,0.06)' : 'hsla(' + c.hue + ',' + Math.round(c.sat * 0.35) + '%,96%,' + (0.5 + 0.1 * c.gloss).toFixed(2) + ')';
    return c.ghost > 0.5 ? 'hsla(' + c.hue + ',50%,88%,0.07)' : 'hsla(' + c.hue + ',' + Math.round(c.sat * 0.5) + '%,13%,' + (0.3 + 0.1 * c.gloss).toFixed(2) + ')';
  }
  function dimFill(ctx, c, sd, fx, fy, rf, r) {             // a face that is not lit
    var h = c.hue, s = c.sat;
    if (c.ghost > 0.5) return c.light ? 'hsla(' + h + ',40%,45%,' + (0.05 + 0.05 * sd).toFixed(3) + ')' : 'hsla(' + h + ',50%,88%,' + (0.1 + 0.1 * sd).toFixed(3) + ')';
    if (c.gloss > 0 && r > 7) {
      var gd = ctx.createRadialGradient(fx - rf * 0.2, fy - rf * 0.25, 0, fx, fy, rf * 1.05);
      if (c.light) { gd.addColorStop(0, 'hsla(' + h + ',35%,98%,' + (0.78 + 0.17 * sd).toFixed(3) + ')'); gd.addColorStop(1, 'hsla(' + h + ',35%,' + Math.round(88 + 6 * sd) + '%,' + (0.62 + 0.2 * sd).toFixed(3) + ')'); }
      else { gd.addColorStop(0, 'hsla(' + h + ',' + Math.round(s * 0.55) + '%,' + Math.round(20 + 14 * sd) + '%,' + (0.30 + 0.18 * sd).toFixed(3) + ')'); gd.addColorStop(1, 'hsla(' + h + ',' + Math.round(s * 0.55) + '%,' + Math.round(8 + 6 * sd) + '%,' + (0.42 + 0.14 * sd).toFixed(3) + ')'); }
      return gd;
    }
    return c.light ? 'hsla(' + h + ',35%,' + Math.round(86 + 11 * sd) + '%,' + (0.62 + 0.38 * sd).toFixed(3) + ')' : 'hsla(' + h + ',' + Math.round(s * 0.55) + '%,' + Math.round(11 + 9 * sd) + '%,' + (0.34 + 0.14 * sd).toFixed(3) + ')';
  }
  function litFill(ctx, c, on, sd, fx, fy, rf, r) {         // what a lit face adds on top
    var h = c.hue, s = c.sat, l = c.lum;
    if (c.gloss > 0 && r > 7) {
      var gl = ctx.createRadialGradient(fx - rf * 0.2, fy - rf * 0.3, 0, fx, fy, rf * 1.05);
      if (c.light) { gl.addColorStop(0, 'hsla(' + h + ',' + Math.min(100, s + 6) + '%,' + Math.min(82, Math.round(l + 14 + 6 * sd)) + '%,' + (on * 0.96).toFixed(3) + ')'); gl.addColorStop(1, 'hsla(' + h + ',' + Math.min(100, s + 10) + '%,' + Math.min(74, Math.round(l - 2 + 8 * sd)) + '%,' + (on * 0.85).toFixed(3) + ')'); }
      else { gl.addColorStop(0, 'hsla(' + h + ',' + Math.min(100, s + 8) + '%,' + Math.min(95, Math.round(l + 22 + 12 * sd)) + '%,' + (on * 0.96).toFixed(3) + ')'); gl.addColorStop(1, 'hsla(' + h + ',' + Math.min(100, s + 14) + '%,' + Math.min(90, Math.round(l + 4 + 8 * sd)) + '%,' + (on * 0.8).toFixed(3) + ')'); }
      return gl;
    }
    return c.light ? 'hsla(' + h + ',' + Math.min(100, s + 8) + '%,' + Math.min(80, Math.round(l + 2 + 10 * sd)) + '%,' + (on * (0.88 + 0.12 * sd)).toFixed(3) + ')'
                   : 'hsla(' + h + ',' + Math.min(100, s + 12) + '%,' + Math.min(93, Math.round(l + 12 + 14 * sd)) + '%,' + (on * (0.88 + 0.12 * sd)).toFixed(3) + ')';
  }
  function edgeCol(c, sd) {
    return c.light ? 'hsla(' + c.hue + ',50%,36%,' + (0.45 + 0.4 * sd - 0.2 * c.ghost).toFixed(3) + ')' : 'hsla(' + c.hue + ',' + Math.round(c.sat * 0.5) + '%,94%,' + (0.45 + 0.4 * sd - 0.2 * c.ghost).toFixed(3) + ')';
  }
  function volume(ctx, c, sil, o, k, r) {                   // volume: light from the upper left, a darker rim, a bright thin edge and a glint
    var R0 = SQ3 * k, gloss = c.gloss, ghost = c.ghost;
    ctx.save(); ctx.clip(sil);
    var vg = ctx.createRadialGradient(o.x - R0 * 0.34, o.y - R0 * 0.4, 0, o.x - R0 * 0.1, o.y - R0 * 0.12, R0 * 1.02);
    if (c.light) {
      vg.addColorStop(0, 'rgba(255,255,255,' + (0.55 * gloss * (1 - ghost)).toFixed(3) + ')'); vg.addColorStop(0.45, 'rgba(255,255,255,0)');
      vg.addColorStop(0.78, 'rgba(40,50,110,0)'); vg.addColorStop(1, 'rgba(40,50,110,' + (0.2 * gloss).toFixed(3) + ')');
    } else {
      vg.addColorStop(0, 'rgba(255,255,255,' + (0.30 * gloss * (1 - ghost)).toFixed(3) + ')'); vg.addColorStop(0.45, 'rgba(255,255,255,0)');
      vg.addColorStop(0.78, 'rgba(8,10,40,0)'); vg.addColorStop(1, 'rgba(8,10,40,' + (0.34 * gloss).toFixed(3) + ')');
    }
    ctx.fillStyle = vg; ctx.fillRect(o.x - R0 * 1.2, o.y - R0 * 1.2, R0 * 2.4, R0 * 2.4);
    ctx.restore();
    ctx.lineWidth = Math.max(0.8, r * 0.03);
    ctx.strokeStyle = c.light ? 'hsla(' + c.hue + ',50%,40%,' + (0.45 * gloss * (1 - 0.5 * ghost)).toFixed(3) + ')' : 'hsla(' + c.hue + ',' + Math.round(c.sat * 0.6) + '%,92%,' + (0.5 * gloss * (1 - 0.5 * ghost)).toFixed(3) + ')';
    ctx.stroke(sil);
    if (r > 9 && ghost < 0.8) {
      ctx.fillStyle = 'rgba(255,255,255,' + ((c.light ? 0.7 : 0.38) * gloss).toFixed(3) + ')'; ctx.beginPath();
      ctx.ellipse(o.x - R0 * 0.42, o.y - R0 * 0.5, R0 * 0.15, R0 * 0.065, -0.7, 0, TAU); ctx.fill();
    }
  }

  /* ---------- the six looks, and which die gets which ---------- */
  var STYLES = {
    A: { zh: '现在', en: 'Current', p: { axis: 'edge', tilt: 0.4, round: 0, dwell: 0, gloss: 0 } },
    B: { zh: '水晶转台', en: 'Crystal turntable', p: { axis: 'face', tilt: 0.5, round: 0, dwell: 0.55, gloss: 0 } },
    C: { zh: '软糖水晶', en: 'Gummy crystal', p: { axis: 'face', tilt: 0.5, round: 0.6, dwell: 0.5, gloss: 1 }, crys: true },
    D: { zh: '球核', en: 'Core ball', p: { axis: 'face', tilt: 0.5, round: 1, dwell: 0.4, gloss: 1 }, crys: true },
    E: { zh: '十二星', en: 'Twelve stars', p: { mode: 'stars', axis: 'face', tilt: 0.5, dwell: 0.4 } },
    F: { zh: '圆角顶点', en: 'Rounded corners', p: { axis: 'face', tilt: 0.5, blunt: 0.26, dwell: 0.5, gloss: 0.8 }, crys: true }
  };
  var KEYS = ['A', 'B', 'C', 'D', 'E', 'F'], LKEY = 'tf-looks', got = null, forced = null;
  var LONG = 'E', LONG_DAYS = 1095;                           // three years or more is the twelve stars: a long road ahead looks like a sky of stars, and no other die gets that look
  try {
    var mm = /[?&]dice=([A-Za-z])(?![A-Za-z])/.exec(global.location.search); if (mm && STYLES[mm[1].toUpperCase()]) forced = mm[1].toUpperCase();
    if (/[?&]dice=new\b/i.test(global.location.search)) global.localStorage.removeItem(LKEY);          // ?dice=new deals every die again
  } catch (e) {}
  function saved() {                                         // die id -> look, kept in this browser: a die looks the same on every page and every visit
    if (got) return got;
    got = {};
    try { var v = JSON.parse(global.localStorage.getItem(LKEY) || '{}'); for (var k in v) if (STYLES[v[k]]) got[k] = v[k]; } catch (e) {}
    return got;
  }
  function isLong(days) { return days >= LONG_DAYS; }        // a goal or plan this many days long (three years)
  function styleOf(id, long) {                               // `long`: the die stands for something three years or more long. It always has the twelve stars; the others share the other five looks, evenly
    if (forced) return forced;
    if (long) return LONG;
    var s = saved(); if (s[id] && s[id] !== LONG) return s[id];
    var n = {}, k, best = [], low = 1e9, pool = KEYS.filter(function (q) { return q !== LONG; });
    pool.forEach(function (q) { n[q] = 0; }); for (k in s) if (k !== id && n[s[k]] != null) n[s[k]]++;      // a new die gets the look used least so far (ties at random)
    pool.forEach(function (q) { if (n[q] < low) { low = n[q]; best = [q]; } else if (n[q] === low) best.push(q); });
    s[id] = best[Math.floor(Math.random() * best.length)];
    try { global.localStorage.setItem(LKEY, JSON.stringify(s)); } catch (e) {}
    return s[id];
  }
  function look(key, hl) {                                   // the options of a look; pointing at the die (hl 0..1) sharpens the soft ones into crystals
    var s = STYLES[key] || STYLES.A, p = {}, k; for (k in s.p) p[k] = s.p[k];
    if (s.crys && hl > 0) {
      if (p.round > 0) p.round += (Math.min(p.round, 0.06) - p.round) * hl;
      if (p.blunt > 0) p.blunt += (0.03 - p.blunt) * hl;
    }
    return p;
  }
  function withStyle(o) {
    if (!STYLES[o.style]) return o;
    var n = look(o.style, o.hl || 0), k; for (k in o) if (k !== 'style' && k !== 'hl' && o[k] !== undefined) n[k] = o[k];
    return n;
  }

  /* ---------- the die ---------- */
  function paint(ctx, o) {
    if (o.style) o = withStyle(o);
    if (!(o.r > 1)) return;
    if (o.mode === 'stars') paintStars(ctx, o);
    else if (o.blunt > 0.005 && !(o.round > 0)) paintBlunt(ctx, o);
    else paintMain(ctx, o);
    if (o.labels && o.labels.length) paintLabels(ctx, o);
  }
  function paintMain(ctx, o) {
    var r = o.r;
    var m = o.round > 0 ? Math.min(1, o.round) : 0, axis = FOLD[o.axis] ? o.axis : 'edge', gloss = o.gloss == null ? (m > 0 ? 1 : 0) : o.gloss;
    var N = m > 0.01 ? (r < 9 ? 2 : r < 24 ? 3 : 4) : 1, sh = shapeFor(axis, m < 0.01 ? 0 : m, N), rank = RANK[axis];
    var a = spinMap(o.spin || 0, axis, o.dwell || 0), ca = Math.cos(a), sa = Math.sin(a), tilt = o.tilt == null ? 0.4 : o.tilt, cx = Math.cos(tilt), sx = Math.sin(tilt), k = r / 1.5;
    var c = pal(o, gloss), hue = c.hue, sat = c.sat, lum = c.lum;
    var lit = o.lit || 0, ghost = c.ghost, al = o.alpha == null ? 1 : o.alpha, soft = m > 0.01 || gloss > 0, i, j, fi;
    ctx.save();
    ctx.globalAlpha = al;
    if (o.glow > 0.02) halo(ctx, o, hue, sat, lum);
    var P = sh.pts, per = 5 * N, np = 12 * per;
    for (i = 0; i < np; i++) {                              // turn and project every outline point
      var x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2], x1 = x * ca + z * sa, z1 = -x * sa + z * ca;
      X[i] = k * x1; Y[i] = -k * (y * cx - z1 * sx); Z[i] = y * sx + z1 * cx;
    }
    // which faces face us, and in what order to paint them
    var vis = [], thr = 0.02 - 0.62 * m, nz = [], shade = [];
    for (fi = 0; fi < 12; fi++) {
      var nx0 = sh.nrm[fi * 3], ny0 = sh.nrm[fi * 3 + 1], nz0 = sh.nrm[fi * 3 + 2], nx = nx0 * ca + nz0 * sa, zz = -nx0 * sa + nz0 * ca, ny = ny0 * cx - zz * sx, nzz = ny0 * sx + zz * cx;
      nz[fi] = nzz; shade[fi] = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nzz * LIGHT[2]);
      if (nzz > thr) vis.push(fi);
    }
    if (m > 0.01) vis.sort(function (p, q) { return nz[p] - nz[q]; });
    var sil = null;
    if (soft) {                                             // the outline of the whole die, so the round parts have something to be round against
      for (j = 0; j < np; j++) { HX[j] = X[j]; HY[j] = Y[j]; }
      profile(hull(np), m, SQ3 * k);
      for (j = 0; j < 48; j++) { var an = j / 48 * TAU; OUT[2 * j] = Math.cos(an) * PROF[j]; OUT[2 * j + 1] = Math.sin(an) * PROF[j]; }
      sil = smoothPath(o.x, o.y, OUT);
      ctx.fillStyle = bodyCol(c);
      ctx.fill(sil);
    }
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(0.8, r * 0.035);
    for (var vi = 0; vi < vis.length; vi++) {
      fi = vis[vi];
      var on = Math.max(0, Math.min(1, lit - rank[fi])) * (1 - ghost), sd = shade[fi], base = fi * per, fx = 0, fy = 0, rf = 0;
      ctx.beginPath();
      for (j = 0; j < per; j++) {
        var px = X[base + j], py = Y[base + j];
        if (m > 0.01) {                                      // a point that is round the back of the swelling part is pressed against the die's outline instead
          var vz2 = (1 - m) * nz[fi] + m * Z[base + j] / SQ3;
          if (vz2 < 0) { var rho = Math.sqrt(px * px + py * py) || 1, edge = radiusAt(Math.atan2(py, px)) * 0.985; px *= edge / rho; py *= edge / rho; }
        }
        px += o.x; py += o.y; X[np + j] = px; Y[np + j] = py;   // (kept in the spare half of the arrays for the shading below)
        if (j) ctx.lineTo(px, py); else ctx.moveTo(px, py);
        fx += px; fy += py;
      }
      ctx.closePath(); fx /= per; fy /= per;
      for (j = 0; j < per; j++) { var dd = Math.hypot(X[np + j] - fx, Y[np + j] - fy); if (dd > rf) rf = dd; }
      // a face is smoked glass when it is dim and a lamp when it is lit
      ctx.fillStyle = dimFill(ctx, c, sd, fx, fy, rf, r);
      ctx.fill();
      if (on > 0.01) { ctx.fillStyle = litFill(ctx, c, on, sd, fx, fy, rf, r); ctx.fill(); }
      ctx.strokeStyle = edgeCol(c, sd);
      ctx.stroke();
    }
    if (soft && gloss > 0 && sil) volume(ctx, c, sil, o, k, r);
    ctx.restore();
  }

  /* F · a flat-faced crystal with polished corners. The projected silhouette of
   * a convex solid offset by a ball is its projected hull offset by a circle.
   * Use one tangent arc per visible corner, including when a face turns away. */
  function roundedHull(radius) {
    var ids = hull(20), outline = new Path2D(), count = ids.length;
    for (var i = 0; i < count; i++) {
      var a = ids[(i + count - 1) % count], b = ids[i], d = ids[(i + 1) % count];
      var start = Math.atan2(HX[a] - HX[b], HY[b] - HY[a]);
      var end = Math.atan2(HX[b] - HX[d], HY[d] - HY[b]);
      outline.arc(HX[b], HY[b], radius, start, end);
    }
    outline.closePath();
    return outline;
  }

  // Quadratic curves remain tangent to both straight sides under projection.
  function roundedFace(idx, q) {
    var path = new Path2D();
    for (var j = 0; j < 5; j++) {
      var a = idx[(j + 4) % 5], b = idx[j], d = idx[(j + 1) % 5];
      var x = X[b], y = Y[b];
      var ex = x + q * (X[a] - x), ey = y + q * (Y[a] - y);
      if (j) path.lineTo(ex, ey); else path.moveTo(ex, ey);
      path.quadraticCurveTo(x, y, x + q * (X[d] - x), y + q * (Y[d] - y));
    }
    path.closePath();
    return path;
  }

  function paintBlunt(ctx, o) {
    var r = o.r, axis = FOLD[o.axis] ? o.axis : 'face', q = Math.max(0.02, Math.min(0.48, o.blunt)), k = r / 1.5;
    var a = spinMap(o.spin || 0, axis, o.dwell || 0), ca = Math.cos(a), sa = Math.sin(a), tilt = o.tilt == null ? 0.4 : o.tilt, cx = Math.cos(tilt), sx = Math.sin(tilt);
    var M = mmul([ca, 0, sa, sx * sa, cx, -sx * ca, -cx * sa, sx, cx * ca], ORI[axis]);
    var c = pal(o, o.gloss || 0), lit = o.lit || 0, al = o.alpha == null ? 1 : o.alpha;
    var light = c.light, ghost = c.ghost, h = c.hue, s = c.sat, i;
    ctx.save(); ctx.globalAlpha = al;
    if (o.glow > 0.02) halo(ctx, o, h, s, c.lum);
    ctx.translate(o.x, o.y);
    // Adjacent faces share the same projected edge up to the rounded corners.
    for (i = 0; i < 20; i++) {
      var v = mapply(M, DV[i]);
      X[i] = v[0] * k; Y[i] = -v[1] * k;
      HX[i] = X[i] * (1 - q); HY[i] = Y[i] * (1 - q);
    }
    var sil = roundedHull(k * INR * q), seams = new Path2D();
    function tint(l, alpha) { return 'hsla(' + h + ',' + s + '%,' + l + '%,' + alpha + ')'; }
    var shine = c.gloss * (1 - ghost);
    var base = ctx.createLinearGradient(-r * 0.45, -r, r * 0.45, r);
    base.addColorStop(0, tint(light ? 67 : 90, 0.9));
    base.addColorStop(0.24, tint(light ? 96 : 98, 0.91));
    base.addColorStop(0.47, tint(light ? 57 : 56, 0.86));
    base.addColorStop(0.7, tint(light ? 74 : 83, 0.9));
    base.addColorStop(1, tint(light ? 38 : 51, 0.78));
    ctx.globalAlpha = al * (0.86 - 0.77 * ghost);
    ctx.fillStyle = base; ctx.fill(sil);
    ctx.save(); ctx.clip(sil);
    for (i = 0; i < 12; i++) {
      var n = mapply(M, DF[i].n);
      if (n[2] <= 0) continue;
      var sd = vdot(n, LIGHT), on = Math.max(0, Math.min(1, lit - RANK[axis][i])) * (1 - ghost);
      var fx = k * INR * n[0], fy = -k * INR * n[1], fade = Math.min(1, n[2] * 8);
      var path = roundedFace(DF[i].idx, q);
      var l = light ? 89 + 7 * sd : 22 + 15 * sd;
      l += on * (c.lum + (light ? 0 : 9) + 14 * sd - l);
      var sat = Math.min(99, Math.round(s * (0.6 + 0.4 * on) + 8 * on));
      var tone = 'hsl(' + Math.round(h + n[0] * 6) + ',' + sat + '%,';
      var spec = Math.pow(Math.max(0, -0.35 * n[0] + 0.47 * n[1] + 0.81 * n[2]), 9) * shine;
      ctx.globalAlpha = al * fade * (0.90 + 0.08 * on - 0.79 * ghost);
      if (r > 10) {
        var dx = (0.26 - 0.32 * n[0]) * r, dy = (0.54 - 0.17 * n[1]) * r;
        var face = ctx.createLinearGradient(fx - dx, fy - dy, fx + dx, fy + dy);
        face.addColorStop(0, tone + (l + (light ? 9 : 15) + 27 * spec) + '%)');
        var band = 0.32 + 0.21 * n[0] + 0.12 * n[1];
        face.addColorStop(band, tone + (l + (8 + 7 * n[1]) * shine + 14 * spec) + '%)');
        face.addColorStop(band + 0.065, tone + (l + 2 + 7 * spec) + '%)');
        face.addColorStop(0.82, tone + (l - (light ? 6 : 8)) + '%)');
        face.addColorStop(1, tone + (l + 9 * shine) + '%)');
        ctx.fillStyle = face;
      } else ctx.fillStyle = tone + l + '%)';
      ctx.fill(path);
      seams.addPath(path);
    }
    // Stroke all seams together so a shared edge receives just one coat.
    ctx.globalAlpha = al * (1 - 0.38 * ghost);
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(0.8, r * 0.027);
    ctx.strokeStyle = light ? tint(32, 0.58) : tint(97, 0.78);
    ctx.stroke(seams);
    if (r > 10 && shine > 0) {
      ctx.globalAlpha = al * shine;
      var wash = ctx.createRadialGradient(-r * 0.38, -r * 0.52, 0, -r * 0.38, -r * 0.52, r * 0.73);
      wash.addColorStop(0, 'rgba(255,255,255,.58)');
      wash.addColorStop(0.5, 'rgba(255,255,255,.16)');
      wash.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = wash; ctx.fill(sil);
      var edge = ctx.createRadialGradient(0, 0, r * 0.68, 0, 0, r * 1.08);
      edge.addColorStop(0, tint(20, 0));
      edge.addColorStop(0.66, tint(15, 0.24));
      edge.addColorStop(1, tint(96, 0.79));
      ctx.fillStyle = edge; ctx.fill(sil);
      var glint = ctx.createRadialGradient(-0.43 * r, -0.63 * r, 0, -0.43 * r, -0.63 * r, 0.195 * r);
      glint.addColorStop(0, '#fff'); glint.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glint; ctx.beginPath();
      ctx.ellipse(-0.43 * r, -0.63 * r, r * 0.19, r * 0.052, -0.57, 0, TAU); ctx.fill();
    }
    ctx.restore();
    var rim = ctx.createLinearGradient(-r * 0.5, -r, r * 0.5, r);
    rim.addColorStop(0, light ? tint(46, 0.85) : '#ffffff');
    rim.addColorStop(0.65, tint(light ? 28 : 74, 0.64));
    rim.addColorStop(1, tint(light ? 38 : 92, 0.95));
    ctx.globalAlpha = al * (1 - 0.5 * ghost);
    ctx.strokeStyle = rim; ctx.lineWidth = Math.max(0.7, r * 0.024);
    ctx.stroke(sil);
    ctx.restore();
  }

  /* twelve stars, one for each face, joined to their five nearest neighbours: a constellation that turns */
  var LINKS = [];
  (function () { for (var i = 0; i < 12; i++) for (var j = i + 1; j < 12; j++) if (vdot(DF[i].n, DF[j].n) > 0.4) LINKS.push([i, j]); })();
  function paintStars(ctx, o) {
    var r = o.r, axis = FOLD[o.axis] ? o.axis : 'face', M = ORI[axis], rank = RANK[axis], L = !!o.light;
    var a = spinMap(o.spin || 0, axis, o.dwell || 0), ca = Math.cos(a), sa = Math.sin(a), tilt = o.tilt == null ? 0.4 : o.tilt, cx = Math.cos(tilt), sx = Math.sin(tilt), k = r / 1.5;
    var hue = o.hue == null ? 215 : o.hue, sat = o.sat == null ? 78 : o.sat, lum = o.lum == null ? 62 : o.lum, lit = o.lit || 0, ghost = o.ghost || 0, al = o.alpha == null ? 1 : o.alpha;
    var R0 = SQ3 * k * 0.98, S = [], i, j;
    ctx.save(); ctx.globalAlpha = al;
    if (o.glow > 0.02) halo(ctx, o, hue, sat, lum);
    var bg = ctx.createRadialGradient(o.x - R0 * 0.3, o.y - R0 * 0.35, 0, o.x, o.y, R0);
    if (L) { bg.addColorStop(0, 'hsla(' + hue + ',60%,60%,' + (0.10 * (1 - ghost * 0.6)).toFixed(3) + ')'); bg.addColorStop(1, 'hsla(' + hue + ',60%,50%,0.02)'); }
    else { bg.addColorStop(0, 'hsla(' + hue + ',60%,70%,' + (0.14 * (1 - ghost * 0.6)).toFixed(3) + ')'); bg.addColorStop(1, 'hsla(' + hue + ',60%,40%,' + (0.03).toFixed(3) + ')'); }
    ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(o.x, o.y, R0, 0, TAU); ctx.fill();
    for (i = 0; i < 12; i++) {
      var n = mapply(M, DF[i].n), x1 = n[0] * ca + n[2] * sa, z1 = -n[0] * sa + n[2] * ca;
      S.push({ i: i, x: o.x + R0 * x1, y: o.y - R0 * (n[1] * cx - z1 * sx), z: n[1] * sx + z1 * cx, on: Math.max(0, Math.min(1, lit - rank[i])) * (1 - ghost) });
    }
    ctx.lineCap = 'round';
    for (j = 0; j < LINKS.length; j++) {                    // the lines, fainter at the back
      var p = S[LINKS[j][0]], q = S[LINKS[j][1]], depth = (Math.min(p.z, q.z) + 1) / 2, both = Math.min(p.on, q.on);
      if (o.smallMark) {
        ctx.lineWidth = r * 0.14;
        ctx.strokeStyle = L ? '#3870bd' : '#93c4fd';
        ctx.globalAlpha = al * (0.18 + 0.8 * depth * depth) * (L ? 1 : 0.85);
      } else {
        ctx.lineWidth = Math.max(0.6, r * (0.02 + 0.02 * both));
        ctx.strokeStyle = 'hsla(' + hue + ',' + Math.round(40 + 40 * both) + '%,' + (L ? Math.round(42 - 10 * both) : Math.round(82 + 8 * both)) + '%,' + ((0.07 + 0.3 * depth * depth + 0.4 * both * depth) * (1 - ghost * 0.5) * (L ? 1.5 : 1)).toFixed(3) + ')';
      }
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
    }
    S.sort(function (p, q) { return p.z - q.z; });
    for (i = 0; i < 12; i++) {                              // the stars: big and bright at the front
      var s = S[i], d = (s.z + 1) / 2, sz = r * (0.07 + 0.1 * d) * (1 + 0.5 * s.on), isOn = s.on > 0.02;
      if (o.smallMark) {
        ctx.fillStyle = L ? '#2354a1' : '#d4ebff';
        ctx.globalAlpha = al * (0.42 + 0.56 * d);
        ctx.beginPath(); ctx.arc(s.x, s.y, r * (0.1 + 0.09 * d), 0, TAU); ctx.fill();
        continue;
      }
      if (isOn || d > 0.3) {
        var g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, sz * (isOn ? 4.2 : 2.6));
        if (L) g.addColorStop(0, 'hsla(' + (isOn ? hue : 215) + ',' + (isOn ? Math.min(100, sat + 6) : 30) + '%,' + (isOn ? Math.max(40, lum - 6) : 40) + '%,' + ((isOn ? 0.55 * s.on : 0.14) * (0.4 + 0.6 * d)).toFixed(3) + ')');
        else g.addColorStop(0, 'hsla(' + (isOn ? hue : 215) + ',' + (isOn ? Math.min(100, sat + 14) : 30) + '%,' + (isOn ? Math.min(92, lum + 24) : 90) + '%,' + ((isOn ? 0.55 * s.on : 0.18) * (0.4 + 0.6 * d)).toFixed(3) + ')');
        g.addColorStop(1, 'hsla(' + hue + ',80%,70%,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, sz * (isOn ? 4.2 : 2.6), 0, TAU); ctx.fill();
      }
      ctx.fillStyle = isOn ? (L ? 'hsla(' + hue + ',' + Math.min(100, sat + 10) + '%,' + Math.max(36, lum - 10) + '%,' + ((0.5 + 0.5 * s.on) * (0.5 + 0.5 * d)).toFixed(3) + ')' : 'hsla(' + hue + ',' + Math.min(100, sat + 10) + '%,' + Math.min(96, lum + 28) + '%,' + ((0.5 + 0.5 * s.on) * (0.5 + 0.5 * d)).toFixed(3) + ')')
                      : (L ? 'hsla(215,35%,38%,' + (0.3 + 0.4 * d).toFixed(3) + ')' : 'hsla(215,40%,88%,' + (0.28 + 0.4 * d).toFixed(3) + ')');
      ctx.beginPath(); ctx.arc(s.x, s.y, Math.max(0.8, sz * (isOn ? 0.62 : 0.5)), 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  /* ---------- words on the faces ----------
   * o.labels is up to 12 short texts. The nearest go on the faces that come round most often (the sides first, the top and bottom last). Each text is printed flat on its face, so it turns
   * and squashes with the face, and stays upright while the die spins. o.font is the font family. o.labelOut (an object, optional) gets .front = the index of the text that faces us most, and .hits, which Dodeca.hit(labelOut, x, y) reads to tell which text a tap landed on. */
  var LORD = {}, WRAP = {}, TOK = /[⺀-鿿豈-﫿＀-￯]|[^\s⺀-鿿豈-﫿＀-￯]+|\s+/g;
  function labelOrder(axis) {
    if (LORD[axis]) return LORD[axis];
    var M = ORI[axis], all = DF.map(function (f, i) { var n = mapply(M, f.n); return { i: i, pole: Math.abs(n[1]) > 0.8, az: Math.atan2(n[0], n[2]) }; });
    var side = all.filter(function (q) { return !q.pole; }).sort(function (p, q) { return p.az - q.az; });
    return (LORD[axis] = side.concat(all.filter(function (q) { return q.pole; })).map(function (q) { return q.i; }));
  }
  function wrap(ctx, str, maxW, maxLines) {                // break a text into lines: at spaces, anywhere between CJK characters, inside a word only when the word is wider than the line
    var key = maxLines + '|' + maxW + '|' + ctx.font + '|' + str, hit = WRAP[key]; if (hit) return hit;
    var tk = String(str).match(TOK) || [], lines = [], cur = '';
    tk.forEach(function (w) {
      if (/^\s+$/.test(w)) { if (cur) cur += ' '; return; }
      while (w.length > 1 && ctx.measureText(w).width > maxW) {
        var n = w.length; while (n > 1 && ctx.measureText(w.slice(0, n)).width > maxW) n--;
        if (cur) { lines.push(cur.replace(/\s+$/, '')); cur = ''; }
        lines.push(w.slice(0, n)); w = w.slice(n);
      }
      var s = cur + w;
      if (cur && ctx.measureText(s).width > maxW) { lines.push(cur.replace(/\s+$/, '')); cur = w; } else cur = s;
    });
    if (cur) lines.push(cur.replace(/\s+$/, ''));
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      var last = lines[maxLines - 1] + '…';
      while (last.length > 1 && ctx.measureText(last).width > maxW) last = last.slice(0, -2) + '…';
      lines[maxLines - 1] = last;
    }
    if (Object.keys(WRAP).length > 400) WRAP = {};
    return (WRAP[key] = lines);
  }
  function paintLabels(ctx, o) {
    var texts = o.labels, stars = o.mode === 'stars', blunt = !stars && o.blunt > 0.005 && !(o.round > 0);
    var axis = FOLD[o.axis] ? o.axis : (stars || blunt ? 'face' : 'edge'), M = ORI[axis], m = stars || blunt || !(o.round > 0) ? 0 : Math.min(1, o.round);
    var rad = stars ? SQ3 * 0.98 : INR + m * (SQ3 - INR), a = spinMap(o.spin || 0, axis, o.dwell || 0), ca = Math.cos(a), sa = Math.sin(a);
    var tilt = o.tilt == null ? 0.4 : o.tilt, cx = Math.cos(tilt), sx = Math.sin(tilt), k = o.r / 1.5, font = o.font || 'system-ui, sans-serif';
    var ord = labelOrder(axis), ghost = o.ghost || 0, al = (o.alpha == null ? 1 : o.alpha) * (1 - ghost), best = -1, bz = 0.3, q, hits = o.labelOut ? [] : null;
    ctx.save();
    for (q = 0; q < texts.length && q < 12; q++) {
      var fi = ord[q], txt = texts[q]; if (!txt) continue;
      var n = mapply(M, DF[fi].n), x1 = n[0] * ca + n[2] * sa, y1 = n[1], z1 = -n[0] * sa + n[2] * ca;      // the face's normal after the turn
      var nz = y1 * sx + z1 * cx;                                                                              // how much it faces us after the lean
      if (nz > bz) { bz = nz; best = q; }
      if (nz < 0.14) continue;
      var f = Math.min(1, (nz - 0.14) / 0.36), on = Math.max(0, Math.min(1, (o.lit || 0) - RANK[axis][fi])) * (1 - ghost);
      f = f * f * (3 - 2 * f);
      ctx.globalAlpha = al * f;
      if (o.light || (on > 0.5 && !stars)) { ctx.fillStyle = 'rgba(10,18,48,0.93)'; ctx.shadowBlur = 0; }                  // dark words on a pale page, and on a face that is lit up
      else { ctx.fillStyle = 'rgba(255,255,255,0.96)'; ctx.shadowColor = 'rgba(0,0,30,0.55)'; ctx.shadowBlur = 3; }
      if (stars) {                                                                                             // a star map: the name sits beside its star
        var R0 = SQ3 * k * 0.98, px = o.x + R0 * x1, py = o.y - R0 * (y1 * cx - z1 * sx), fs = Math.max(9, o.r * 0.17), right = x1 >= 0;
        ctx.font = '600 ' + fs + 'px ' + font; ctx.textAlign = right ? 'left' : 'right'; ctx.textBaseline = 'middle';
        var st1 = wrap(ctx, txt, o.r * 0.95, 1)[0] || '';
        ctx.fillText(st1, px + (right ? 7 : -7), py);
        if (hits) { var tw = ctx.measureText(st1).width + 14; hits.push({ q: q, nz: nz, box: [right ? px - 8 : px - tw, py - fs * 0.9, right ? px + tw : px + 8, py + fs * 0.9] }); }
        continue;
      }
      if (hits) {                                                                                              // where this face is on the screen, for taps
        hits.push({ q: q, nz: nz, poly: DF[fi].idx.map(function (vi) { var v = mapply(M, DV[vi]), vz = -v[0] * sa + v[2] * ca; return [o.x + k * (v[0] * ca + v[2] * sa), o.y - k * (v[1] * cx - vz * sx)]; }) });
      }
      var ux = -y1 * x1, uy = 1 - y1 * y1, uz = -y1 * z1, ul = Math.sqrt(ux * ux + uy * uy + uz * uz);     // "up" on the face: the vertical, flattened onto it
      if (ul < 0.3) {                                                                                          // the top or bottom face has no vertical: keep its words upright on the screen instead
        var dp = cx * y1 - sx * z1;                                                                            // screen-up (0, cos, -sin) in this frame, flattened onto the face
        ux = -dp * x1; uy = cx - dp * y1; uz = -sx - dp * z1; ul = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1;
      }
      ux /= ul; uy /= ul; uz /= ul;
      var rx = uy * z1 - uz * y1, ry = uz * x1 - ux * z1, rz = ux * y1 - uy * x1;                              // right = up x normal
      ctx.save();
      ctx.transform(k * rx / 100, -k * (ry * cx - rz * sx) / 100, -k * ux / 100, k * (uy * cx - uz * sx) / 100, o.x + k * rad * x1, o.y - k * rad * (y1 * cx - z1 * sx));
      ctx.font = '600 24px ' + font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var lines = wrap(ctx, txt, 135, 3), y0 = -(lines.length - 1) * 14, li;
      for (li = 0; li < lines.length; li++) ctx.fillText(lines[li], 0, y0 + li * 28);
      ctx.restore();
    }
    ctx.restore();
    if (o.labelOut) { o.labelOut.front = best; o.labelOut.hits = hits; }
  }
  /* which printed text lies under a point? out is the labelOut that paint filled in; x and y are in the canvas's own units. Gives the text's index, or -1 when nothing is there. */
  function inPoly(poly, x, y) {
    var c = false, i, j;
    for (i = 0, j = poly.length - 1; i < poly.length; j = i++) if ((poly[i][1] > y) !== (poly[j][1] > y) && x < (poly[j][0] - poly[i][0]) * (y - poly[i][1]) / (poly[j][1] - poly[i][1]) + poly[i][0]) c = !c;
    return c;
  }
  function hitLabel(out, x, y) {
    var h = out && out.hits, best = -1, bz = -1, i, c, inside;
    if (!h) return -1;
    for (i = 0; i < h.length; i++) {
      c = h[i]; inside = c.box ? (x >= c.box[0] && x <= c.box[2] && y >= c.box[1] && y <= c.box[3]) : inPoly(c.poly, x, y);
      if (inside && c.nz > bz) { bz = c.nz; best = c.q; }
    }
    return best;
  }
  global.Dodeca = { paint: paint, hit: hitLabel, vertices: DV, faces: DF, orientations: ORI, styles: STYLES, styleKeys: KEYS, styleOf: styleOf, isLong: isLong, longStyle: LONG, longDays: LONG_DAYS, look: look, reshuffle: function () { got = {}; try { global.localStorage.removeItem(LKEY); } catch (e) {} }, forced: function () { return forced; } };
})(window);
