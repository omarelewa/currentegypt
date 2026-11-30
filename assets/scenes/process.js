/* Current — Process & Industrial page 3D (2026-11)
   A high-bay factory hall on 16 m steel columns with an overhead crane, cut
   in section along its length. Built from nothing:
     0 constructability  the hall drawn as a blueprint; load zones marked
     1 method            hold points at every footing; the 16 m dimension
     2 foundations       footings, plinths, then the heavy slab
     3 steel             16 m columns, rafters, eave and ridge, bracing
     4 crane & envelope  runway, crane bridge, cladding, gables, roll-up door
     5 pipe racks        rack frames and pipes, plinths take their equipment
     6 load test         the crane travels and lifts; the hall lights up */
import { stage, ease, clamp } from '../scene3d.js?v=1';

var L = 30, W = 18, H = 16, R = 18.5;
var FX = [-30, -20, -10, 0, 10, 20, 30];

function build(k) {
  var T = k.THREE;
  /* the yard the hall sits in */
  k.box(-1, [-40, 0, -28], [40, 0.05, 6]);

  /* ---- 0 load zones on the drawing ---- */
  function rect(st, x0, z0, x1, z1, a, b, o) {
    k.line(st, [[x0, 0.12, z0], [x1, 0.12, z0], [x1, 0.12, z1], [x0, 0.12, z1], [x0, 0.12, z0]], a, b, o);
  }
  rect(0, -24, -13, -12, -6, 0.5, 0.7, { fade: 2 });            // machine bases
  rect(0, -6, -13, 6, -6, 0.58, 0.78, { fade: 2 });
  rect(0, 12, -13, 24, -6, 0.66, 0.86, { fade: 2 });
  rect(0, -L, -17, L, -15, 0.72, 0.95, { fade: 4 });            // the crane's path

  /* ---- 1 method: hold points and the clear height ---- */
  var hold = k.material({ color: 0x7A9DF0, emissive: 0x7A9DF0, emissiveIntensity: 0.6 });
  k.seg(0, 0.8);
  FX.forEach(function (x, i) {
    var g = new T.OctahedronGeometry(0.9); g.translate(0, 0.9, 0);
    k.part(1, g, new T.Vector3(x, 0.2, -W), null, i * 0.08, 0.3, { mat: hold, grow: 'all', tag: 'hold' });
  });
  k.line(1, [[-L - 4, 0.1, -W], [-L - 4, H, -W]], 0.3, 0.8, { fade: 3 });
  k.line(1, [[-L - 5.5, H, -W], [-L - 2.5, H, -W]], 0.75, 0.85, { fade: 3 });
  k.line(1, [[-L - 5.5, 0.1, -W], [-L - 2.5, 0.1, -W]], 0.25, 0.35, { fade: 3 });

  /* ---- 2 foundations, plinths, the heavy slab ---- */
  k.seg(0, 0.5);
  FX.forEach(function (x, i) { k.box(2, [x - 1.6, 0, -W - 1.6], [x + 1.6, 1.2, -W + 1.6], i * 0.08, 0.4); });
  k.seg(0.3, 0.7);
  [-18, 0, 18].forEach(function (x, i) { k.box(2, [x - 5, 0, -12.5], [x + 5, 1, -6.5], i * 0.15, 0.5); });
  k.seg(0.55, 1);
  k.box(2, [-L - 1, 0, -W - 1], [L + 1, 0.6, 0], 0, 1);

  /* ---- 3 steel: 16 m columns, rafters, eave, ridge, bracing ---- */
  k.seg(0, 0.6);
  FX.forEach(function (x, i) {
    k.member(3, [x, 1.2, -W], [x, H, -W], 0.8, 0.9, i * 0.06, 0.4);
    k.member(3, [x, H, -W], [x, R, 0], 0.6, 0.6, 0.3 + i * 0.06, 0.35);
  });
  k.seg(0.55, 1);
  k.member(3, [-L, H, -W], [L, H, -W], 0.5, 0.5, 0, 0.5, { grow: 'y' });
  k.member(3, [-L, R, 0], [L, R, 0], 0.5, 0.5, 0.1, 0.5);
  [[-30, -20], [20, 30]].forEach(function (b, i) {
    k.member(3, [b[0], 1.2, -W], [b[1], H, -W], 0.18, 0.18, 0.4 + i * 0.1, 0.4);
    k.member(3, [b[1], 1.2, -W], [b[0], H, -W], 0.18, 0.18, 0.45 + i * 0.1, 0.4);
  });

  /* ---- 4 crane runway and the envelope ---- */
  k.seg(0, 0.45);
  FX.forEach(function (x, i) { k.box(4, [x - 0.3, 11, -W + 0.4], [x + 0.3, 11.8, -W + 1.6], i * 0.05, 0.3); });
  k.member(4, [-L, 11.8, -16.6], [L, 11.8, -16.6], 0.7, 0.9, 0.3, 0.6);       // runway beam
  var bridge = k.box(4, [-1.2, 12.6, -17.2], [1.2, 14, -0.6], 0.75, 0.25, { tag: 'bridge' });
  var hoist = k.box(4, [-1, 11.2, -9.8], [1, 12.6, -8.2], 0.9, 0.1, { tag: 'hoist' });
  k.seg(0.4, 1);
  for (var b = 0; b < FX.length - 1; b++) {
    k.box(4, [FX[b] + 0.05, 1.2, -W - 0.5], [FX[b + 1] - 0.05, H, -W - 0.3], b * 0.07, 0.35);
  }
  [0.3, 0.65].forEach(function (f, i) {                                      // purlins; sheeting left off
    k.member(4, [-L, H + (R - H) * f + 0.3, -W * (1 - f)], [L, H + (R - H) * f + 0.3, -W * (1 - f)], 0.3, 0.3, 0.45 + i * 0.05, 0.4);
  });
  [-L - 0.3, L + 0.3].forEach(function (x, i) {
    k.box(4, [x - 0.1, 1.2, -W], [x + 0.1, H, 0], 0.55 + i * 0.1, 0.35);
    var tri = new T.Shape([new T.Vector2(W, 0), new T.Vector2(0, 0), new T.Vector2(0, R - H)]);
    var g = new T.ExtrudeGeometry(tri, { depth: 0.2, bevelEnabled: false });
    g.rotateY(Math.PI / 2); g.translate(-0.1, 0, 0);
    k.part(4, g, new T.Vector3(x, H, 0), null, 0.7 + i * 0.1, 0.25);
  });

  /* ---- 5 equipment and pipe racks ---- */
  k.seg(0, 0.6);
  [-18, 18].forEach(function (x, i) {
    k.member(5, [x - 2, 1, -9.5], [x - 2, 7, -9.5], 3.2, 3.2, i * 0.15, 0.4, { cyl: true });
    k.member(5, [x + 2, 1, -9.5], [x + 2, 5.5, -9.5], 3, 3, 0.1 + i * 0.15, 0.4, { cyl: true });
  });
  k.box(5, [-4, 1, -11.5], [4, 4, -7.5], 0.25, 0.4);                         // process machine
  k.seg(0.35, 1);
  [-25, -15, -5, 5, 15, 25].forEach(function (x, i) {
    k.member(5, [x, 0.6, -14.5], [x, 7, -14.5], 0.3, 0.3, i * 0.05, 0.3);
    k.member(5, [x - 0.2, 7, -14.5], [x - 0.2, 7, -12.5], 0.3, 0.3, 0.1 + i * 0.05, 0.2);
  });
  [[7.3, -14], [7.3, -13.2], [7.8, -13.6]].forEach(function (p, i) {
    k.run(5, [-27, p[0], p[1]], [27, p[0], p[1]], 0.35, 0, 0.4 + i * 0.1, 0.5, { cyl: true });
  });

  /* ---- 6 the load and the lights ---- */
  var load = k.box(6, [-1.8, 0.6, -10.5], [1.8, 2.8, -7.5], 0, 0.25, { tag: 'load' });
  var lamp = k.material({ color: 0xF4F2EC, emissive: 0xfff3d6, emissiveIntensity: 0 });
  k.seg(0.5, 0.9);
  [-25, -15, -5, 5, 15, 25].forEach(function (x, i) {
    k.box(6, [x - 1, 14.6, -9.6], [x + 1, 14.9, -8.4], i * 0.08, 0.3, { mat: lamp });
  });
  var rope = k.material({ color: 0x14183C });
  var hook = k.member(6, [0, 3, -9], [0, 11.2, -9], 0.12, 0.12, 0.2, 0.1, { mat: rope, shadow: false });
  k.crane = { bridge: bridge, hoist: hoist, load: load, hook: hook, lamp: lamp };
}

/* the crane travels once it is up, then the load test lifts */
function tick(st, k) {
  var c = k.crane, s4 = st.stageP(4), s6 = st.stageP(6);
  var travel = ease(clamp((s4 - 0.85) / 0.15)) * 0.4 + ease(clamp((s6 - 0.05) / 0.3)) * 0.6;
  var x = -22 + 22 * travel;
  c.bridge.pivot.position.x = x;
  c.hoist.pivot.position.x = x;
  c.hook.pivot.position.x = x;
  c.load.pivot.position.x = x;
  var lift = ease(clamp((s6 - 0.4) / 0.35)) * 5.5;
  c.load.pivot.position.y = 0.6 + lift;
  c.hook.pivot.position.y = 3 + lift;
  c.hook.pivot.scale.y = Math.max(0.001, (8.2 - lift) / 8.2) * (c.hook.g > 0.001 ? 1 : 0.001);
  c.lamp.emissiveIntensity = 1.3 * ease(clamp((s6 - 0.75) / 0.2));
}

export function mount(fig, opts) {
  return stage(fig, opts, {
    stages: 7, draw: 0, build: build, tick: tick,
    shadow: [50, 40], wide: [108, 138],
    keys: [
      [0.00,  0, 4, -8, 1.00, 62, 36],
      [0.15,  0, 4, -8, 0.95, 66, 32],
      [0.24, -20, 5, -12, 0.70, 60, 28],
      [0.37,  0, 2, -10, 0.70, 70, 36],
      [0.50, -6, 8, -10, 0.78, 76, 28],
      [0.64,  6, 10, -10, 0.72, 72, 28],
      [0.77,  6, 5, -10, 0.70, 82, 30],
      [0.90,  0, 6, -8, 0.92, 66, 30],
      [1.00,  0, 6, -8, 0.92, 62, 29]
    ]
  });
}
