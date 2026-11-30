/* Current — Housing & Accommodation page 3D (2026-11)
   A row of two-storey villas beside a five-storey apartment block, cut in
   section along the street front. Built from nothing:
     0 scope        the plots and the street sketched; the units as a blueprint
     1 foundations  improved ground under every plot, footings and a raft
     2 structure    villa frames, then the block's floors rising slab by slab
     3 envelope     back and party walls close, roofs insulated and waterproofed
     4 MEP/finishes risers and AC units, floor finishes, kitchens in the cut units
     5 roads        the back street, the shared clubhouse and the trees
     6 handover     the windows light up, unit by unit */
import { stage, ease, clamp } from '../scene3d.js?v=3';

var VX = [-30, -20, -10];                         // villa west edges (8 m wide)
var VW = 8, VD = 10, FH = 3.3;                    // villa width, depth, floor height
var AX0 = 2, AX1 = 22, AD = 14, AF = 5;           // the block: x span, depth, floors
var AXC = [2, 7, 12, 17, 22];                     // block column lines

function build(k) {
  var T = k.THREE;
  /* the site the work sits on */
  k.box(-1, [-36, 0, -20], [36, 0.05, 9]);

  /* ---- 0 scope: plots and the street on the drawing ---- */
  function rect(st, x0, z0, x1, z1, a, b, o) {
    k.line(st, [[x0, 0.12, z0], [x1, 0.12, z0], [x1, 0.12, z1], [x0, 0.12, z1], [x0, 0.12, z0]], a, b, o);
  }
  VX.forEach(function (x, i) { rect(0, x - 0.8, -VD - 3.5, x + VW + 0.8, 0, 0.35 + i * 0.07, 0.6 + i * 0.07, { fade: 2 }); });
  rect(0, AX0 - 1, -AD - 1, AX1 + 1, 0, 0.55, 0.8, { fade: 2 });
  rect(0, -34, 2, 34, 7, 0.7, 0.95, { fade: 2 });                         // the street

  /* ---- 1 earthworks and foundations ---- */
  k.seg(0, 0.4);
  VX.forEach(function (x, i) { k.box(1, [x - 0.6, 0, -VD - 0.6], [x + VW + 0.6, 0.35, 0], i * 0.12, 0.5); });
  k.box(1, [AX0 - 0.8, 0, -AD - 0.8], [AX1 + 0.8, 0.35, 0], 0.4, 0.5);
  k.seg(0.35, 1);
  VX.forEach(function (x, i) {
    [x + 0.4, x + VW - 0.4].forEach(function (cx, j) {
      [-VD + 0.4, -0.6].forEach(function (cz, l) {
        k.box(1, [cx - 0.7, 0.35, cz - 0.7], [cx + 0.7, 0.9, Math.min(0, cz + 0.7)], i * 0.1 + j * 0.04 + l * 0.02, 0.35);
      });
    });
  });
  k.box(1, [AX0 - 0.4, 0.35, -AD - 0.4], [AX1 + 0.4, 1.1, 0], 0.5, 0.5);       // the block's raft

  /* ---- 2 structure: villa frames, then the block floor by floor ---- */
  k.seg(0, 0.45);
  VX.forEach(function (x, i) {
    for (var f = 0; f < 2; f++) {
      var y0 = 0.9 + f * FH, d = i * 0.12 + f * 0.28;
      [x + 0.25, x + VW - 0.25].forEach(function (cx) {
        [-VD + 0.2, -0.2].forEach(function (cz) {
          k.member(2, [cx, y0, cz], [cx, y0 + FH - 0.3, cz], 0.4, 0.4, d, 0.15);
        });
      });
      k.box(2, [x, y0 + FH - 0.3, -VD], [x + VW, y0 + FH, 0], d + 0.12, 0.12);
    }
  });
  k.seg(0.3, 1);
  for (var f = 0; f < AF; f++) {
    var y0 = 1.1 + f * FH, d = f / AF;
    AXC.forEach(function (cx) {
      [-AD + 0.225, -0.225].forEach(function (cz) {
        k.member(2, [cx, y0, cz], [cx, y0 + FH - 0.3, cz], 0.45, 0.45, d, 0.1);
      });
    });
    k.box(2, [AX0, y0 + FH - 0.3, -AD], [AX1, y0 + FH, 0], d + 0.1, 0.1);
  }

  /* ---- 3 envelope: walls, insulation, waterproofing ---- */
  k.seg(0, 0.7);
  VX.forEach(function (x, i) {
    k.box(3, [x, 0.9, -VD], [x + VW, 0.9 + 2 * FH, -VD + 0.3], i * 0.1, 0.35);               // back wall
    k.box(3, [x, 0.9, -VD + 0.3], [x + 0.25, 0.9 + 2 * FH, 0], 0.05 + i * 0.1, 0.35);        // party walls
    k.box(3, [x + VW - 0.25, 0.9, -VD + 0.3], [x + VW, 0.9 + 2 * FH, 0], 0.08 + i * 0.1, 0.35);
  });
  k.box(3, [AX0, 1.1, -AD], [AX1, 1.1 + AF * FH, -AD + 0.3], 0.3, 0.5);
  k.box(3, [AX0, 1.1, -AD + 0.3], [AX0 + 0.25, 1.1 + AF * FH, 0], 0.35, 0.5);
  k.box(3, [AX1 - 0.25, 1.1, -AD + 0.3], [AX1, 1.1 + AF * FH, 0], 0.4, 0.5);
  k.seg(0.6, 1);
  VX.forEach(function (x, i) { k.box(3, [x, 0.9 + 2 * FH, -VD], [x + VW, 1.5 + 2 * FH, 0], i * 0.12, 0.45); });
  k.box(3, [AX0, 1.1 + AF * FH, -AD], [AX1, 1.7 + AF * FH, 0], 0.4, 0.5);

  /* ---- 4 MEP and finishes, inside the cut units ---- */
  k.seg(0, 0.5);
  VX.forEach(function (x, i) {
    k.member(4, [x + VW - 1.2, 0.9, -1.6], [x + VW - 1.2, 0.9 + 2 * FH, -1.6], 0.4, 0.4, i * 0.1, 0.4, { cyl: 10 });
    k.box(4, [x + 1.5, 1.5 + 2 * FH, -6], [x + 3.3, 2.5 + 2 * FH, -4], 0.6, 0.3);              // AC unit
  });
  [4.5, 14.5].forEach(function (cx, i) {
    k.member(4, [cx, 1.1, -1.8], [cx, 1.1 + AF * FH, -1.8], 0.5, 0.5, 0.2 + i * 0.1, 0.5, { cyl: 10 });
  });
  [6, 12, 18].forEach(function (cx, i) { k.box(4, [cx - 1, 1.7 + AF * FH, -9], [cx + 1, 2.7 + AF * FH, -7], 0.65 + i * 0.08, 0.3); });
  /* floor finishes: warm up when the lights come on at handover */
  var vFloor = k.material({ color: 0xF4F2EC, roughness: 0.8, emissive: 0xffd9a0, emissiveIntensity: 0 });
  var aFloor = k.material({ color: 0xF4F2EC, roughness: 0.8, emissive: 0xffd9a0, emissiveIntensity: 0 });
  k.seg(0.4, 1);
  VX.forEach(function (x, i) {
    for (var f = 0; f < 2; f++) {
      var y0 = 0.9 + f * FH;
      k.box(4, [x + 0.25, y0, -VD + 0.3], [x + VW - 0.25, y0 + 0.12, 0], i * 0.1 + f * 0.1, 0.3, { mat: vFloor }); // floor finish
      k.box(4, [x + 0.8, y0 + 0.12, -VD + 0.3], [x + 3.4, y0 + 1, -VD + 1.1], 0.2 + i * 0.1 + f * 0.1, 0.3); // kitchen
    }
    k.box(4, [x + 4.6, 0.9, -VD + 0.3], [x + 4.75, 0.9 + FH - 0.3, -3.5], 0.3 + i * 0.1, 0.3);  // partition
  });
  for (var g = 0; g < AF; g++) {
    var ay = 1.1 + g * FH;
    k.box(4, [AX0 + 0.25, ay, -AD + 0.3], [AX1 - 0.25, ay + 0.12, 0], 0.3 + g * 0.08, 0.3, { mat: aFloor });
    k.box(4, [11.9, ay + 0.12, -AD + 0.3], [12.1, ay + FH - 0.3, -4], 0.35 + g * 0.08, 0.3);   // unit wall
  }

  /* ---- 5 roads, amenities, landscaping ---- */
  k.seg(0, 0.5);
  k.run(5, [-34, 0.05, 4.5], [34, 0.05, 4.5], 5, 0.15, 0, 0.8);                             // the street
  k.run(5, [-34, 0.05, 1.6], [34, 0.05, 1.6], 0.8, 0.25, 0.2, 0.8);                         // kerb and footpath
  k.box(5, [25, 0.05, -12], [32, 3.6, -1.5], 0.5, 0.5);                                     // clubhouse
  k.box(5, [24.6, 3.6, -12.4], [32.4, 4, -1.1], 0.85, 0.15);
  k.seg(0.45, 1);
  var tree = k.material({ color: 0xE6EBDF, roughness: 0.95 });
  [[-33.5, -4], [-21, -3], [-11, -3], [0, -3], [0, -9], [23.5, -4], [34, -8], [-28, 8], [-14, 8], [0, 8], [14, 8], [28, 8]].forEach(function (t, i) {
    k.member(5, [t[0], 0.05, t[1]], [t[0], 1.8, t[1]], 0.3, 0.3, i * 0.06, 0.2, { cyl: 8, mat: tree });
    var c = new T.IcosahedronGeometry(1.5, 0); c.translate(0, 0, 0);
    k.part(5, c, new T.Vector3(t[0], 2.9, t[1]), null, 0.15 + i * 0.06, 0.3, { mat: tree, grow: 'all' });
  });

  /* ---- 6 handover: the windows light up ---- */
  var lamp = k.material({ color: 0xF4F2EC, emissive: 0xfff3d6, emissiveIntensity: 0 });
  var wins = [];
  k.seg(0, 0.6);
  VX.forEach(function (x, i) {
    for (var f = 0; f < 2; f++) {
      var y0 = 0.9 + f * FH;
      wins.push(k.box(6, [x + 0.7, y0 + 1.2, -VD + 0.3], [x + VW - 0.7, y0 + FH - 0.5, -VD + 0.38], i * 0.08 + f * 0.04, 0.25, { mat: lamp, shadow: false }));
    }
  });
  for (var h = 0; h < AF; h++) {
    AXC.slice(0, 4).forEach(function (wx, j) {
      wins.push(k.box(6, [wx + 0.6, 1.1 + h * FH + 1.2, -AD + 0.3], [wx + 4.4, 1.1 + h * FH + FH - 0.5, -AD + 0.38], 0.2 + h * 0.06 + j * 0.02, 0.25, { mat: lamp, shadow: false }));
    });
  }
  k.lamp = lamp; k.floors = [vFloor, aFloor];
}

function tick(st, k) {
  var s6 = st.stageP(6);
  k.lamp.emissiveIntensity = 1.4 * ease(clamp((s6 - 0.3) / 0.4));
  k.floors[0].emissiveIntensity = 0.8 * ease(clamp((s6 - 0.3) / 0.3));
  k.floors[1].emissiveIntensity = 0.8 * ease(clamp((s6 - 0.5) / 0.3));
}

export function mount(fig, opts) {
  return stage(fig, opts, {
    stages: 7, draw: 0, build: build, tick: tick,
    shadow: [48, 34], wide: [100, 128],
    /* stages start at 0.04 0.173 0.306 0.439 0.572 0.705 0.837 */
    keys: [
      [0.00,  0, 4, -9, 1.00, 66, 40],
      [0.15,  0, 4, -9, 0.95, 70, 36],
      [0.24, 0, 2, -6, 0.95, 66, 32],
      [0.37,  0, 5, -7, 0.88, 72, 26],
      [0.50,  2, 7, -7, 0.88, 64, 28],
      [0.64, -4, 8, -6, 0.62, 80, 18],
      [0.77,  0, 3, -2, 0.98, 62, 40],
      [0.90,  0, 6, -5, 0.98, 78, 13],
      [1.00,  0, 6, -5, 0.98, 74, 12]
    ]
  });
}
