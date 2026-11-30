/* Current — Commercial & Administrative page 3D (2026-11)
   A three-storey office block joined to a distribution hall with loading
   docks, cut in section through both. Built from nothing:
     0 brief       the plan sketched: office, hall, docks, rack rows
     1 frame       slabs; the office's concrete frame floor by floor; the hall's steel
     2 envelope    office glazing and spandrels; hall cladding, gables, part of the roof
     3 docks       dock doors and canopy; racking rows fill the hall
     4 interiors   office partitions, desks and ceilings; ducts and risers
     5 handover    lights on, dock doors roll up, trucks back onto the docks */
import { stage, ease, clamp } from '../scene3d.js?v=1';

var OX0 = -24, OX1 = -6, OZ = -16;                 // office block
var HX0 = -6, HX1 = 30, HZ = -24, H = 10, R = 12;  // hall: back eave, ridge at the cut
var FX = [-5.5, 3.5, 12.5, 21.5, 29.5];            // hall frames
var FL = [0.4, 4.0, 7.6, 11.2];                    // office floor levels (top of slab)
var DOORS = [-20, -14, -8];                        // dock door centres on the east gable

function build(k) {
  var T = k.THREE;
  k.box(-1, [-34, 0, -32], [60, 0.05, 6]);                                     // the plot

  /* ---- 0 brief: the plan as a sketch ---- */
  function rect(x0, z0, x1, z1, a, b) {
    k.line(0, [[x0, 0.12, z0], [x1, 0.12, z0], [x1, 0.12, z1], [x0, 0.12, z1], [x0, 0.12, z0]], a, b, { fade: 2 });
  }
  rect(OX0, OZ, OX1, 0, 0.05, 0.3);
  rect(HX0, HZ, HX1, 0, 0.2, 0.5);
  rect(HX1, HZ + 1, 48, -3, 0.4, 0.6);
  DOORS.forEach(function (z, i) {
    k.line(0, [[47, 0.12, z], [HX1 + 1, 0.12, z], [HX1 + 2.4, 0.12, z - 1], [HX1 + 1, 0.12, z], [HX1 + 2.4, 0.12, z + 1]], 0.55 + i * 0.06, 0.75 + i * 0.06, { fade: 2 });
  });
  [-21, -16.5, -12, -7.5].forEach(function (z, i) {
    k.line(0, [[-2, 0.12, z], [25, 0.12, z]], 0.65 + i * 0.05, 0.9, { fade: 2, opacity: 0.6 });
  });

  /* ---- 1 foundations and frame ---- */
  k.seg(0, 0.3);
  k.box(1, [OX0, 0, OZ], [OX1, 0.4, 0], 0, 0.7);
  k.box(1, [HX0, 0, HZ], [HX1, 0.4, 0], 0.2, 0.8);
  k.seg(0.25, 0.8);
  for (var f = 0; f < 3; f++) {
    [-23.7, -15, -6.3].forEach(function (x, i) {
      [-15.7, -8, -0.3].forEach(function (z, j) {
        var zz = j === 2 ? [-0.6, 0] : [z - 0.3, z + 0.3];
        k.box(1, [x - 0.3, FL[f], zz[0]], [x + 0.3, FL[f + 1] - 0.35, zz[1]], f * 0.33 + (i + j) * 0.02, 0.15);
      });
    });
    k.box(1, [OX0, FL[f + 1] - 0.35, OZ], [OX1, FL[f + 1], 0], f * 0.33 + 0.15, 0.15);
  }
  k.seg(0.3, 1);
  FX.forEach(function (x, i) {
    k.member(1, [x, 0.4, HZ], [x, H, HZ], 0.55, 0.6, i * 0.07, 0.35);
    k.member(1, [x, H, HZ], [x, R, 0], 0.45, 0.45, 0.3 + i * 0.07, 0.3);
  });
  k.member(1, [HX0, H, HZ], [HX1, H, HZ], 0.4, 0.4, 0.7, 0.3, { grow: 'y' });
  [0.35, 0.7].forEach(function (t, i) {
    k.member(1, [HX0, H + (R - H) * t + 0.3, HZ * (1 - t)], [HX1, H + (R - H) * t + 0.3, HZ * (1 - t)], 0.25, 0.25, 0.75 + i * 0.05, 0.25);
  });

  /* ---- 2 envelope ---- */
  var glass = k.material({ color: 0xBFD0F5, roughness: 0.25, transparent: true, opacity: 0.55, emissive: 0xfff3d6, emissiveIntensity: 0 });
  k.seg(0, 0.45);
  for (f = 0; f < 3; f++) {
    k.box(2, [OX0 - 0.35, FL[f + 1] - 1.0, OZ - 0.35], [OX0, FL[f + 1] + (f === 2 ? 0.8 : 0), 0], f * 0.15, 0.3);   // spandrel, west
    k.box(2, [OX0 - 0.2, FL[f], OZ - 0.2], [OX0 - 0.1, FL[f + 1] - 1.0, 0], 0.1 + f * 0.15, 0.3, { mat: glass });
    k.box(2, [OX0, FL[f + 1] - 1.0, OZ - 0.35], [OX1, FL[f + 1] + (f === 2 ? 0.8 : 0), OZ], f * 0.15, 0.3);
    k.box(2, [OX0, FL[f], OZ - 0.2], [OX1, FL[f + 1] - 1.0, OZ - 0.1], 0.1 + f * 0.15, 0.3, { mat: glass });
  }
  k.seg(0.3, 1);
  for (var b = 0; b < FX.length - 1; b++) {
    k.box(2, [FX[b] + 0.05, 0.4, HZ - 0.4], [FX[b + 1] - 0.05, H, HZ - 0.2], b * 0.08, 0.3);
  }
  /* east gable, open at the docks */
  var gz = [[HZ, DOORS[0] - 1.6], [DOORS[0] + 1.6, DOORS[1] - 1.6], [DOORS[1] + 1.6, DOORS[2] - 1.6], [DOORS[2] + 1.6, 0]];
  gz.forEach(function (z, i) { k.box(2, [HX1, 0.4, z[0]], [HX1 + 0.2, H, z[1]], 0.3 + i * 0.05, 0.3); });
  DOORS.forEach(function (z, i) {
    k.box(2, [HX1, 5.4, z - 1.6], [HX1 + 0.2, H, z + 1.6], 0.4 + i * 0.05, 0.25);
    k.box(2, [HX1, 0.4, z - 1.6], [HX1 + 0.2, 1.3, z + 1.6], 0.4 + i * 0.05, 0.2);
  });
  var tri = new T.Shape([new T.Vector2(-HZ, 0), new T.Vector2(0, 0), new T.Vector2(0, R - H)]);
  var g = new T.ExtrudeGeometry(tri, { depth: 0.2, bevelEnabled: false });
  g.rotateY(Math.PI / 2);
  k.part(2, g, new T.Vector3(HX1, H, 0), null, 0.6, 0.25);
  var t0 = 0.4;                                                                 // the far half of the roof
  k.member(2, [(HX0 + HX1) / 2, H + 0.3, HZ - 0.4], [(HX0 + HX1) / 2, H + (R - H) * t0 + 0.3, HZ * (1 - t0)], HX1 - HX0 + 0.6, 0.15, 0.7, 0.3);

  /* ---- 3 docks and storage ---- */
  k.seg(0, 0.4);
  var doors = DOORS.map(function (z, i) {
    return k.box(3, [HX1 + 0.05, 1.3, z - 1.55], [HX1 + 0.15, 5.4, z + 1.55], i * 0.1, 0.4, { tag: 'door' });
  });
  k.box(3, [HX1 + 0.2, 6.0, HZ + 1], [HX1 + 3.2, 6.3, -3.5], 0.3, 0.5);           // canopy
  k.box(3, [HX1 + 0.2, 0, HZ + 1], [48, 0.12, -3], 0, 0.5);                     // apron
  k.seg(0.3, 1);
  [-21, -16.5, -12, -7.5].forEach(function (z, r) {
    var d = r * 0.1;
    [-2, 4.5, 11, 17.5, 24].forEach(function (x, i) {
      k.box(3, [x - 0.12, 0.4, z - 0.6], [x + 0.12, 7.6, z + 0.6], d + i * 0.03, 0.25);
    });
    [2.4, 4.8, 7.2].forEach(function (y, i) {
      k.box(3, [-2, y, z - 0.6], [24, y + 0.18, z + 0.6], d + 0.15 + i * 0.05, 0.25, { grow: 'x' });
    });
    [0.4, 2.58, 4.98].forEach(function (y, i) {
      if ((r + i) % 3 === 2) return;
      k.box(3, [-1.6, y, z - 0.5], [23.6, y + 1.6, z + 0.5], d + 0.35 + i * 0.05, 0.25, { grow: 'x' });
    });
  });

  /* ---- 4 interiors and systems ---- */
  k.seg(0, 0.7);
  for (f = 0; f < 3; f++) {
    var y0 = FL[f], d0 = f * 0.25;
    k.box(4, [-17.5, y0, OZ], [-17.35, FL[f + 1] - 0.35, 0], d0, 0.25);          // partitions, cut by the section
    k.box(4, [-10.5, y0, OZ], [-10.35, FL[f + 1] - 0.35, -6], d0 + 0.05, 0.25);
    k.box(4, [-17.35, y0, -6.1], [OX1, FL[f + 1] - 0.35, -5.95], d0 + 0.08, 0.25, { grow: 'x' });
    [[-22, -4], [-22, -10], [-14.5, -3], [-12.5, -11]].forEach(function (p, i) {
      k.box(4, [p[0], y0, p[1] - 0.8], [p[0] + 3.2, y0 + 0.75, p[1] + 0.8], d0 + 0.1 + i * 0.02, 0.15);
    });
  }
  k.seg(0.2, 1);
  k.box(4, [-8.6, 0.4, -14.6], [-7.2, 11.2, -13.2], 0, 0.5);                    // services riser
  k.run(4, [-7, 8.6, -13.9], [27, 8.6, -13.9], 1.2, 0, 0.3, 0.6, { cyl: true }); // main duct down the hall
  [3.5, 12.5, 21.5].forEach(function (x, i) {
    k.member(4, [x, 8.0, -13.9], [x, 8.0, -3], 0.6, 0.6, 0.6 + i * 0.08, 0.3, { cyl: 10 });
  });

  /* ---- 5 lights, doors up, trucks in ---- */
  var lamp = k.material({ color: 0xF4F2EC, emissive: 0xfff3d6, emissiveIntensity: 0 });
  k.seg(0, 0.5);
  for (f = 0; f < 3; f++) {
    k.box(5, [OX0 + 0.6, FL[f + 1] - 0.6, OZ + 0.6], [OX1 - 0.6, FL[f + 1] - 0.4, -0.6], f * 0.1, 0.4, { mat: lamp, shadow: false });
  }
  [1, 10, 19].forEach(function (x, i) {
    [-19, -10, -3].forEach(function (z, j) {
      k.box(5, [x - 0.9, 9.3, z - 0.4], [x + 0.9, 9.5, z + 0.4], 0.2 + (i + j) * 0.03, 0.25, { mat: lamp, shadow: false });
    });
  });
  k.seg(0.25, 0.4);
  var trucks = DOORS.slice(0, 2).map(function (z, i) {
    var tr = k.box(5, [HX1 + 0.6, 1.0, z - 1.25], [HX1 + 13.6, 4.1, z + 1.25], i * 0.2, 0.2, { tag: 'trailer' });
    var cab = k.box(5, [HX1 + 14, 0.5, z - 1.25], [HX1 + 17.2, 3.6, z + 1.25], i * 0.2, 0.2, { tag: 'cab' });
    return [tr, cab, tr.pivot.position.x, cab.pivot.position.x];
  });
  k.dock = { doors: doors, trucks: trucks, lamp: lamp, glass: glass };
}

function tick(st, k) {
  var d = k.dock, s5 = st.stageP(5);
  d.lamp.emissiveIntensity = 1.3 * ease(clamp((s5 - 0.1) / 0.4));
  d.glass.emissiveIntensity = 0.35 * ease(clamp((s5 - 0.1) / 0.4));
  d.doors.forEach(function (q, i) {
    if (i > 1) return;
    var u = ease(clamp((s5 - 0.25 - i * 0.08) / 0.2));
    q.pivot.position.y = 1.3 + 3.6 * u;
    q.pivot.scale.y = Math.max(0.001, q.g * (1 - u * 0.9));
  });
  d.trucks.forEach(function (t, i) {
    var u = ease(clamp((s5 - 0.35 - i * 0.12) / 0.4)), off = (1 - u) * 34;
    t[0].pivot.position.x = t[2] + off;
    t[1].pivot.position.x = t[3] + off;
  });
}

export function mount(fig, opts) {
  return stage(fig, opts, {
    stages: 6, draw: 0, build: build, tick: tick,
    shadow: [50, 36], wide: [110, 150],
    /* stages start at 0.04 + s * 0.155: 0.04 0.195 0.35 0.505 0.66 0.815 */
    keys: [
      [0.00,  9, 2, -11, 1.05, 82, 56],
      [0.15,  9, 2, -11, 1.00, 84, 48],
      [0.25,  6, 4, -10, 0.85, 80, 32],
      [0.40,  0, 5, -10, 0.85, 108, 26],
      [0.56, 14, 4, -12, 0.72, 66, 34],
      [0.72, -14, 5, -7, 0.45, 86, 18],
      [0.88, 14, 3, -10, 0.95, 66, 26],
      [1.00, 14, 3, -10, 0.95, 62, 25]
    ]
  });
}
