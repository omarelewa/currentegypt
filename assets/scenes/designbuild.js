/* Current — Design-Build page 3D (2026-11)
   A complex of three steel warehouses taken from a sketch to handover by one
   team. The front warehouse is cut open in section. Built from nothing:
     0 concept       the site boundary, the road and three footprints sketched
     1 scope & BOQ   column grids and dimension lines over every footprint
     2 design        the whole complex appears as a blueprint; portal frames drawn
     3 procurement   steel bundles land in the laydown yard
     4 overlap       the front warehouse builds while the next one is framing
                     and the third is still a drawing
     5 handover      all three finished, the road paved, the lights on */
import { stage, ease, clamp } from '../scene3d.js?v=3';

var H = 8, R = 10;                                   // eave and ridge
var A = [-42, -18, -46, -26], C = [18, 42, -46, -26]; // whole warehouses: x0 x1 z0 z1
var BX0 = -12, BX1 = 12, BZ = -18;                   // the cut-open warehouse
var NS = { shadow: false };                          // bare frames cast no shadow: mid-growth they read as stray marks

function build(k) {
  var T = k.THREE;
  k.box(-1, [-56, 0, -56], [56, 0.05, 14]);                                   // the plot

  /* ---- 0 concept: the site sketched ---- */
  function rect(st, x0, z0, x1, z1, a, b, o) {
    k.line(st, [[x0, 0.12, z0], [x1, 0.12, z0], [x1, 0.12, z1], [x0, 0.12, z1], [x0, 0.12, z0]], a, b, o);
  }
  rect(0, -50, -52, 50, 10, 0.0, 0.2, { fade: 2, opacity: 0.6 });
  k.line(0, [[-50, 0.12, 4], [50, 0.12, 4]], 0.12, 0.28, { fade: 2 });
  k.line(0, [[-50, 0.12, 9], [50, 0.12, 9]], 0.12, 0.28, { fade: 2 });
  k.line(0, [[0, 0.12, 4], [0, 0.12, -22], [-30, 0.12, -22]], 0.2, 0.36, { fade: 2 });
  k.line(0, [[0, 0.12, -22], [30, 0.12, -22]], 0.2, 0.36, { fade: 2 });
  rect(0, BX0, BZ, BX1, 0, 0.28, 0.45, { fade: 2 });
  rect(0, A[0], A[2], A[1], A[3], 0.36, 0.52, { fade: 2 });
  rect(0, C[0], C[2], C[1], C[3], 0.44, 0.6, { fade: 2 });

  /* ---- 1 scope and BOQ: grids and dimensions ---- */
  function grid(x0, x1, z0, z1, a) {
    for (var x = x0; x <= x1 + 0.01; x += 6) k.line(1, [[x, 0.14, z0 - 2], [x, 0.14, z1 + 2]], a, a + 0.25, { fade: 3, opacity: 0.55 });
    [z0, z1].forEach(function (z) { k.line(1, [[x0 - 2, 0.14, z], [x1 + 2, 0.14, z]], a + 0.05, a + 0.3, { fade: 3, opacity: 0.55 }); });
  }
  function dim(a, b, at) {                          // a dimension line with end ticks
    k.line(1, [a, b], at, at + 0.2, { fade: 3 });
    [a, b].forEach(function (p) {
      var dx = b[2] - a[2] !== 0 ? 0.9 : 0, dz = dx ? 0 : 0.9;
      k.line(1, [[p[0] - dx, 0.14, p[2] - dz], [p[0] + dx, 0.14, p[2] + dz]], at + 0.15, at + 0.25, { fade: 3 });
    });
  }
  grid(BX0, BX1, BZ, 0, 0.0);
  grid(A[0], A[1], A[2], A[3], 0.15);
  grid(C[0], C[1], C[2], C[3], 0.3);
  dim([BX0, 0.14, 2.5], [BX1, 0.14, 2.5], 0.45);
  dim([BX1 + 3, 0.14, BZ], [BX1 + 3, 0.14, 0], 0.5);
  dim([A[0], 0.14, A[2] - 3], [A[1], 0.14, A[2] - 3], 0.6);
  dim([C[0], 0.14, C[2] - 3], [C[1], 0.14, C[2] - 3], 0.7);

  /* ---- 2 design: portal frames drawn over the blueprint ---- */
  [BX0, 0, BX1].forEach(function (x, i) {
    k.line(2, [[x, 0.4, BZ], [x, H, BZ], [x, R, 0]], 0.3 + i * 0.1, 0.6 + i * 0.1, { fade: 4 });
  });

  /* ---- 3 procurement: steel into the laydown yard ---- */
  k.seg(0, 0.4);
  k.box(3, [18, 0, -18], [40, 0.15, -4], 0, 1);                               // laydown pad
  var bundles = [];
  k.seg(0.25, 1);
  [[-16], [-12], [-8]].forEach(function (z, i) {
    for (var l = 0; l < 3; l++) {
      bundles.push(k.box(3, [21, 0.15 + l * 0.65, z[0] - 1.2 + l * 0.1], [37, 0.75 + l * 0.65, z[0] + 1.2 - l * 0.1], i * 0.15 + l * 0.08, 0.2, { grow: 'x' }));
    }
  });
  bundles.push(k.box(3, [22, 0.15, -6.2], [30, 1.0, -4.6], 0.6, 0.2, { grow: 'x' }));
  bundles.push(k.box(3, [31, 0.15, -6.2], [37, 1.4, -4.6], 0.7, 0.2, { grow: 'x' }));

  /* ---- the warehouses ---- */
  var lamp = k.material({ color: 0xF4F2EC, emissive: 0xfff3d6, emissiveIntensity: 0 });
  function tri(st, x, z1, D, rise, delay, dur, right) {
    var pts = right ? [new T.Vector2(D, 0), new T.Vector2(0, 0), new T.Vector2(0, rise)]
                    : [new T.Vector2(0, 0), new T.Vector2(D, 0), new T.Vector2(D / 2, rise)];
    var g = new T.ExtrudeGeometry(new T.Shape(pts), { depth: 0.2, bevelEnabled: false });
    g.rotateY(Math.PI / 2); g.translate(-0.1, 0, 0);
    k.part(st, g, new T.Vector3(x, H, z1), null, delay, dur);
  }
  function whole(b, P) {                             // P: {found, frame, skin} as [stage, from, to]
    var x0 = b[0], x1 = b[1], z0 = b[2], z1 = b[3], zm = (z0 + z1) / 2, x;
    k.seg(P.found[1], P.found[2]);
    k.box(P.found[0], [x0, 0, z0], [x1, 0.35, z1], 0, 1);
    k.seg(P.frame[1], P.frame[2]);
    for (x = x0, i = 0; x <= x1 + 0.01; x += 6, i++) {
      var d = i * 0.08;
      [z0, z1].forEach(function (z) {
        k.member(P.frame[0], [x, 0.35, z], [x, H, z], 0.45, 0.5, d, 0.3, NS);
        k.member(P.frame[0], [x, H, z], [x, R, zm], 0.4, 0.4, d + 0.3, 0.3, NS);
      });
    }
    k.member(P.frame[0], [x0, H, z0], [x1, H, z0], 0.35, 0.35, 0.7, 0.3, { grow: 'y' });
    k.member(P.frame[0], [x0, H, z1], [x1, H, z1], 0.35, 0.35, 0.7, 0.3, { grow: 'y' });
    k.seg(P.skin[1], P.skin[2]);
    k.box(P.skin[0], [x0, 0.35, z0 - 0.25], [x1, H, z0 - 0.05], 0, 0.35);
    k.box(P.skin[0], [x0, 0.35, z1 + 0.05], [x1, H, z1 + 0.25], 0.1, 0.35);
    [x0 - 0.15, x1 + 0.15].forEach(function (gx, j) {
      k.box(P.skin[0], [gx - 0.1, 0.35, z0], [gx + 0.1, H, z1], 0.2 + j * 0.05, 0.3);
      tri(P.skin[0], gx, z1, z1 - z0, R - H, 0.4 + j * 0.05, 0.25);
    });
    var xm = (x0 + x1) / 2, w = x1 - x0 + 0.8;
    k.member(P.skin[0], [xm, H + 0.25, z0 - 0.3], [xm, R + 0.25, zm], w, 0.15, 0.5, 0.3);
    k.member(P.skin[0], [xm, H + 0.25, z1 + 0.3], [xm, R + 0.25, zm], w, 0.15, 0.6, 0.3);
    k.box(P.skin[0], [xm - 2.5, 0.35, z1 + 0.25], [xm + 2.5, 5, z1 + 0.4], 0.75, 0.2);   // door
  }
  var i;

  /* ---- 4 overlap: the cut-open warehouse builds while the next frames ---- */
  k.seg(0, 0.25);
  k.box(4, [BX0, 0, BZ], [BX1, 0.35, 0], 0, 1);
  k.seg(0.2, 0.6);
  for (i = 0; i < 5; i++) {
    var bx = BX0 + i * 6;
    k.member(4, [bx, 0.35, BZ], [bx, H, BZ], 0.45, 0.5, i * 0.07, 0.35, NS);
    k.member(4, [bx, H, BZ], [bx, R, 0], 0.4, 0.4, 0.3 + i * 0.07, 0.35, NS);
  }
  k.member(4, [BX0, H, BZ], [BX1, H, BZ], 0.35, 0.35, 0.7, 0.3, { grow: 'y' });
  k.member(4, [BX0, H + 1.1, BZ / 2], [BX1, H + 1.1, BZ / 2], 0.25, 0.25, 0.75, 0.25, { grow: 'y' });
  k.seg(0.55, 0.95);
  k.box(4, [BX0, 0.35, BZ - 0.3], [BX1, H, BZ - 0.1], 0, 0.35);
  [BX0 - 0.15, BX1 + 0.15].forEach(function (gx, j) {
    k.box(4, [gx - 0.1, 0.35, BZ], [gx + 0.1, H, 0], 0.2 + j * 0.05, 0.3);
    tri(4, gx, 0, -BZ, R - H, 0.4 + j * 0.05, 0.25, true);
  });
  k.member(4, [0, H + 0.25, BZ - 0.4], [0, H + (R - H) * 0.4 + 0.25, BZ * 0.6], BX1 - BX0 + 0.8, 0.15, 0.65, 0.3);
  whole(A, { found: [4, 0.5, 0.7], frame: [4, 0.62, 1], skin: [5, 0, 0.45] });

  /* ---- 5 handover: the third building, the road, racks and lights ---- */
  whole(C, { found: [5, 0.1, 0.3], frame: [5, 0.25, 0.6], skin: [5, 0.5, 0.85] });
  k.seg(0.4, 0.9);
  [-14, -9.5, -5].forEach(function (z, r) {
    [BX0 + 2, 0, BX1 - 2].forEach(function (x, j) {
      k.box(5, [x - 0.12, 0.35, z - 0.5], [x + 0.12, 5.2, z + 0.5], r * 0.1 + j * 0.03, 0.3);
    });
    [1.8, 3.6, 5.0].forEach(function (y, j) {
      k.box(5, [BX0 + 2, y, z - 0.5], [BX1 - 2, y + 0.15, z + 0.5], r * 0.1 + 0.2 + j * 0.05, 0.3, { grow: 'x' });
    });
    k.box(5, [BX0 + 2.3, 1.95, z - 0.42], [BX1 - 2.3, 3.4, z + 0.42], r * 0.1 + 0.4, 0.3, { grow: 'x' });
  });
  [-6, 0, 6].forEach(function (x, j) {
    k.box(5, [x - 0.9, 7.2, -9.4], [x + 0.9, 7.4, -8.6], 0.6 + j * 0.05, 0.3, { mat: lamp, shadow: false });
  });
  k.seg(0.6, 1);
  k.box(5, [-50, 0, 4], [50, 0.2, 9], 0, 0.6, { grow: 'x' });                   // the road
  k.box(5, [-2.5, 0, -22], [2.5, 0.2, 4], 0.3, 0.5, { grow: 'z' });
  k.box(5, [-36, 0, -24.5], [36, 0.2, -20], 0.4, 0.5, { grow: 'x' });
  k.db = { bundles: bundles, lamp: lamp };
}

function tick(st, k) {
  var s5 = st.stageP(5);
  k.db.lamp.emissiveIntensity = 1.3 * ease(clamp((s5 - 0.75) / 0.2));
  var used = ease(clamp((st.stageP(4) - 0.2) / 0.8)) * 0.5 + ease(clamp(s5 / 0.6)) * 0.5;
  k.db.bundles.forEach(function (q) {                 // the steel is used up as the buildings rise
    q.pivot.scale.x = Math.max(0.001, q.g * (1 - used));
    q.pivot.visible = q.g > 0.001 && used < 0.999;
  });
}

export function mount(fig, opts) {
  return stage(fig, opts, {
    stages: 6, draw: 2, build: build, tick: tick,
    shadow: [60, 50], wide: [130, 170],
    /* stages start at 0.04 + s * 0.155: 0.04 0.195 0.35 0.505 0.66 0.815 */
    keys: [
      [0.00,  0, 0, -21, 1.45, 90, 66],
      [0.15,  0, 0, -21, 1.40, 88, 62],
      [0.27,  0, 0, -21, 1.30, 84, 56],
      [0.42, -2, 4, -21, 0.98, 76, 34],
      [0.56, 22, 2, -10, 0.42, 62, 30],
      [0.72, -6, 4, -16, 0.72, 78, 28],
      [0.88,  0, 3, -21, 1.15, 80, 32],
      [1.00,  0, 3, -21, 1.15, 76, 31]
    ]
  });
}
