/* Current — Concrete & Steel Structures page 3D (2026-11)
   Two concrete floors on round fair-faced columns, a steel frame on top and a
   column-free top floor under long trusses, cut in section through the front
   row of columns. Built from nothing:
     0 planning     the grid set out; the whole frame drawn as a blueprint
     1 foundations  pad footings, then grade beams tying them together
     2 pour cycles  ground slab in bays; column forms; the first slab poured on them
     3 fair-face    forms struck: 1.8 m round columns; the upper columns; the PT slab
     4 steel        steel columns, edge beams and bracing erected on the concrete
     5 free spans   long trusses across the top floor, purlins, no internal columns
     6 handover     survey marks at every column head; each stage signed off in turn */
import { stage, ease, clamp } from '../scene3d.js?v=1';

var GX = [-18, -6, 6, 18], GZ = [0, -10, -20];   // column grid; the front row is cut through
var G = 2.2, L1 = 7.4, L2 = 12.6, TS = 0.6;       // ground slab top, floor levels, slab depth
var ST = 19, TT = 22;                              // steel eave, truss top
var XE = 19, ZE = -21;                             // slab edges

/* a round column; on the cut line only its back half is modelled */
function column(k, st, x, z, y0, y1, delay, dur) {
  var T = k.THREE, r = 0.9, h = y1 - y0, half = z === 0;
  var g = new T.CylinderGeometry(r, r, h, 24, 1, false, half ? Math.PI / 2 : 0, half ? Math.PI : Math.PI * 2);
  g.translate(0, h / 2, 0);
  return k.part(st, g, new T.Vector3(x, y0, z), null, delay, dur);
}
function zr(z, a) { return z === 0 ? [-a, 0] : [z - a, z + a]; }  // a z-range, clipped at the cut

function build(k) {
  var T = k.THREE;

  /* ---- 0 the grid set out on the ground ---- */
  GX.forEach(function (x, i) { k.line(0, [[x, 0.05, 2.5], [x, 0.05, -24]], 0.1 + i * 0.06, 0.45 + i * 0.06, { fade: 2, opacity: 0.6 }); });
  GZ.forEach(function (z, i) { k.line(0, [[-23, 0.05, z + 0.02], [23, 0.05, z + 0.02]], 0.25 + i * 0.06, 0.6 + i * 0.06, { fade: 2, opacity: 0.6 }); });

  /* ---- 1 footings, then grade beams ---- */
  k.seg(0, 0.5);
  GZ.forEach(function (z, j) {
    GX.forEach(function (x, i) {
      var r = zr(z, 2);
      k.box(1, [x - 2, 0, r[0]], [x + 2, 1.2, r[1]], (i + j * 4) * 0.06, 0.3);
    });
  });
  k.seg(0.45, 1);
  GZ.forEach(function (z, j) {
    var r = zr(z, 0.35);
    k.box(1, [-18, 1.2, r[0]], [18, 1.9, r[1]], j * 0.15, 0.5, { grow: 'x' });
  });
  GX.forEach(function (x, i) { k.box(1, [x - 0.35, 1.2, -20], [x + 0.35, 1.9, 0], 0.3 + i * 0.1, 0.5, { grow: 'z' }); });

  /* ---- 2 ground slab, column forms, the first floor poured ---- */
  var form = k.material({ color: 0xD8CBB0, roughness: 0.9 });
  k.seg(0, 0.35);
  [[-XE, -6], [-6, 6], [6, XE]].forEach(function (b, i) { k.box(2, [b[0], 1.9, ZE], [b[1], G, 0], i * 0.25, 0.45); });
  k.seg(0.3, 0.6);
  var forms = [];
  GZ.forEach(function (z, j) {
    GX.forEach(function (x, i) {
      var r = z === 0 ? [-1.1, -0.15] : [z - 1.1, z + 1.1];
      forms.push(k.box(2, [x - 1.1, G, r[0]], [x + 1.1, L1 - TS, r[1]], (i + j * 4) * 0.04, 0.5, { mat: form }));
    });
  });
  k.forms = forms;
  k.seg(0.6, 1);
  [[-XE, -6], [-6, 6], [6, XE]].forEach(function (b, i) { k.box(2, [b[0], L1 - TS, ZE], [b[1], L1, 0], i * 0.25, 0.45); });

  /* ---- 3 fair-faced round columns, upper floor, post-tensioned slab ---- */
  k.seg(0, 0.2);
  GZ.forEach(function (z) { GX.forEach(function (x) { column(k, 3, x, z, G, L1 - TS, 0, 0.05); }); });
  k.seg(0.2, 0.55);
  GZ.forEach(function (z, j) { GX.forEach(function (x, i) { column(k, 3, x, z, L1, L2 - TS, (i + j * 4) * 0.05, 0.4); }); });
  k.seg(0.55, 0.9);
  k.box(3, [-XE, L2 - TS, ZE], [XE, L2, 0], 0, 1, { grow: 'x' });
  [-3, -8, -13, -18].forEach(function (z, i) {                              // tendons
    k.line(3, [[-XE + 0.5, L2 + 0.04, z], [XE - 0.5, L2 + 0.04, z]], 0.82 + i * 0.03, 0.98, { fade: 5, opacity: 0.9 });
  });

  /* ---- 4 steel columns, edge beams, bracing ---- */
  k.seg(0, 0.5);
  [-18, 18].forEach(function (x, i) {
    GZ.forEach(function (z, j) {
      var r = zr(z, 0.35);
      k.box(4, [x - 0.35, L2, r[0]], [x + 0.35, ST, r[1]], (i * 3 + j) * 0.08, 0.4);
    });
  });
  k.seg(0.45, 1);
  [-18, 18].forEach(function (x, i) {
    k.box(4, [x - 0.3, ST - 0.8, -20], [x + 0.3, ST, 0], i * 0.15, 0.5, { grow: 'z' });
    k.member(4, [x, L2, -10], [x, ST - 0.8, -20], 0.18, 0.18, 0.4 + i * 0.1, 0.4);
    k.member(4, [x, L2, -20], [x, ST - 0.8, -10], 0.18, 0.18, 0.45 + i * 0.1, 0.4);
  });

  /* ---- 5 long trusses: a top floor with no internal columns ---- */
  GZ.forEach(function (z, j) {
    k.seg(j * 0.2, j * 0.2 + 0.45);
    var zc = z === 0 ? -0.25 : z;
    k.member(5, [-18, ST + 0.2, zc], [18, ST + 0.2, zc], 0.4, 0.5, 0, 0.5);   // bottom chord
    k.member(5, [-18, TT - 0.2, zc], [18, TT - 0.2, zc], 0.4, 0.5, 0.6, 0.4); // top chord
    for (var x = -18, n = 0; x < 18; x += 4, n++) {
      k.member(5, [x, ST + 0.4, zc], [x, TT - 0.4, zc], 0.22, 0.22, 0.15 + n * 0.045, 0.15);
      var up = n % 2 === 0;
      k.member(5, [x, up ? ST + 0.4 : TT - 0.4, zc], [x + 4, up ? TT - 0.4 : ST + 0.4, zc], 0.2, 0.2, 0.2 + n * 0.045, 0.15);
    }
    k.member(5, [18, ST + 0.4, zc], [18, TT - 0.4, zc], 0.22, 0.22, 0.55, 0.1);
  });
  k.seg(0.75, 1);
  [-15, -9, -3, 3, 9, 15].forEach(function (x, i) {                         // purlins
    k.member(5, [x, TT, -20], [x, TT, -0.3], 0.3, 0.3, i * 0.06, 0.5);
  });

  /* ---- 6 inspection: survey marks at the column heads ---- */
  var hold = k.material({ color: 0x7A9DF0, emissive: 0x7A9DF0, emissiveIntensity: 0.6 });
  k.seg(0, 0.5);
  [[-18, ST], [18, ST], [-6, L2], [6, L2], [-18, L1], [18, L1]].forEach(function (c, i) {
    var g = new T.OctahedronGeometry(0.55); g.translate(0, 0.55, 0);
    k.part(6, g, new T.Vector3(c[0], c[1] + (c[1] === ST ? TT - ST + 0.2 : 0.05), -10), null, i * 0.08, 0.3, { mat: hold, grow: 'all', shadow: false });
  });
}

/* the forms are struck as the round columns are revealed; at handover each stage is signed off */
function tick(st, k) {
  var s3 = st.stageP(3);
  k.forms.forEach(function (f) { if (s3 > 0.02) f.pivot.visible = false; });
  var s6 = st.stageP(6);
  if (s6 <= 0) return;
  for (var s = 1; s <= 5; s++) {
    var t = ease(clamp((s6 - 0.3 - (s - 1) * 0.1) / 0.12));
    var m = st.mats[s];
    m.solid.emissiveIntensity = Math.max(m.solid.emissiveIntensity, 0.16 * t);
  }
}

export function mount(fig, opts) {
  return stage(fig, opts, {
    stages: 7, draw: 0, build: build, tick: tick,
    shadow: [36, 30], wide: [82, 110],
    /* stages start at 0.04 + s * 0.133: 0.04 0.173 0.306 0.439 0.572 0.705 0.837 */
    keys: [
      [0.00,  0, 8, -10, 1.00, 62, 32],
      [0.15,  0, 6, -10, 0.95, 66, 34],
      [0.24,  0, 2, -9, 0.70, 70, 34],
      [0.37,  0, 5, -9, 0.72, 76, 26],
      [0.50,  0, 7, -9, 0.76, 80, 20],
      [0.64,  0, 12, -10, 0.84, 72, 26],
      [0.77,  0, 13, -10, 0.88, 78, 22],
      [0.90,  0, 11, -10, 0.90, 70, 26],
      [1.00,  0, 11, -10, 0.90, 66, 25]
    ]
  });
}
