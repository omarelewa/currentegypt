/* Current — MEP page 3D (2026-11)
   An insulated steel workshop, cut in section along its length, with its
   services going in. The shell stands from the start; the scroll adds:
     0 coordinate   every service run drawn as a blueprint; clash points marked
     1 prefabricate the MDB room's panels; distribution boards on the frames
     2 conduits     cable tray along the wall, drops to every board
     3 HVAC & air   air handling unit, main duct and drops; compressed-air line
     4 fire         sprinkler main and branches; alarm points
     5 networks     transformer, genset and tank outside; buried lines in
     6 commission   each system lights in turn, then the bay lights come on */
import { stage, ease, clamp } from '../scene3d.js?v=2';

var L = 12, W = 12, H = 8, R = 10;                 // half length, depth to the cut, eave, ridge
var FX = [-12, -4, 4, 12];                         // frame lines: three bays
var BAYS = [-8, 0];                                // boards and drops, mid-bay

function build(k) {
  var T = k.THREE;
  /* ---- the shell: already standing (roof sheeting left off, as on a section model) ---- */
  k.box(-1, [-L, 0, -W], [L, 0.4, 0]);                                         // slab
  FX.forEach(function (x) {
    k.member(-1, [x, 0.4, -W], [x, H, -W], 0.5, 0.5);                          // columns
    k.member(-1, [x, H, -W], [x, R, 0], 0.4, 0.4);                             // rafters to the cut
  });
  k.member(-1, [-L, H, -W], [L, H, -W], 0.4, 0.4);                             // eave beam
  k.box(-1, [-L, 0.4, -W - 0.35], [L, H, -W - 0.15]);                          // back wall
  [-L - 0.2, L + 0.2].forEach(function (x) {                                   // gables
    k.box(-1, [x - 0.1, 0.4, -W], [x + 0.1, H, 0]);
    var tri = new T.Shape([new T.Vector2(W, 0), new T.Vector2(0, 0), new T.Vector2(0, R - H)]);
    var g = new T.ExtrudeGeometry(tri, { depth: 0.2, bevelEnabled: false });
    g.rotateY(Math.PI / 2); g.translate(-0.1, 0, 0);
    k.part(-1, g, new T.Vector3(x, H, 0), null);
  });
  /* the MDB room, east bay, with offices over it */
  k.member(-1, [5.5, 0.4, -6.6], [5.5, 3.6, -6.6], 0.3, 0.3);                 // open-fronted: a post
  k.box(-1, [5.4, 0.4, -W], [5.6, 3.6, -6.7]);
  k.box(-1, [5.4, 3.6, -W], [11.8, 3.95, -6.5]);
  /* the yard outside the east gable */
  k.box(-1, [15, 0, -20], [34, 0.15, -1]);

  /* ---- 1 prefabricate: panels built and calibrated off site ---- */
  k.seg(0, 0.7);
  for (var i = 0; i < 3; i++) k.box(1, [6.4 + i * 1.8, 0.4, -11.7], [7.9 + i * 1.8, 2.8, -10.7], i * 0.15, 0.4);
  k.seg(0.45, 1);
  BAYS.forEach(function (x, i) { k.box(1, [x - 0.9, 1.3, -11.85], [x + 0.9, 3.1, -11.3], i * 0.15, 0.45); });

  /* ---- 2 conduits and cable trays ---- */
  k.seg(0, 0.6);
  k.run(2, [11.5, 6.4, -11.1], [-11.5, 6.4, -11.1], 1.3, 0.35, 0, 1);         // main tray along the wall
  k.seg(0.45, 1);
  BAYS.forEach(function (x, i) {
    k.member(2, [x, 6.25, -11.55], [x, 3.1, -11.55], 0.36, 0.36, i * 0.15, 0.4, { cyl: 10 });
  });
  k.member(2, [9, 6.25, -11.1], [9, 3.95, -11.1], 1.1, 0.3, 0.1, 0.3);         // into the MDB room

  /* ---- 3 HVAC, compressed air ---- */
  k.seg(0, 0.35);
  k.box(3, [17, 0.15, -15], [23, 3.4, -10], 0, 1);                             // air handling unit
  k.seg(0.25, 0.85);
  k.member(3, [20, 3.4, -12.5], [20, 6.6, -12.5], 1.8, 1.8, 0, 0.2, { cyl: 14 });
  k.member(3, [20, 6.6, -12.5], [20, 6.6, -7.5], 1.8, 1.8, 0.05, 0.15, { cyl: 14 });
  k.run(3, [20, 6.6, -7.5], [-10.5, 6.6, -7.5], 1.9, 0, 0.1, 0.9, { cyl: true }); // main duct through the gable
  k.seg(0.6, 1);
  [-8, 0].forEach(function (x, i) {
    k.member(3, [x + 4, 5.8, -7.5], [x + 4, 4.6, -7.5], 1.2, 1.2, i * 0.15, 0.4, { cyl: 14 });
  });
  k.seg(0.2, 0.9);
  k.run(3, [11.5, 4.3, -11.55], [-11.5, 4.3, -11.55], 0.45, 0, 0, 1, { cyl: true }); // compressed air
  [-10, 2].forEach(function (x, i) {
    k.member(3, [x, 4.3, -11.55], [x, 1.2, -11.55], 0.28, 0.28, 0.7 + i * 0.1, 0.3, { cyl: 8 });
  });

  /* ---- 4 fire detection and protection ---- */
  k.seg(0, 0.55);
  k.run(4, [-11.5, 8.7, -3.5], [11.5, 8.7, -3.5], 0.55, 0, 0, 1, { cyl: true }); // sprinkler main
  k.seg(0.35, 1);
  [-10, -2, 6].forEach(function (x, i) {
    k.run(4, [x, 8.65, -3.5], [x, 7.6, -10.5], 0.32, 0, i * 0.12, 0.4, { cyl: true });
  });
  [-10, -2].forEach(function (x, i) { k.box(4, [x - 0.55, 5.2, -11.9], [x + 0.55, 6, -11.4], 0.3 + i * 0.1, 0.3); });

  /* ---- 5 site networks: power and water in, buried ---- */
  k.seg(0, 0.4);
  k.box(5, [25, 0.15, -19], [29, 3.2, -15]);                                   // transformer
  k.box(5, [29.5, 0.15, -19], [33.5, 2.8, -16]);                               // generator
  k.member(5, [29, 0.15, -6.5], [29, 5.5, -6.5], 5, 5, 0.4, 0.6, { cyl: true }); // water tank
  k.seg(0.35, 0.8);
  k.run(5, [25, 0.2, -17], [12.3, 0.2, -9.5], 0.9, 0.4, 0, 1);                 // power duct
  k.run(5, [26.5, 0.2, -5], [12.3, 0.2, -3], 0.7, 0, 0.2, 0.8, { cyl: true });   // water main
  k.seg(0.75, 1);
  k.run(5, [25, 0.45, -17], [12.5, 0.45, -9.5], 2, 0.06, 0, 1);                // backfilled over
  k.run(5, [26.5, 0.45, -5], [12.5, 0.45, -3], 1.8, 0.06, 0.1, 0.9);

  /* ---- 6 commissioning: the bay lights ---- */
  var lamp = k.material({ color: 0xF4F2EC, emissive: 0xfff3d6, emissiveIntensity: 0 });
  k.seg(0, 0.4);
  [-8, 0, 8].forEach(function (x, i) {
    k.box(6, [x - 1.3, 8.2, -2.4], [x + 1.3, 8.5, -1.4], i * 0.12, 0.3, { mat: lamp });
  });
  k.lamp = lamp;

  /* ---- 0 coordinate: clash points on the drawing ---- */
  [[-4, 6.6, -7.5], [4, 6.4, -11.1], [-6, 8.7, -3.5]].forEach(function (c, i) {
    var r = 1.5, pts = [];
    for (var a = 0; a <= 24; a++) pts.push([c[0] + r * Math.cos(a / 24 * Math.PI * 2), c[1] + r * Math.sin(a / 24 * Math.PI * 2), c[2] + 1.3]);
    k.line(0, pts, 0.45 + i * 0.12, 0.6 + i * 0.12, { fade: 1 });
  });
}

/* commissioning: each system lights in turn and stays lit */
function tick(st, k) {
  var s6 = st.stageP(6);
  k.lamp.emissiveIntensity = 1.3 * ease(clamp((s6 - 0.7) / 0.25));
  if (s6 <= 0) return;
  for (var s = 1; s <= 5; s++) {
    var t = ease(clamp((s6 - (s - 1) * 0.13) / 0.12));
    var m = st.mats[s];
    m.solid.emissiveIntensity = Math.max(m.solid.emissiveIntensity, 0.22 * t);
    if (t > 0) { m.edge.color.setHex(0x7A9DF0); m.edge.opacity = Math.max(m.edge.opacity, 0.22 + 0.6 * t); }
  }
}

export function mount(fig, opts) {
  return stage(fig, opts, {
    stages: 7, draw: 0, build: build, tick: tick,
    shadow: [36, 28], wide: [80, 104],
    /* stages start at 0.04 + s * 0.133: 0.04 0.173 0.306 0.439 0.572 0.705 0.837 */
    keys: [
      [0.00, 11, 3, -7, 1.00, 74, 30],
      [0.15, 11, 3, -7, 0.95, 78, 28],
      [0.24,  6, 2, -9, 0.40, 80, 22],
      [0.37,  0, 4, -9, 0.55, 86, 24],
      [0.50,  6, 4, -8, 0.68, 74, 26],
      [0.64, -2, 6, -6, 0.58, 88, 30],
      [0.77, 22, 2, -10, 0.58, 56, 32],
      [0.90, 11, 3, -7, 0.95, 72, 28],
      [1.00, 11, 3, -7, 0.95, 68, 27]
    ]
  });
}
