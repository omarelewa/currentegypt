/* Current — General Contracting page 3D (2026-11)
   One site, three buildings, one team: an office block, an apartment block
   and a sports hall, each cut in section at the front. Built from an empty
   yard:
     0 mobilise    site boundary and three plots drawn; tower crane and cabins
     1 procure     containers, rebar and steel bundles arrive in the laydown
     2 earthworks  each plot improved in compacted layers
     3 concrete    the frames rise in parallel, floor by floor
     4 roofs       a pre-engineered steel roof over the hall
     5 envelope    facades, cladding, risers and rooftop plant
     6 handover    the crane leaves; road, parking and trees; windows light */
import { stage, ease, clamp } from '../scene3d.js?v=1';

var D = 16;                                              // building depth to the cut
var A = { x0: -40, x1: -22, bays: [-40, -34, -28, -22], fl: 4, h: 3.6 };   // offices
var B = { x0: -14, x1: 0,   bays: [-14, -7, 0],         fl: 5, h: 3.2 };   // apartments
var C = { x0: 8,   x1: 38,  bays: [8, 15.5, 23, 30.5, 38], h: 8 };         // sports hall
var G = 0.8;                                            // top of the improved ground

function build(k) {
  var T = k.THREE;
  k.box(-1, [-48, 0, -36], [48, 0.05, 9]);                                     // the yard

  /* ---- 0 scope and mobilise ---- */
  function rect(x0, z0, x1, z1, a, b) {
    k.line(0, [[x0, 0.1, z0], [x1, 0.1, z0], [x1, 0.1, z1], [x0, 0.1, z1], [x0, 0.1, z0]], a, b, { fade: 3 });
  }
  rect(-45, -33, 45, 6, 0, 0.3);
  rect(A.x0 - 1, -D - 1, A.x1 + 1, 0, 0.25, 0.45);
  rect(B.x0 - 1, -D - 1, B.x1 + 1, 0, 0.32, 0.52);
  rect(C.x0 - 1, -D - 1, C.x1 + 1, 0, 0.39, 0.59);
  var crane = [];
  k.seg(0.5, 1);
  crane.push(k.member(0, [-18, 0.05, -10], [-18, 30, -10], 1, 1, 0, 0.6));    // mast
  crane.push(k.member(0, [-26, 30, -10], [-18, 30, -10], 0.7, 0.9, 0.55, 0.2, { grow: 'y' })); // counter-jib
  crane.push(k.member(0, [-18, 30, -10], [10, 30, -10], 0.7, 0.9, 0.6, 0.35)); // jib
  crane.push(k.box(0, [-26, 27.5, -11], [-23, 30, -9], 0.75, 0.2));            // counterweight
  crane.push(k.member(0, [4, 22, -10], [4, 29.6, -10], 0.08, 0.08, 0.9, 0.1, { shadow: false })); // hook line
  [[-44, -32], [-44, -28.5]].forEach(function (p, i) {                          // site cabins
    k.box(0, [p[0], 0.05, p[1]], [p[0] + 9, 2.8, p[1] + 3], 0.3 + i * 0.15, 0.3);
  });

  /* ---- 1 procurement: the laydown yard fills ---- */
  k.seg(0, 0.8);
  for (var i = 0; i < 6; i++) {
    var x = -12 + i * 7.2;
    k.box(1, [x, 0.05, -31.5], [x + 6, 2.6, -29.1], i * 0.08, 0.3);
    if (i % 2 === 0) k.box(1, [x, 2.6, -31.5], [x + 6, 5.15, -29.1], 0.3 + i * 0.06, 0.3);
  }
  k.seg(0.35, 1);
  for (var j = 0; j < 4; j++) {
    k.run(1, [-12, 0.35 + (j % 2) * 0.6, -26 + j * 0.9], [6, 0.35 + (j % 2) * 0.6, -26 + j * 0.9], 0.7, 0.6, j * 0.1, 0.5);  // rebar
    k.run(1, [14, 0.4, -26 + j * 1.1], [36, 0.4, -26 + j * 1.1], 0.6, 0.7, 0.15 + j * 0.1, 0.5);      // steel sections
  }

  /* ---- 2 earthworks: improved in compacted layers ---- */
  [A, B, C].forEach(function (b, n) {
    for (var l = 0; l < 3; l++) {
      k.seg(n * 0.1 + l * 0.25, n * 0.1 + l * 0.25 + 0.3);
      k.box(2, [b.x0 - 1.5, l * 0.27, -D - 1.5], [b.x1 + 1.5, (l + 1) * 0.27 - 0.01, 0], 0, 1, { grow: 'z' });
    }
  });

  /* ---- 3 concrete frames rise in parallel ---- */
  function frame(b, fl, h, d0) {
    for (var f = 0; f < fl; f++) {
      var y0 = G + f * h, y1 = G + (f + 1) * h;
      k.seg(d0 + f * 0.17, d0 + f * 0.17 + 0.2);
      b.bays.forEach(function (x, i) {
        [-D, -D / 2, 0].forEach(function (z) {
          var z0 = z === 0 ? -0.6 : z - 0.3, z1 = z === 0 ? 0 : z + 0.3;
          var xa = Math.max(b.x0, x - 0.3), xb = Math.min(b.x1, x + 0.3);
          if (xb - xa < 0.6) { xa = xb - 0.6; if (x === b.x0) { xa = x; xb = x + 0.6; } }
          k.box(3, [xa, y0, z0], [xb, y1 - 0.3, z1], i * 0.05, 0.6, { shadow: false });
        });
      });
      k.seg(d0 + f * 0.17 + 0.12, d0 + f * 0.17 + 0.25);
      k.box(3, [b.x0, y1 - 0.3, -D - 0.3], [b.x1, y1, 0], 0, 1, { grow: 'x' });
    }
  }
  frame(A, A.fl, A.h, 0);
  frame(B, B.fl, B.h, 0.03);
  k.seg(0, 0.5);
  C.bays.forEach(function (x, i) {                                              // the hall: tall columns
    [-D, 0].forEach(function (z) {
      var xa = x === C.x1 ? x - 0.7 : x, z0 = z === 0 ? -0.7 : z;
      k.box(3, [xa, G, z0], [xa + 0.7, G + C.h, z0 + 0.7], i * 0.08, 0.5, { shadow: false });
    });
  });
  k.seg(0.45, 0.75);
  k.box(3, [C.x0, G + C.h, -D], [C.x1, G + C.h + 0.6, -D + 0.7], 0, 1, { grow: 'x', shadow: false });   // ring beam
  k.box(3, [C.x0, G + C.h, -0.7], [C.x1, G + C.h + 0.6, 0], 0.1, 0.9, { grow: 'x', shadow: false });

  /* ---- 4 the hall's steel roof ---- */
  var top = G + C.h + 0.6, ridge = top + 2.6;
  k.seg(0, 0.6);
  C.bays.forEach(function (x, i) {
    var xm = x === C.x1 ? x - 0.35 : x + 0.35;
    k.member(4, [xm, top, -D + 0.35], [xm, ridge, -D / 2], 0.4, 0.5, i * 0.08, 0.3, { shadow: false });
    k.member(4, [xm, top, -0.35], [xm, ridge, -D / 2], 0.4, 0.5, 0.04 + i * 0.08, 0.3, { shadow: false });
  });
  k.seg(0.45, 0.8);
  [0.25, 0.5, 0.75, 1].forEach(function (f, i) {                               // purlins
    var y = top + (ridge - top) * f + 0.3, z = -D + 0.35 + (D / 2 - 0.35) * f;
    k.run(4, [C.x0, y, z], [C.x1, y, z], 0.25, 0.25, i * 0.08, 0.5, { shadow: false });
  });
  k.seg(0.7, 1);
  var slope = Math.atan2(ridge - top, D / 2 - 0.35);                            // sheeting on the back slope
  var sg = new T.BoxGeometry(C.x1 - C.x0, 0.12, Math.hypot(ridge - top, D / 2 - 0.35));
  sg.translate(0, 0, -Math.hypot(ridge - top, D / 2 - 0.35) / 2);
  k.part(4, sg, new T.Vector3((C.x0 + C.x1) / 2, ridge + 0.45, -D / 2),
    new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -slope), 0, 1, { grow: 'x' });

  /* ---- 5 envelope, services and finishes ---- */
  function facade(b, fl, h, d0) {
    k.seg(d0, d0 + 0.6);
    for (var f = 0; f < fl; f++) {
      var y0 = G + f * h;
      k.box(5, [b.x0, y0, -D - 0.3], [b.x1, y0 + 1.1, -D], f * 0.12, 0.35);           // spandrels
      k.box(5, [b.x0 - 0.3, y0, -D], [b.x0, y0 + h - 0.3, 0], f * 0.12 + 0.05, 0.35); // gable wall
    }
    k.seg(d0 + 0.35, d0 + 0.85);
    k.member(5, [b.x1 - 3, G, -D + 2], [b.x1 - 3, G + fl * h, -D + 2], 1.2, 1.2, 0, 0.6); // riser
    k.box(5, [b.x0 + 2, G + fl * h, -D + 2], [b.x0 + 6, G + fl * h + 1.4, -D + 5], 0.6, 0.3); // rooftop plant
    k.box(5, [b.x1 - 8, G + fl * h, -D + 2], [b.x1 - 5, G + fl * h + 1.4, -D + 5], 0.7, 0.3);
  }
  facade(A, A.fl, A.h, 0);
  facade(B, B.fl, B.h, 0.1);
  k.seg(0.2, 0.9);
  for (var c = 0; c < C.bays.length - 1; c++) {                                 // hall cladding
    k.box(5, [C.bays[c] + 0.05, G, -D - 0.35], [C.bays[c + 1] - 0.05, G + C.h, -D - 0.05], c * 0.12, 0.4);
  }
  k.box(5, [C.x1, G, -D], [C.x1 + 0.3, G + C.h, 0], 0.55, 0.4);
  k.box(5, [C.x0 - 0.3, G, -D], [C.x0, G + C.h, 0], 0.6, 0.4);
  k.box(5, [C.x0 + 1, G, -D + 1], [C.x1 - 1, G + 0.12, -1], 0.7, 0.3);          // sports floor

  /* ---- 6 commission, hand over, landscape ---- */
  var lamp = k.material({ color: 0xffdc96, emissive: 0xffb44a, emissiveIntensity: 0 });
  k.seg(0, 0.45);
  k.run(6, [-46, 0.05, 4.5], [46, 0.05, 4.5], 5, 0.12, 0, 1);                  // road
  k.seg(0.2, 0.7);
  for (var t = 0; t < 11; t++) {                                                // trees along the road
    var tx = -42 + t * 8.4, tz = 1.4;
    if (tx > 2 && tx < 7) continue;
    k.member(6, [tx, 0.05, tz], [tx, 2, tz], 0.35, 0.35, t * 0.04, 0.3);
    var cg = new T.SphereGeometry(1.8, 14, 10); cg.translate(0, 1.8, 0);
    k.part(6, cg, new T.Vector3(tx, 1.7, tz), null, 0.1 + t * 0.04, 0.4, { grow: 'all' });
  }
  k.seg(0.5, 0.9);
  [[A, A.fl, A.h], [B, B.fl, B.h]].forEach(function (q, n) {                    // windows light, floor by floor
    for (var f = 0; f < q[1]; f++) {
      var y0 = G + f * q[2];
      k.box(6, [q[0].x0 + 0.4, y0 + 1.1, -D + 0.05], [q[0].x1 - 0.4, y0 + q[2] - 0.5, -D + 0.25],
        n * 0.1 + f * 0.08, 0.2, { mat: lamp, shadow: false });
    }
  });
  k.box(6, [C.x0 + 1, G + C.h - 1.4, -D + 0.1], [C.x1 - 1, G + C.h - 1.1, -D + 0.4], 0.4, 0.3, { mat: lamp, shadow: false });
  k.gc = { crane: crane, lamp: lamp };
}

function tick(st, k) {
  var s6 = st.stageP(6);
  if (s6 > 0.25) k.gc.crane.forEach(function (q) { q.pivot.visible = false; });
  k.gc.lamp.emissiveIntensity = 0.9 * ease(clamp((s6 - 0.55) / 0.35));
}

export function mount(fig, opts) {
  return stage(fig, opts, {
    stages: 7, draw: 0, build: build, tick: tick,
    shadow: [56, 44], wide: [124, 158],
    keys: [
      [0.00,  5, 4, -12, 1.00, 74, 42],
      [0.15,  4, 6, -12, 0.95, 77, 38],
      [0.24,  2, 6, -20, 0.80, 70, 36],
      [0.37,  2, 2, -8, 0.88, 76, 28],
      [0.50, -2, 8, -8, 0.90, 76, 24],
      [0.64, 22, 7, -8, 0.60, 60, 30],
      [0.77,  0, 8, -8, 0.86, 80, 22],
      [0.90,  2, 6, -8, 0.95, 78, 22],
      [1.00,  2, 6, -8, 0.95, 74, 22]
    ]
  });
}
