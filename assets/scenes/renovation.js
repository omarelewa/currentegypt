/* Current — Renovation & Turnkey page 3D (2026-11)
   An existing concrete factory, cut in section, that keeps producing (its
   lights stay on throughout) while a pre-engineered steel extension joins it.
   The old building stands from the start; the scroll adds:
     0 survey       scan lines sweep the old frame, bay by bay
     1 phasing      the extension's phases and the shutdown window on the floor
     2 interface    new footings and slab; steel-to-concrete connection points
     3 strengthen   the old columns jacketed, the roof beams plated
     4 extension    portal frames, eave, purlins, cladding, the far gable
     5 MEP retrofit tray and duct carried across the joint into the new hall
     6 handover     machines in, the new hall's lights come on: one building */
import { stage, ease, clamp } from '../scene3d.js?v=1';

var OX = [-30, -23, -16, -9, -2];                 // old frame lines (concrete)
var OW = 16, OH = 8;                              // old depth to the cut, roof soffit
var NX = [0, 7, 14, 21, 28];                      // new portal frames (steel)
var NW = 16, NH = 10, NR = 12;                    // new depth, eave, ridge at the cut

function build(k) {
  var T = k.THREE;
  /* ---- the existing factory: standing, and running, from the start ---- */
  var live = k.material({ color: 0xF4F2EC, emissive: 0xffd9a0, emissiveIntensity: 0.9, roughness: 0.8 });
  var liveLamp = k.material({ color: 0xF4F2EC, emissive: 0xfff3d6, emissiveIntensity: 1.3 });
  k.box(-1, [-40, 0, -26], [40, 0.05, 6]);                                   // the plot
  k.box(-1, [-31, 0.05, -OW - 0.5], [-1.4, 0.45, 0], 0, 0, { mat: live });   // the working floor
  OX.forEach(function (x) {
    [-OW + 0.3, -0.3].forEach(function (z) { k.box(-1, [x - 0.3, 0.45, z - 0.3], [x + 0.3, OH, z + 0.3]); });
    k.box(-1, [x - 0.3, OH - 0.9, -OW], [x + 0.3, OH, 0]);                    // roof beams across
  });
  k.box(-1, [-30.3, OH, -OW], [-1.7, OH + 0.4, 0]);                         // flat roof slab
  k.box(-1, [-30.3, 0.45, -OW - 0.3], [-1.7, OH, -OW + 0.0]);               // back wall
  k.box(-1, [-30.5, 0.45, -OW], [-30.1, OH, 0]);                            // west wall
  [-26.5, -19.5, -12.5, -5.5].forEach(function (x) {                       // the production line
    k.box(-1, [x - 2, 0.45, -11], [x + 2, 2.4, -6], 0, 0, { mat: live });
    k.box(-1, [x - 1.4, OH - 1.6, -9], [x + 1.4, OH - 1.4, -8], 0, 0, { mat: liveLamp });
  });

  /* ---- 0 condition survey: scan frames sweep the old building ---- */
  OX.forEach(function (x, i) {
    k.line(0, [[x, 0.5, 0.2], [x, OH + 0.6, 0.2], [x, OH + 0.6, -OW - 0.4], [x, 0.5, -OW - 0.4], [x, 0.5, 0.2]],
      0.1 + i * 0.12, 0.3 + i * 0.12, { fade: 1 });
  });
  k.line(0, [[-31, OH + 0.7, 0.3], [-1, OH + 0.7, 0.3], [-1, OH + 0.7, -OW - 0.5], [-31, OH + 0.7, -OW - 0.5], [-31, OH + 0.7, 0.3]],
    0.65, 0.95, { fade: 2 });

  /* the scan plane itself, swept along the building by tick() */
  var scan = new T.Mesh(new T.PlaneGeometry(OW + 1.2, OH + 1.2),
    new T.MeshBasicMaterial({ color: 0x7A9DF0, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false }));
  scan.rotation.y = Math.PI / 2; scan.position.set(-31, (OH + 1.2) / 2, -OW / 2); scan.visible = false;
  k.scene.add(scan); k.scan = scan;

  /* ---- 1 phasing plan: zones on the ground ---- */
  function rect(st, x0, z0, x1, z1, a, b, o) {
    k.line(st, [[x0, 0.14, z0], [x1, 0.14, z0], [x1, 0.14, z1], [x0, 0.14, z1], [x0, 0.14, z0]], a, b, o);
  }
  rect(1, 0, -OW, 14, 0, 0.1, 0.4, { fade: 3 });                            // phase 1
  rect(1, 14, -OW, 28, 0, 0.35, 0.65, { fade: 3 });                         // phase 2
  rect(1, -4, -OW - 1, 1.5, 1, 0.65, 0.95, { fade: 3, color: 0xffd9a0 });   // shutdown window at the joint

  /* ---- 2 interface: footings, slab, connection points ---- */
  k.seg(0, 0.45);
  NX.forEach(function (x, i) { k.box(2, [x - 1.2, 0, -NW - 1.2], [x + 1.2, 1, -NW + 1.2], i * 0.1, 0.4); });
  k.seg(0.35, 0.7);
  var newFloor = k.material({ color: 0xF4F2EC, emissive: 0xffd9a0, emissiveIntensity: 0, roughness: 0.8 });
  k.box(2, [-1.4, 0, -NW - 0.5], [29, 0.45, 0], 0, 1, { mat: newFloor });
  k.newFloor = newFloor;
  k.seg(0.6, 1);
  var hold = k.material({ color: 0x7A9DF0, emissive: 0x7A9DF0, emissiveIntensity: 0.6 });
  [[-1.5, OH - 0.5, -OW + 0.3], [-1.5, OH - 0.5, -8], [-1.5, 3, -OW + 0.3], [-1.5, 0.6, -OW + 0.3]].forEach(function (p, i) {
    var g = new T.OctahedronGeometry(0.7); g.translate(0, 0.7, 0);
    k.part(2, g, new T.Vector3(p[0], p[1], p[2]), null, i * 0.12, 0.35, { mat: hold, grow: 'all', tag: 'hold' });
  });

  /* ---- 3 repair and strengthening: column jackets, plated beams ---- */
  k.seg(0, 0.7);
  OX.forEach(function (x, i) {
    [-OW + 0.3, -0.3].forEach(function (z, j) {
      k.box(3, [x - 0.5, 0.45, z - 0.5], [x + 0.5, OH - 0.9, Math.min(0, z + 0.5)], i * 0.08 + j * 0.03, 0.35);
    });
  });
  k.seg(0.55, 1);
  OX.forEach(function (x, i) { k.box(3, [x - 0.45, OH - 1.05, -OW], [x + 0.45, OH - 0.9, 0], i * 0.08, 0.4); });

  /* ---- 4 the steel extension ---- */
  k.seg(0, 0.6);
  NX.forEach(function (x, i) {
    k.member(4, [x, 1, -NW], [x, NH, -NW], 0.5, 0.6, i * 0.08, 0.35, { shadow: false });           // columns
    k.member(4, [x, NH, -NW], [x, NR, 0], 0.45, 0.45, 0.25 + i * 0.08, 0.3, { shadow: false });   // rafters to the cut
  });
  k.seg(0.5, 1);
  k.member(4, [0, NH, -NW], [28, NH, -NW], 0.4, 0.4, 0, 0.35, { shadow: false });                   // eave beam
  [0.33, 0.66].forEach(function (f, i) {
    k.member(4, [0, NH + (NR - NH) * f + 0.3, -NW * (1 - f)], [28, NH + (NR - NH) * f + 0.3, -NW * (1 - f)], 0.25, 0.25, 0.1 + i * 0.05, 0.35, { shadow: false });
  });
  for (var b = 0; b < NX.length - 1; b++) {
    k.box(4, [NX[b] + 0.05, 0.45, -NW - 0.45], [NX[b + 1] - 0.05, NH, -NW - 0.3], 0.25 + b * 0.07, 0.3);
  }
  k.box(4, [28.1, 0.45, -NW], [28.3, NH, 0], 0.55, 0.3);
  var tri = new T.Shape([new T.Vector2(NW, 0), new T.Vector2(0, 0), new T.Vector2(0, NR - NH)]);
  var gg = new T.ExtrudeGeometry(tri, { depth: 0.2, bevelEnabled: false });
  gg.rotateY(Math.PI / 2); gg.translate(-0.1, 0, 0);
  k.part(4, gg, new T.Vector3(28.2, NH, 0), null, 0.75, 0.25);

  /* ---- 5 MEP retrofit: services carried across the joint ---- */
  k.seg(0, 0.7);
  k.run(5, [-28, 6.2, -14.5], [26, 6.2, -14.5], 1.1, 0.3, 0, 1);                // cable tray
  k.run(5, [-28, 5.2, -12], [26, 5.2, -12], 1.2, 0, 0.15, 0.85, { cyl: true });  // duct
  k.seg(0.55, 1);
  [-19.5, -5.5, 10.5, 21].forEach(function (x, i) {
    k.member(5, [x, 4.6, -12], [x, 3.4, -12], 0.8, 0.8, i * 0.12, 0.35, { cyl: 12 });
  });

  /* ---- 6 handover: machines in, the new hall lit ---- */
  var lamp = k.material({ color: 0xF4F2EC, emissive: 0xfff3d6, emissiveIntensity: 0 });
  k.seg(0, 0.45);
  [5, 17].forEach(function (x, i) { k.box(6, [x - 2.5, 0.45, -11], [x + 2.5, 2.6, -6], i * 0.2, 0.5); });
  k.seg(0.35, 0.8);
  [3.5, 10.5, 17.5, 24.5].forEach(function (x, i) {
    k.box(6, [x - 1.4, NH - 0.6, -9], [x + 1.4, NH - 0.4, -8], i * 0.1, 0.3, { mat: lamp, shadow: false });
  });
  k.lamp = lamp; k.live = live;
}

function tick(st, k) {
  var s6 = st.stageP(6);
  k.lamp.emissiveIntensity = 1.4 * ease(clamp((s6 - 0.5) / 0.3));
  k.newFloor.emissiveIntensity = 0.9 * ease(clamp((s6 - 0.5) / 0.35));
  /* while the survey runs, the live production zone pulses brighter */
  var s0 = st.stageP(0);
  k.scan.visible = s0 > 0 && s0 < 0.85;
  k.scan.position.x = -30.5 + 29 * ease(clamp(s0 / 0.8));
  k.scan.material.opacity = 0.22 * Math.sin(Math.PI * clamp(s0 / 0.85));
  k.live.emissiveIntensity = 0.9 + 0.4 * Math.sin(Math.PI * clamp(s0));
}

export function mount(fig, opts) {
  return stage(fig, opts, {
    stages: 7, draw: 0, build: build, tick: tick,
    shadow: [46, 30], wide: [96, 124],
    /* stages start at 0.04 0.173 0.306 0.439 0.572 0.705 0.837 */
    keys: [
      [0.00, -2, 4, -8, 1.00, 66, 34],
      [0.15, -14, 4, -8, 0.82, 72, 28],
      [0.24,  6, 2, -8, 0.88, 68, 40],
      [0.37, -2, 4, -8, 0.62, 74, 26],
      [0.50, -12, 4, -8, 0.68, 80, 22],
      [0.64, 10, 5, -8, 0.82, 64, 28],
      [0.77,  2, 5, -9, 0.80, 80, 20],
      [0.90, -2, 5, -8, 0.98, 70, 24],
      [1.00, -2, 5, -8, 0.98, 66, 23]
    ]
  });
}
