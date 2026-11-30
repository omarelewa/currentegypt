/* Current — Fit-Out page 3D (2026-11)
   One office floor of a concrete building, cut in section at the front, with
   the floor above taken away. The bare shell stands from the start; the
   scroll fits it out:
     0 survey      setting-out lines on the slab and a datum on the wall
     1 mock-up     one bay finished first: marble, panelling, ceiling, a lamp
     2 partitions  studs for the meeting room; ducts, conduits and pipes above
     3 ceilings    GRC ceiling panels close over the services, back to front
     4 finishes    timber floor, boarded partitions, slatted wall, joinery
     5 FF&E        desks, chairs, meeting table, reception desk, the sign
     6 handover    snag marks clear, the lights and the sign come on */
import { stage, ease, clamp } from '../scene3d.js?v=1';

var L = 10.2, D = 10.2, C = 3.2, S = 0.4;          // half width, depth, ceiling, slab top

function build(k) {
  var T = k.THREE;
  /* ---- the bare shell ---- */
  k.box(-1, [-L - 0.3, 0, -D - 0.3], [L + 0.3, S, 0]);                          // floor slab
  k.box(-1, [-L - 0.3, S, -D], [-L, 4, 0]);                                      // side walls
  k.box(-1, [L, S, -D], [L + 0.3, 4, 0]);
  k.box(-1, [-L - 0.3, S, -D - 0.3], [L + 0.3, 1.0, -D]);                        // facade: spandrel,
  k.box(-1, [-L - 0.3, 3.0, -D - 0.3], [L + 0.3, 4, -D]);                        // head,
  [-7.5, -2.5, 2.5, 7.5].forEach(function (x) {                                  // and mullions
    k.box(-1, [x - 0.15, 1.0, -D - 0.3], [x + 0.15, 3.0, -D]);
  });
  [-5, 5].forEach(function (x) {
    k.box(-1, [x - 0.3, S, -5.3], [x + 0.3, 4, -4.7]);                           // columns
    k.box(-1, [x - 0.3, S, -0.6], [x + 0.3, 4, 0]);                              // columns on the cut
  });
  k.box(-1, [-L - 0.3, 4, -D - 0.3], [L + 0.3, 4.35, -8.6], 0, 0, { shadow: false }); // slab above, cut back

  /* ---- 0 survey: setting out ---- */
  var y = S + 0.02;
  function ln(pts, a, b) { k.line(0, pts, a, b, { fade: 3 }); }
  ln([[-3, y, -D], [-3, y, -5], [-L, y, -5]], 0.2, 0.45);                       // mock-up bay
  ln([[4, y, -D], [4, y, -5], [L, y, -5]], 0.3, 0.55);                          // meeting room
  ln([[5.5, y, -3], [9.5, y, -3], [9.5, y, -1.6], [5.5, y, -1.6], [5.5, y, -3]], 0.45, 0.7); // reception
  ln([[-L, 1.4, -D + 0.02], [L, 1.4, -D + 0.02]], 0.55, 0.85);                  // datum on the facade
  ln([[0, y, -D], [0, y, 0]], 0.1, 0.4);                                         // grid line
  ln([[-L, y, -7.5], [L, y, -7.5]], 0.15, 0.45);
  var tri = [];                                                                   // the instrument
  k.seg(0, 0.25);
  [[-0.5, -2.5], [0.5, -2.5], [0, -1.6]].forEach(function (f) {
    tri.push(k.member(0, [f[0], S, f[1]], [0, S + 1.4, -2.2], 0.06, 0.06));
  });
  tri.push(k.box(0, [-0.18, S + 1.4, -2.38], [0.18, S + 1.7, -2.02], 0.6, 0.4));

  /* ---- 1 the mock-up bay, finished first ---- */
  var lampMock = k.material({ color: 0xF4F2EC, emissive: 0xfff3d6, emissiveIntensity: 0 });
  k.seg(0, 0.35);
  k.box(1, [-L, S, -D], [-3, S + 0.08, -5]);                                     // marble
  k.seg(0.2, 0.6);
  k.box(1, [-3.15, S, -D], [-3, C, -5]);                                         // finished partition
  k.box(1, [-L, S + 0.08, -D + 0.1], [-L + 0.12, C, -5], 0.2, 0.8);             // panelling
  k.seg(0.45, 0.8);
  k.box(1, [-L, C, -D], [-3, C + 0.1, -5], 0, 1, { shadow: false, grow: 'x' }); // ceiling
  k.seg(0.65, 1);
  k.box(1, [-8, S + 0.08, -8.6], [-5.2, S + 0.82, -6.6], 0, 0.5);               // table
  k.box(1, [-7.2, S + 0.08, -6.2], [-6.2, S + 0.55, -5.4], 0.2, 0.4);           // chair
  k.box(1, [-7.2, 2.7, -7.9], [-6, 2.8, -7.3], 0.4, 0.4, { mat: lampMock });
  k.member(1, [-6.6, 2.8, -7.6], [-6.6, C, -7.6], 0.03, 0.03, 0.4, 0.4);

  /* ---- 2 partitions and the services above ---- */
  k.seg(0, 0.55);
  function studs(a, b, d0) {                                                    // a stud wall from a to b
    var n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.8);
    for (var i = 0; i <= n; i++) {
      var x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n;
      k.member(2, [x, S, z], [x, C, z], 0.1, 0.1, d0 + i * 0.6 / n, 0.25);
    }
    k.run(2, [a[0], S + 0.05, a[1]], [b[0], S + 0.05, b[1]], 0.12, 0.1, d0, 0.3);
    k.run(2, [a[0], C - 0.05, a[1]], [b[0], C - 0.05, b[1]], 0.12, 0.1, d0 + 0.3, 0.3);
  }
  studs([4, -D], [4, -5], 0);
  studs([4, -5], [L, -5], 0.1);
  k.seg(0.35, 1);
  k.run(2, [L, 3.7, -7], [-3, 3.7, -7], 1.1, 0.5, 0, 0.6);                      // supply duct
  [0.5, 7].forEach(function (x, i) {
    k.run(2, [x, 3.65, -6.5], [x, 3.65, -1.2], 0.6, 0.4, 0.35 + i * 0.1, 0.35);
    k.box(2, [x - 0.4, C + 0.05, -2.2], [x + 0.4, 3.45, -1.4], 0.65 + i * 0.1, 0.2);
  });
  k.run(2, [L, 3.45, -3.2], [-3, 3.45, -3.2], 0.14, 0, 0.1, 0.6, { cyl: true }); // conduits
  k.run(2, [L, 3.45, -3.6], [-3, 3.45, -3.6], 0.14, 0, 0.15, 0.6, { cyl: true });
  k.run(2, [L, 3.55, -9.4], [-3, 3.55, -9.4], 0.2, 0, 0.25, 0.6, { cyl: true }); // water

  /* ---- 3 ceilings close over the services ---- */
  var cx = [-3, -0.36, 2.28, 4.92, 7.56, L], cz = [-D, -7.65, -5.1, -2.55, 0];
  for (var r = 0; r < 4; r++) for (var c = 0; c < 5; c++) {
    k.seg(r * 0.22, r * 0.22 + 0.3);
    k.box(3, [cx[c] + 0.03, C, cz[r] + 0.03], [cx[c + 1] - 0.03, C + 0.1, cz[r + 1] - (r === 3 ? 0 : 0.03)],
      c * 0.12, 0.4, { shadow: false, grow: 'x' });
  }

  /* ---- 4 floors, boarded partitions, joinery ---- */
  k.seg(0, 0.5);
  [[-3, -0.36], [-0.36, 2.28], [2.28, 4.92], [4.92, 7.56], [7.56, L]].forEach(function (b, i) {
    k.box(4, [b[0], S, -D], [b[1], S + 0.07, 0], i * 0.1, 0.5, { grow: 'z' });   // timber floor
  });
  k.seg(0.3, 0.75);
  k.box(4, [3.9, S + 0.07, -D], [4.1, C, -5.1], 0, 0.6);                          // boarded partitions
  k.box(4, [3.9, S + 0.07, -5.1], [L, C, -4.9], 0.2, 0.6);
  k.seg(0.55, 1);
  for (var i = 0; i < 9; i++) {                                                   // slatted wall at reception
    var z = -4.3 + i * 0.45;
    k.box(4, [L - 0.15, S + 0.07, z], [L, C, z + 0.25], i * 0.05, 0.4);
  }
  k.box(4, [-2.85, S + 0.07, -9.6], [-2.3, 2.5, -5.4], 0.3, 0.5);               // tall joinery
  k.box(4, [4.2, S + 0.07, -9.9], [9.8, 1.2, -9.4], 0.45, 0.5);                 // credenza

  /* ---- 5 furniture, reception and the sign ---- */
  k.seg(0, 0.7);
  [[-8.2, -1.4], [-1.6, -1.4], [-1.6, -7.4]].forEach(function (d, i) {           // desk clusters
    var x0 = d[0], x1 = d[0] + 4, z0 = d[1] - 1.8, z1 = d[1];
    if (i === 0) { x0 = -9.4; x1 = -5.6; z0 = -3.6; z1 = -2; }
    k.box(5, [x0, S + 0.07, z0 + 0.1], [x0 + 0.1, 1.1, z1 - 0.1], i * 0.18, 0.3);
    k.box(5, [x1 - 0.1, S + 0.07, z0 + 0.1], [x1, 1.1, z1 - 0.1], i * 0.18, 0.3);
    k.box(5, [x0, 1.1, z0], [x1, 1.16, z1], 0.08 + i * 0.18, 0.3);
    [x0 + 0.9, x1 - 0.9].forEach(function (x, j) {
      k.box(5, [x - 0.3, S + 0.07, z1 + 0.25], [x + 0.3, 0.95, z1 + 0.85], 0.15 + i * 0.18 + j * 0.03, 0.25);
      k.box(5, [x - 0.3, S + 0.07, z0 - 0.85], [x + 0.3, 0.95, z0 - 0.25], 0.15 + i * 0.18 + j * 0.03, 0.25);
    });
  });
  k.box(5, [5.2, S + 0.07, -8.4], [8.8, 1.15, -6.4], 0.3, 0.4);                  // meeting table
  k.seg(0.45, 1);
  k.box(5, [5.6, S + 0.07, -2.9], [9.2, 1.2, -1.9], 0, 0.5);                    // reception desk
  k.box(5, [5.6, 1.2, -3.0], [9.2, 1.3, -1.7], 0.2, 0.4);
  var sign = k.material({ color: 0xF4F2EC, emissive: 0x7A9DF0, emissiveIntensity: 0 });
  k.box(5, [L - 0.35, 1.9, -3.6], [L - 0.2, 2.5, -0.9], 0.6, 0.4, { mat: sign });

  /* ---- 6 snag, commission, hand over ---- */
  [[-1, 0.5, -4.4], [7.4, 0.5, -5.6], [-6, 0.5, -1.5]].forEach(function (p, i) {
    var pts = [];
    for (var a = 0; a <= 24; a++) pts.push([p[0] + 0.7 * Math.cos(a / 12 * Math.PI), p[1], p[2] + 0.7 * Math.sin(a / 12 * Math.PI)]);
    k.line(6, pts, 0.02 + i * 0.06, 0.15 + i * 0.06, { fade: 7 });
  });
  var lamp = k.material({ color: 0xF4F2EC, emissive: 0xffd88a, emissiveIntensity: 0 });
  var pool = k.material({ color: 0xffcf6e, emissive: 0xffcf6e, emissiveIntensity: 0.8, transparent: true, opacity: 0, depthWrite: false });
  k.seg(0.2, 0.6);
  [[0.4, -8.3], [0.4, -3.3], [-7.4, -2.8], [7, -7.4], [7.4, -2.4]].forEach(function (p, i) {
    k.box(6, [p[0] - 0.9, 2.45, p[1] - 0.3], [p[0] + 0.9, 2.55, p[1] + 0.3], i * 0.1, 0.3, { mat: lamp });
    k.member(6, [p[0], 2.55, p[1]], [p[0], C, p[1]], 0.03, 0.03, i * 0.1, 0.3);
    var g = new T.CircleGeometry(1.7, 32); g.rotateX(-Math.PI / 2);
    var m = new T.Mesh(g, pool); m.position.set(p[0], S + 0.09, p[1]); m.renderOrder = 2; k.scene.add(m);
  });
  k.fit = { tri: tri, lamp: lamp, lampMock: lampMock, sign: sign, pool: pool };
}

function tick(st, k) {
  var f = k.fit, s1 = st.stageP(1), s6 = st.stageP(6);
  if (s1 > 0.3) f.tri.forEach(function (q) { q.pivot.visible = false; });       // instrument packed away
  f.lampMock.emissiveIntensity = 1.3 * ease(clamp((s1 - 0.85) / 0.15));
  var on = ease(clamp((s6 - 0.6) / 0.3));
  f.lamp.emissiveIntensity = 1.3 * on;
  f.sign.emissiveIntensity = 0.7 * on;
  f.pool.opacity = 0.42 * on;
}

export function mount(fig, opts) {
  return stage(fig, opts, {
    stages: 7, draw: 0, build: build, tick: tick,
    shadow: [16, 14], wide: [32, 46],
    keys: [
      [0.00,  0, 1.0, -5, 1.00, 82, 50],
      [0.15,  0, 1.0, -5, 0.95, 86, 44],
      [0.24, -3.5, 1.2, -6, 0.82, 86, 34],
      [0.37,  1.5, 2.6, -5, 0.86, 84, 40],
      [0.50,  3, 2.4, -5, 0.86, 88, 34],
      [0.64,  0.5, 1.4, -5, 0.94, 95, 13],
      [0.77,  5, 1.3, -4, 0.64, 102, 12],
      [0.90,  0.4, 1.2, -5, 0.96, 93, 12],
      [1.00,  0.4, 1.2, -5, 0.96, 89, 12]
    ]
  });
}
