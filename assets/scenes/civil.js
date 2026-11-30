/* Current — Civil Works & Earthworks page 3D (2026-11)
   A block of ground on the table, cut in section, with a deep watertight
   chamber built inside it. The ground stands from the start; the scroll adds:
     0 survey       survey grid and the pit outline on the surface; boreholes on the section
     1 enabling     hoarding, site cabins, the excavator
     2 excavation   sheet-pile shoring, then the pit dug in three lifts; struts, pumps
     3 foundations  improved layer, compaction tests, the raft
     4 water        60 cm walls in three pours, sealed joints, a pipe penetration; leak test
     5 backfill     drains, cover slab, backfill in layers, paving
     6 handover     hold points signed off; the section still shows the chamber below
   The ground stops just short of the cut, so only the built structure
   (shoring, raft, walls, slab) gets a cobalt cut face. */
import { stage, ease, clamp } from '../scene3d.js?v=1';

var GL = 14;                                     // ground level (the block sits on the table)
var X0 = -22, X1 = 22, Z0 = -26, ZC = -0.15;     // block extent; soil stops short of the cut
var PX = 10, PZ = -16;                           // pit: x -PX..PX, z PZ..0
var PB = 2;                                      // pit bottom
var LAY = [[0, PB], [PB, 6], [6, 10], [10, GL]]; // rock, clay, sand, fill

function build(k) {
  var T = k.THREE;
  var soil = [0xD9D2C3, 0xE3DCCB, 0xEDE6D6, 0xF2EEE4].map(function (c) { return k.material({ color: c, roughness: 0.95 }); });
  var lifts = [];

  /* ---- the ground, in layers; the pit core in lifts that are dug away ---- */
  LAY.forEach(function (L, i) {
    var m = { mat: soil[i] };
    if (i === 0) { k.box(-1, [X0, L[0], Z0], [X1, L[1], ZC], 0, 0, m); return; }
    k.box(-1, [X0, L[0], Z0], [-PX, L[1], ZC], 0, 0, m);
    k.box(-1, [PX, L[0], Z0], [X1, L[1], ZC], 0, 0, m);
    k.box(-1, [-PX, L[0], Z0], [PX, L[1], PZ], 0, 0, m);
    lifts.push(k.box(-1, [-PX + 0.4, L[0], PZ + 0.4], [PX - 0.4, L[1], ZC], 0, 0, Object.assign({ tag: 'lift' }, m)));
  });
  lifts.reverse();                                                           // top lift first
  k.lifts = lifts;

  /* ---- 0 survey ---- */
  var y = GL + 0.06;
  for (var gx = -20; gx <= 20; gx += 5) k.line(0, [[gx, y, Z0 + 0.5], [gx, y, -0.4]], 0.05 + (gx + 20) / 40 * 0.3, 0.4 + (gx + 20) / 40 * 0.3, { fade: 2, opacity: 0.35 });
  for (var gz = -25; gz <= -1; gz += 5) k.line(0, [[X0 + 0.5, y, gz], [X1 - 0.5, y, gz]], 0.15, 0.55, { fade: 2, opacity: 0.35 });
  k.line(0, [[-PX, y, -0.3], [-PX, y, PZ], [PX, y, PZ], [PX, y, -0.3]], 0.5, 0.85, { fade: 3 });
  [-17, 0, 17].forEach(function (x, i) {                                     // boreholes on the section
    k.line(0, [[x, GL, 0.05], [x, 0.3, 0.05]], 0.3 + i * 0.12, 0.6 + i * 0.12, { fade: 3 });
    k.line(0, [[x - 0.6, GL, 0.05], [x + 0.6, GL, 0.05]], 0.3 + i * 0.12, 0.35 + i * 0.12, { fade: 3 });
  });

  /* ---- 1 enabling works: hoarding, cabins, plant ---- */
  k.seg(0, 0.55);
  k.box(1, [X0 + 0.5, GL, Z0 + 0.6], [X1 - 0.5, GL + 2.2, Z0 + 0.9], 0, 1);  // hoarding along the back
  k.box(1, [X0 + 0.6, GL, Z0 + 0.6], [X0 + 0.9, GL + 2.2, ZC - 0.5], 0.1, 0.9);
  k.seg(0.3, 0.8);
  [[13, -24.5], [17.5, -24.5]].forEach(function (c, i) {                    // site cabins
    k.box(1, [c[0], GL, c[1]], [c[0] + 4, GL + 2.6, c[1] + 2.4], i * 0.2, 0.6);
  });
  k.seg(0.55, 1);
  var ex = [-16, GL, -8];                                                    // excavator at the pit edge
  k.box(1, [ex[0] - 2, GL, ex[2] - 1.8], [ex[0] + 2, GL + 0.8, ex[2] - 0.9], 0, 0.4);
  k.box(1, [ex[0] - 2, GL, ex[2] + 0.9], [ex[0] + 2, GL + 0.8, ex[2] + 1.8], 0, 0.4);
  k.box(1, [ex[0] - 1.6, GL + 0.8, ex[2] - 1.5], [ex[0] + 1.6, GL + 2.6, ex[2] + 1.5], 0.2, 0.4);
  k.member(1, [ex[0] + 1.2, GL + 2.2, ex[2]], [ex[0] + 4.8, GL + 5, ex[2]], 0.55, 0.55, 0.45, 0.3);
  k.member(1, [ex[0] + 4.8, GL + 5, ex[2]], [ex[0] + 6.6, GL + 1.5, ex[2]], 0.45, 0.45, 0.65, 0.3);

  /* ---- 2 excavation in lifts, shoring, dewatering ---- */
  k.seg(0, 0.3);
  k.box(2, [-PX, 0.6, PZ], [-PX + 0.4, GL, 0], 0, 0.8);                      // sheet piles
  k.box(2, [PX - 0.4, 0.6, PZ], [PX, GL, 0], 0.1, 0.8);
  k.box(2, [-PX, 0.6, PZ], [PX, GL, PZ + 0.4], 0.2, 0.8);
  k.seg(0.45, 0.75);
  [-12, -5].forEach(function (z, i) {                                        // struts across the pit
    k.member(2, [-PX + 0.4, 11.5, z], [PX - 0.4, 11.5, z], 0.5, 0.5, i * 0.2, 0.6);
  });
  k.member(2, [-PX + 0.4, 11.5, -13.5], [-PX + 0.4, 11.5, -3.5], 0.5, 0.5, 0.3, 0.6);
  k.member(2, [PX - 0.4, 11.5, -13.5], [PX - 0.4, 11.5, -3.5], 0.5, 0.5, 0.3, 0.6);
  k.seg(0.82, 1);
  [[-8.4, -14.4], [8.4, -14.4]].forEach(function (c, i) {                    // sump pumps and risers
    k.box(2, [c[0] - 0.7, PB, c[1] - 0.7], [c[0] + 0.7, PB + 1.2, c[1] + 0.7], i * 0.15, 0.4);
    k.member(2, [c[0], PB + 1.2, c[1]], [c[0], GL + 0.8, c[1]], 0.3, 0.3, 0.2 + i * 0.15, 0.6, { cyl: 8 });
  });

  /* ---- 3 soil improvement and foundations ---- */
  var stone = k.material({ color: 0xDCD7CC, roughness: 1 });
  k.seg(0, 0.4);
  k.box(3, [-PX + 0.4, PB, PZ + 0.4], [PX - 0.4, PB + 0.8, 0], 0, 1, { mat: stone });  // improved layer
  var hold = k.material({ color: 0x7A9DF0, emissive: 0x7A9DF0, emissiveIntensity: 0.6 });
  k.seg(0.3, 0.6);
  [[-6, -12], [0, -7], [6, -12], [-4, -3], [5, -3]].forEach(function (c, i) {
    var g = new T.OctahedronGeometry(0.45); g.translate(0, 0.45, 0);
    k.part(3, g, new T.Vector3(c[0], PB + 0.8, c[1]), null, i * 0.1, 0.4, { mat: hold, grow: 'all', shadow: false });
  });
  k.seg(0.55, 1);
  k.box(3, [-8, PB + 0.8, -13], [8, PB + 2, 0], 0, 1);                       // raft

  /* ---- 4 water-retaining walls in pours ---- */
  var seal = k.material({ color: 0x7A9DF0, emissive: 0x7A9DF0, emissiveIntensity: 0.7 });
  var W0 = PB + 2, POURS = [[W0, 6.8], [6.8, 9.6], [9.6, 12.4]];
  POURS.forEach(function (P, i) {
    k.seg(i * 0.22, i * 0.22 + 0.3);
    k.box(4, [-7.6, P[0], -12.6], [-7, P[1], 0], 0, 0.9);
    k.box(4, [7, P[0], -12.6], [7.6, P[1], 0], 0.05, 0.9);
    k.box(4, [-7, P[0], -12.6], [7, P[1], -12], 0.1, 0.9);
    if (i < 2) {                                                             // waterstop at the joint
      k.box(4, [-7.65, P[1] - 0.06, -12.65], [7.65, P[1] + 0.06, -12.55], 0.9, 0.1, { mat: seal, grow: 'x', shadow: false });
    }
  });
  k.seg(0.66, 0.8);
  k.run(4, [3, 8.2, -14.5], [3, 8.2, -11.5], 1.2, 0, 0, 1, { cyl: true });  // pipe penetration
  k.box(4, [2.1, 7.3, -12.7], [3.9, 9.1, -12.62], 0.5, 0.5, { mat: seal, shadow: false });
  var water = k.material({ color: 0x7A9DF0, transparent: true, opacity: 0.4, roughness: 0.2, depthWrite: false });
  k.seg(0.72, 0.95);
  k.box(4, [-7, W0, -12], [7, 11.6, -0.2], 0, 1, { mat: water, shadow: false, tag: 'water' });

  /* ---- 5 drainage, cover slab, backfill, paving ---- */
  k.seg(0, 0.3);
  k.run(5, [-9.2, PB + 1.3, -14.2], [9.2, PB + 1.3, -14.2], 0.7, 0, 0, 1, { cyl: true });   // drain behind the wall
  k.run(5, [-8.8, PB + 1.3, -14.2], [-8.8, PB + 1.3, -0.6], 0.7, 0, 0.2, 0.8, { cyl: true });
  k.seg(0.2, 0.45);
  k.box(5, [-7.6, 12.4, -12.6], [7.6, 13, 0], 0, 1);                          // cover slab
  k.run(5, [3, 8.2, -14.5], [3, 8.2, -25], 1.2, 0, 0, 0.6, { cyl: true });  // the pipe on to the site
  k.seg(0.4, 0.85);
  var fill = soil[3];
  [[PB + 0.8, 6.8], [6.8, 10.4], [10.4, 13]].forEach(function (L, i) {
    k.box(5, [-PX + 0.4, L[0], PZ + 0.4], [-7.6, L[1], ZC], i * 0.3, 0.35, { mat: fill });
    k.box(5, [7.6, L[0], PZ + 0.4], [PX - 0.4, L[1], ZC], i * 0.3 + 0.05, 0.35, { mat: fill });
    k.box(5, [-7.6, L[0], PZ + 0.4], [7.6, L[1], -12.6], i * 0.3 + 0.1, 0.35, { mat: fill });
  });
  k.box(5, [-PX, 13, PZ], [PX, GL, ZC], 0.9, 0.1, { mat: fill });
  k.seg(0.82, 1);
  k.box(5, [-PX - 3, GL, -11], [PX + 3, GL + 0.3, ZC], 0, 0.7);              // road
  k.box(5, [-PX - 3, GL, -12], [PX + 3, GL + 0.5, -11], 0.3, 0.7);           // kerb

  /* ---- 6 testing and handover: hold points signed off ---- */
  k.seg(0, 0.6);
  [[-PX - 1, -5], [0, -5], [PX + 1, -5], [-15, -18], [15, -18]].forEach(function (c, i) {
    var g = new T.OctahedronGeometry(0.6); g.translate(0, 0.6, 0);
    k.part(6, g, new T.Vector3(c[0], GL + 0.3, c[1]), null, i * 0.12, 0.3, { mat: hold, grow: 'all', shadow: false });
  });
  k.line(6, [[-7.6, 0.2, 0.06], [-7.6, -0.0 + 13, 0.06]], 0.2, 0.5, { opacity: 0.9 });
  k.line(6, [[7.6, 0.2, 0.06], [7.6, 13, 0.06]], 0.3, 0.6, { opacity: 0.9 });
}

/* the pit is dug lift by lift; the water drains out after the leak test */
function tick(st, k) {
  var s2 = st.stageP(2);
  k.lifts.forEach(function (L, i) {
    var t = ease(clamp((s2 - 0.3 - i * 0.16) / 0.15));
    L.pivot.scale.y = Math.max(0.001, 1 - t);
    L.pivot.visible = t < 0.999;
  });
  var w = st.parts.filter(function (q) { return q.tag === 'water'; })[0];
  if (w) {
    var drain = ease(clamp((st.stageP(5) - 0.05) / 0.15));
    w.pivot.scale.y = Math.max(0.001, w.g * (1 - drain));
    w.pivot.visible = w.g > 0.001 && drain < 0.999;
  }
}

export function mount(fig, opts) {
  return stage(fig, opts, {
    stages: 7, draw: 0, build: build, tick: tick,
    shadow: [34, 28], wide: [82, 112],
    /* stages start at 0.04 + s * 0.133: 0.04 0.173 0.306 0.439 0.572 0.705 0.837 */
    keys: [
      [0.00,  0, 6, -12, 1.00, 66, 34],
      [0.15,  0, 7, -12, 0.95, 70, 36],
      [0.24,  2, 9, -13, 0.88, 62, 34],
      [0.37,  0, 6, -8, 0.80, 76, 26],
      [0.50,  0, 4, -6, 0.68, 82, 22],
      [0.64,  0, 7, -6, 0.70, 78, 24],
      [0.77,  0, 9, -10, 0.85, 70, 30],
      [0.90,  0, 7, -10, 0.95, 72, 28],
      [1.00,  0, 7, -10, 0.95, 68, 27]
    ]
  });
}
