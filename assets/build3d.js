/* Current — homepage 3D build (2026-11, v3: an energy-facility campus)
   One scroll, seven stages, in the "How we work" band. A generic oil & gas
   base of the kind Current delivers: a crane workshop, a staff camp,
   utilities, and the site works that tie them together.
     0 inquiry    the site boundary and its zones, sketched in cobalt
     1 survey     the site grid sweeps across; pegs go in; a total station
     2 design     the whole campus draws itself as a blueprint
     3 civil      roads, service trenches, foundations and pads
     4 structure  workshop steel; camp blocks set in place
     5 MEP, utilities and envelope
     6 handover   fence, gatehouse, yard, lights on
   From stage 3 each piece of the blueprint solidifies into a matte white
   model, lit cobalt while it builds. The camera holds a wide aerial for the
   brief and the drawing, glides in to where the work is during the build,
   then pulls back for the finished site.

   Loaded on demand by site.js (isoScrub) only on capable devices. The
   isometric SVG stays underneath until the first frame is drawn, and comes
   back if WebGL is lost. Renders only when progress or size changes. */
import * as THREE from './vendor/three-r170.module.min.js';

var STAGES = 7, LEAD = 0.04, SPAN = (0.97 - LEAD) / STAGES;
var WHITE = 0xF4F2EC, COBALT = 0x7A9DF0, INK = 0x14183C, GHOST = 0xC3C8D2;

function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function ease(t) { return 1 - Math.pow(1 - t, 3); }
function smooth(t) { return t * t * (3 - 2 * t); }
function lerp(a, b, t) { return a + (b - a) * t; }

export function mount(fig, opts) {
  opts = opts || {};
  var small = Math.min(innerWidth, innerHeight) < 700;

  var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  var canvas = renderer.domElement;
  canvas.className = 'mg-3d';
  canvas.setAttribute('aria-hidden', 'true');
  fig.appendChild(canvas);

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(30, 1, 5, 1600);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x2a3166, 1.9));
  var sun = new THREE.DirectionalLight(0xfff6ea, 2.4);
  sun.position.set(90, 130, 70);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  var sc = sun.shadow.camera;
  sc.left = -105; sc.right = 105; sc.top = 85; sc.bottom = -85; sc.near = 40; sc.far = 330;
  sun.shadow.bias = -0.0008;
  sun.shadow.radius = 2;
  scene.add(sun);

  /* the site: 160 x 110 m, x east, z towards the viewer */
  var SX = 80, SZ = 55;
  var WK = { x0: -18, x1: 42, z0: -26, z1: 2, H: 9, rise: 3 };      // crane workshop, 60 x 28 m
  var WX = [-18, -8, 2, 12, 22, 32, 42], WZ = (WK.z0 + WK.z1) / 2, WW = (WK.z1 - WK.z0) / 2;
  var CAMP = { xs: [-68, -59, -50, -41], zs: [-38, -20] };
  var ROADZ = 9;

  var ground = new THREE.Mesh(new THREE.PlaneGeometry(420, 320),
    new THREE.ShadowMaterial({ opacity: 0.32, color: 0x05071a }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  /* ---------- 0 inquiry: boundary and zones, sketched ---------- */
  function loop(cx, cz, hx, hz, rot, n) {
    var pts = [], per = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz], [-hx, -hz]];
    for (var s = 0; s < 4; s++) {
      for (var i = 0; i < n; i++) {
        var t = i / n, a = per[s], b = per[s + 1];
        var x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t);
        pts.push(new THREE.Vector3(cx + x * Math.cos(rot) - z * Math.sin(rot), 0.1, cz + x * Math.sin(rot) + z * Math.cos(rot)));
      }
    }
    pts.push(pts[0].clone());
    return new THREE.BufferGeometry().setFromPoints(pts);
  }
  var sketchMat = new THREE.LineBasicMaterial({ color: COBALT, transparent: true, opacity: 1 });
  var zoneMat = new THREE.LineBasicMaterial({ color: COBALT, transparent: true, opacity: 0.8 });
  var sketches = [
    { l: loop(0, 0, SX + 0.6, SZ - 0.4, 0.004, 80), m: sketchMat, at: 0 },
    { l: loop(0, 0, SX - 0.5, SZ + 0.6, -0.003, 80), m: sketchMat, at: 0.1 },
    { l: loop(12, -12, 34, 18, 0.006, 40), m: zoneMat, at: 0.3 },     // workshop
    { l: loop(-52, -10, 24, 40, -0.006, 40), m: zoneMat, at: 0.4 },   // camp
    { l: loop(63, -20, 13, 30, 0.008, 40), m: zoneMat, at: 0.5 }      // utilities
  ].map(function (o) {
    var line = new THREE.Line(o.l, o.m); line.geometry.setDrawRange(0, 0); scene.add(line);
    o.line = line; return o;
  });
  var washMat = new THREE.MeshBasicMaterial({ color: COBALT, transparent: true, opacity: 0, depthWrite: false });
  [[12, -12, 68, 36], [-52, -10, 48, 80], [63, -20, 26, 60]].forEach(function (z) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(z[2], z[3]), washMat);
    m.rotation.x = -Math.PI / 2; m.position.set(z[0], 0.05, z[1]); scene.add(m);
  });
  /* the brief's two site dimensions, with their figures */
  var dimMat = new THREE.LineBasicMaterial({ color: COBALT, transparent: true, opacity: 0 });
  var dz = SZ + 9, dx = SX + 9, tk = 2, y0 = 0.1;
  var dv = [
    -SX, y0, dz, SX, y0, dz,  -SX, y0, dz - tk, -SX, y0, dz + tk,  SX, y0, dz - tk, SX, y0, dz + tk,
    -SX, y0, SZ + 2, -SX, y0, dz + 1,  SX, y0, SZ + 2, SX, y0, dz + 1,
    dx, y0, -SZ, dx, y0, SZ,  dx - tk, y0, -SZ, dx + tk, y0, -SZ,  dx - tk, y0, SZ, dx + tk, y0, SZ,
    SX + 2, y0, -SZ, dx + 1, y0, -SZ,  SX + 2, y0, SZ, dx + 1, y0, SZ];
  var dimGeo = new THREE.BufferGeometry();
  dimGeo.setAttribute('position', new THREE.Float32BufferAttribute(dv, 3));
  scene.add(new THREE.LineSegments(dimGeo, dimMat));
  function label(text, x, z, rot) {
    var c = document.createElement('canvas'), ctx = c.getContext('2d');
    c.width = 256; c.height = 96;
    ctx.font = '700 56px Manrope, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#7A9DF0'; ctx.fillText(text, 128, 50);
    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    var m = new THREE.Mesh(new THREE.PlaneGeometry(24, 9),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false }));
    m.rotation.set(-Math.PI / 2, 0, rot); m.position.set(x, 0.12, z);
    scene.add(m); return m;
  }
  var labels = [label('160 m', 0, dz + 6, 0), label('110 m', dx + 6, 0, Math.PI / 2)];

  /* ---------- 1 survey: grid sweep, pegs, a total station ---------- */
  var grid = new THREE.GridHelper(200, 20, COBALT, COBALT);
  grid.material.transparent = true; grid.material.opacity = 0.2; grid.material.depthWrite = false;
  grid.geometry.translate(100, 0, 0);
  grid.position.set(-100, 0.03, 0);
  grid.scale.x = 0.0001; grid.visible = false;
  scene.add(grid);

  var pegMat = new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.7 });
  var capMat = new THREE.MeshStandardMaterial({ color: COBALT, emissive: COBALT, emissiveIntensity: 0.5 });
  var pegGeo = new THREE.CylinderGeometry(0.35, 0.35, 3, 8); pegGeo.translate(0, 1.5, 0);
  var capGeo = new THREE.BoxGeometry(1.1, 0.6, 1.1); capGeo.translate(0, 2.9, 0);
  var pegSpots = [];
  WX.forEach(function (x) { pegSpots.push([x, WK.z0], [x, WK.z1]); });
  CAMP.xs.forEach(function (x) { CAMP.zs.forEach(function (z) { pegSpots.push([x, z]); }); });
  pegSpots.push([58, -34], [70, -34], [58, -6], [70, -6], [-50, 22]);
  var pegs = pegSpots.map(function (s, i) {
    var g = new THREE.Group(); g.position.set(s[0], 0, s[1]);
    var a = new THREE.Mesh(pegGeo, pegMat), b = new THREE.Mesh(capGeo, capMat);
    a.castShadow = true; g.add(a, b); g.visible = false; scene.add(g);
    return { g: g, at: 0.25 + 0.5 * i / pegSpots.length };
  });
  var station = new THREE.Group(); station.position.set(34, 0, 40);
  var legGeo = new THREE.CylinderGeometry(0.2, 0.2, 5, 6); legGeo.translate(0, 2.5, 0);
  [0, 2.1, 4.2].forEach(function (a) {
    var leg = new THREE.Mesh(legGeo, pegMat);
    leg.position.set(Math.cos(a) * 1.6, 0, Math.sin(a) * 1.6);
    leg.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3);
    leg.castShadow = true; station.add(leg);
  });
  var head = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.8, 1.2), capMat); head.position.y = 5.6; station.add(head);
  station.visible = false; scene.add(station);

  /* ---------- 2 design, then 3-6 the build ---------- */
  var mats = [];
  for (var k = 0; k < STAGES; k++) {
    mats.push({
      ghost: new THREE.LineBasicMaterial({ color: GHOST, transparent: true, opacity: 0.5, depthWrite: false }),
      solid: new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.86, metalness: 0,
        emissive: COBALT, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
      edge: new THREE.LineBasicMaterial({ color: COBALT, transparent: true, opacity: 0 })
    });
  }
  var lampMat = new THREE.MeshStandardMaterial({ color: WHITE, emissive: 0xfff3d6, emissiveIntensity: 0 });
  var parts = [];
  var Y = new THREE.Vector3(0, 1, 0);
  var seg = [0, 1];

  function addPart(stage, geo, pos, quat, delay, dur, mat) {
    var pivot = new THREE.Group();
    pivot.position.copy(pos); if (quat) pivot.quaternion.copy(quat);
    var m = mats[stage];
    var mesh = new THREE.Mesh(geo, mat || m.solid);
    mesh.castShadow = true; mesh.receiveShadow = true;
    var eg = new THREE.EdgesGeometry(geo, 30);
    pivot.add(mesh, new THREE.LineSegments(eg, m.edge));
    var ghost = new THREE.LineSegments(eg, m.ghost);
    ghost.position.copy(pivot.position); ghost.quaternion.copy(pivot.quaternion);
    ghost.visible = false; pivot.visible = false;
    scene.add(pivot, ghost);
    var span = seg[1] - seg[0];
    parts.push({ stage: stage, pivot: pivot, ghost: ghost,
      delay: seg[0] + (delay || 0) * span, dur: (dur || 0.5) * span });
  }
  /* a piece growing from `from` towards `to`; w along world x, d along world z */
  function member(stage, from, to, w, d, delay, dur, shape, mat) {
    var a = new THREE.Vector3().fromArray(from), b = new THREE.Vector3().fromArray(to);
    var dir = b.clone().sub(a), len = dir.length();
    var geo = shape === 'cyl'
      ? new THREE.CylinderGeometry(w / 2, w / 2, len, 16)
      : new THREE.BoxGeometry(w, len, d);
    geo.translate(0, len / 2, 0);
    addPart(stage, geo, a, new THREE.Quaternion().setFromUnitVectors(Y, dir.normalize()), delay, dur, mat);
  }
  /* a block standing on the ground (or on y0), rising from below */
  function block(stage, cx, cz, sx, sy, sz, delay, dur, y0) {
    member(stage, [cx, y0 || 0, cz], [cx, (y0 || 0) + sy, cz], sx, sz, delay, dur);
  }

  /* 3  civil: roads, service trenches, then foundations and pads.
     Flat pieces (roads, trenches) lie along the ground: they grow lengthwise. */
  function flat(stage, x0, z0, x1, z1, wid, th, delay, dur) {
    var len = Math.hypot(x1 - x0, z1 - z0);
    var geo = new THREE.BoxGeometry(wid, th, len); geo.translate(0, th / 2, len / 2);
    var q = new THREE.Quaternion().setFromAxisAngle(Y, Math.atan2(x1 - x0, z1 - z0));
    addPart(stage, geo, new THREE.Vector3(x0, 0, z0), q, delay, dur);
    parts[parts.length - 1].flat = true;
  }
  seg = [0, 0.45];
  flat(3, 0, SZ - 1, 0, ROADZ + 4, 8, 0.25, 0, 0.5);                    // road in from the gate
  flat(3, -SX + 4, ROADZ, SX - 4, ROADZ, 8, 0.25, 0.25, 0.75);           // spine road
  seg = [0.12, 0.6];
  flat(3, 60, -6, 43, -6, 1.4, 0.15, 0, 0.45);                           // trenches: utilities to workshop
  flat(3, 58, ROADZ + 6, -50, ROADZ + 6, 1.4, 0.15, 0.2, 0.7);           // along the road to the camp
  flat(3, -45.5, ROADZ + 6, -45.5, -13, 1.4, 0.15, 0.8, 0.2);           // and up between the camp blocks
  seg = [0.35, 0.85];
  WX.forEach(function (x, i) {
    [WK.z0, WK.z1].forEach(function (z, j) { block(3, x, z, 2.4, 1, 2.4, i * 0.05 + j * 0.02, 0.3); });
  });
  block(3, (WK.x0 + WK.x1) / 2, WZ, WK.x1 - WK.x0 + 3, 0.5, WK.z1 - WK.z0 + 3, 0.45, 0.5);
  seg = [0.45, 0.95];
  CAMP.xs.forEach(function (x, i) {
    CAMP.zs.forEach(function (z, j) { block(3, x, z, 6.5, 0.4, 16, i * 0.08 + j * 0.04, 0.4); });
  });
  block(3, -50, 22, 26, 0.4, 14, 0.4, 0.4);
  block(3, 64, -22.5, 22, 0.4, 55, 0.5, 0.4);

  /* 4  structure: the workshop's steel, then the camp set in place */
  seg = [0, 0.72];
  var H = WK.H, R = H + WK.rise, P = 1;
  WX.forEach(function (x, i) {
    [WK.z0, WK.z1].forEach(function (z) {
      member(4, [x, P, z], [x, H, z], 0.6, 0.9, i * 0.04, 0.32);
      member(4, [x, H, z], [x, R, WZ], 0.5, 0.5, 0.25 + i * 0.04, 0.28);
    });
  });
  [WK.z0, WK.z1].forEach(function (z) {
    member(4, [WK.x0, H, z], [WK.x1, H, z], 0.45, 0.45, 0.5, 0.3);
    var zi = z + (z < WZ ? 0.9 : -0.9);
    member(4, [WK.x0, 6.6, zi], [WK.x1, 6.6, zi], 0.55, 0.7, 0.55, 0.3);       // crane rails
  });
  member(4, [WK.x0, R, WZ], [WK.x1, R, WZ], 0.45, 0.45, 0.52, 0.3);
  [0.33, 0.66].forEach(function (f, i) {
    [-1, 1].forEach(function (s) {
      member(4, [WK.x0, H + WK.rise * f, WZ + s * WW * (1 - f)], [WK.x1, H + WK.rise * f, WZ + s * WW * (1 - f)], 0.22, 0.22, 0.6 + i * 0.06, 0.3);
    });
  });
  [WK.x0, WK.x1 - 10].forEach(function (x0) {
    [WK.z0, WK.z1].forEach(function (z) {
      member(4, [x0, P, z], [x0 + 10, H, z], 0.14, 0.14, 0.72, 0.25);
      member(4, [x0 + 10, P, z], [x0, H, z], 0.14, 0.14, 0.76, 0.25);
    });
  });
  block(4, -3, WZ, 29.4, 0.4, 27, 0.8, 0.2, 4.2);                                // the labs' upper floor
  seg = [0.5, 1];
  CAMP.xs.forEach(function (x, i) {
    CAMP.zs.forEach(function (z, j) { block(4, x, z, 5.5, 3.2, 14.5, i * 0.1 + j * 0.05, 0.35, 0.4); });
  });
  block(4, -50, 22, 24, 4.6, 12, 0.55, 0.4, 0.4);                                 // dining and kitchen

  /* 5  MEP and utilities, then the envelope */
  seg = [0, 0.45];
  member(5, [64, 0.4, -32], [64, 8.4, -32], 8, 8, 0, 0.4, 'cyl');                  // water tanks
  member(5, [64, 0.4, -21], [64, 8.4, -21], 8, 8, 0.1, 0.4, 'cyl');
  block(5, 58.5, -8, 7, 3.4, 9, 0.25, 0.35, 0.4);                                 // water treatment
  block(5, 69.5, -8, 7, 3.4, 9, 0.3, 0.35, 0.4);                                  // sewage treatment
  member(5, [64, 0.4, 0.5], [64, 2.6, 0.5], 7, 7, 0.35, 0.35, 'cyl');                  // clarifier
  [-46, -41].forEach(function (z, i) { block(5, 64, z, 9, 2.8, 2.6, 0.45 + i * 0.08, 0.3, 0.4); }); // generators
  member(5, [WK.x0 + 2, 7.8, WK.z0 + 4], [WK.x1 - 2, 7.8, WK.z0 + 4], 0.2, 1, 0.2, 0.5);           // cable tray
  member(5, [WK.x0 + 2, 8.1, WZ + 4], [WK.x1 - 2, 8.1, WZ + 4], 1.1, 1.1, 0.3, 0.5, 'cyl');       // duct
  seg = [0.42, 1];
  for (var b = 0; b < WX.length - 1; b++) {
    var cx = WX[b] + 5;
    [WK.z0 - 0.15, WK.z1 + 0.15].forEach(function (z) {
      member(5, [cx, P, z], [cx, H, z], 9.94, 0.2, b * 0.05, 0.3);
    });
    [-1, 1].forEach(function (s) {
      member(5, [cx, H + 0.15, WZ + s * (WW + 0.35)], [cx, R + 0.15, WZ], 10.1, 0.2, 0.4 + b * 0.05, 0.3);
    });
  }
  [WK.x0 - 0.15, WK.x1 + 0.15].forEach(function (x, i) {
    member(5, [x, P, WZ], [x, H, WZ], 0.2, WK.z1 - WK.z0 + 0.3, 0.3 + i * 0.05, 0.3);
    var tri = new THREE.Shape([new THREE.Vector2(-WW - 0.3, 0), new THREE.Vector2(WW + 0.3, 0), new THREE.Vector2(0, WK.rise)]);
    var g = new THREE.ExtrudeGeometry(tri, { depth: 0.2, bevelEnabled: false });
    g.rotateY(Math.PI / 2); g.translate(-0.1, 0, 0);
    addPart(5, g, new THREE.Vector3(x, H, WZ), null, 0.6, 0.3);
  });

  /* 6  handover: doors, yard, gatehouse, the fence, the lights */
  seg = [0, 1];
  [-3, 27].forEach(function (x, i) { member(6, [x, 7.4, WK.z1 + 0.5], [x, P, WK.z1 + 0.5], 7, 0.14, i * 0.06, 0.3); });
  block(6, 12, WK.z1 + 2.5, 50, 0.2, 3, 0, 0.3);                                  // apron to the road
  block(6, 45, 31, 50, 0.2, 26, 0.15, 0.35);                                      // laydown yard
  block(6, -40, 42, 34, 0.2, 14, 0.18, 0.35);                                     // parking
  block(6, 9, 49, 7, 3.6, 5, 0.25, 0.3);                                          // gatehouse
  var fence = [[[-SX, SZ], [-5, SZ]], [[5, SZ], [SX, SZ]], [[SX, SZ], [SX, -SZ]], [[SX, -SZ], [-SX, -SZ]], [[-SX, -SZ], [-SX, SZ]]];
  /* the fence: see-through mesh panels under a solid top rail */
  var meshMat = new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.9, transparent: true, opacity: 0.22, depthWrite: false });
  fence.forEach(function (f, i) {
    var a = f[0], c = f[1], along = a[1] === c[1];
    var mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2;
    var fx = along ? Math.abs(c[0] - a[0]) : 0.3, fz = along ? 0.3 : Math.abs(c[1] - a[1]);
    member(6, [mx, 0, mz], [mx, 2.6, mz], fx, fz, 0.2 + i * 0.06, 0.3, null, meshMat);
    parts[parts.length - 1].pivot.children[0].castShadow = false;
    member(6, [mx, 2.6, mz], [mx, 3, mz], fx, fz, 0.24 + i * 0.06, 0.3);
  });
  var poles = [];
  for (var px = -60; px <= 60; px += 24) poles.push([px, ROADZ - 5.5]);
  [26, 42].forEach(function (z) { poles.push([5.5, z]); });
  poles.forEach(function (q, i) {
    member(6, [q[0], 0, q[1]], [q[0], 8, q[1]], 0.3, 0.3, 0.5 + i * 0.03, 0.2);
    member(6, [q[0], 8, q[1]], [q[0], 8.6, q[1]], 1.4, 0.7, 0.6 + i * 0.03, 0.15, null, lampMat);
  });

  /* the blueprint draws in build order */
  parts.forEach(function (q, i) { q.order = i / parts.length; });

  /* ---------- camera path ---------- */
  /* [progress, target x, y, z, distance (x the wide shot), azimuth, elevation] */
  var KEYS = [
    /* stages start at LEAD + s * SPAN: 0.04 0.173 0.306 0.439 0.572 0.705 0.837 */
    [0.00,   0, 0,   4, 1.00, 78, 64],   // brief: from above
    [0.17,   0, 0,   4, 1.00, 74, 60],   // survey
    [0.32,   0, 2,   0, 0.98, 68, 46],   // design: the drawing tilts up
    [0.47,  -4, 0,  -2, 0.80, 62, 38],   // civil: roads and pads
    [0.60,   6, 4, -12, 0.55, 56, 32],   // steel: the workshop frames
    [0.675, -36, 3, -14, 0.58, 66, 32],  // the camp blocks go in
    [0.74,  50, 4, -18, 0.58, 40, 32],   // utilities plant
    [0.81,  12, 4, -12, 0.62, 52, 30],   // cladding on the workshop
    [0.91,   2, 3,   2, 0.84, 58, 30],   // handover: the whole site
    [1.00,   2, 3,   2, 0.84, 60, 29]
  ];
  function camAt(p) {
    var i = 0;
    while (i < KEYS.length - 2 && p > KEYS[i + 1][0]) i++;
    var a = KEYS[i], b = KEYS[i + 1], t = smooth(clamp((p - a[0]) / (b[0] - a[0])));
    var o = [];
    for (var j = 1; j < 7; j++) o.push(lerp(a[j], b[j], t));
    return o;
  }

  var target = new THREE.Vector3(), w = 0, h = 0, p = 0, raf = 0, alive = true, lost = false;
  function stageP(s) { return clamp((p - LEAD - s * SPAN) / SPAN); }

  function frame() {
    raf = 0;
    if (!alive || lost || !w || !h) return;
    var aspect = w / h, c = camAt(p);
    var wide = Math.max(350, 430 / aspect);
    var az = THREE.MathUtils.degToRad(c[4]), el = THREE.MathUtils.degToRad(c[5]), dist = wide * c[3];
    target.set(c[0], c[1], c[2]);
    camera.aspect = aspect;
    camera.position.set(
      target.x + dist * Math.cos(el) * Math.cos(az),
      target.y + dist * Math.sin(el),
      target.z + dist * Math.cos(el) * Math.sin(az));
    camera.lookAt(target);
    camera.updateProjectionMatrix();

    var s0 = stageP(0), s1 = stageP(1), s2 = stageP(2), s3 = stageP(3), s6 = stageP(6);
    var active = Math.min(STAGES - 1, Math.max(0, Math.floor((p - LEAD) / SPAN)));

    /* inquiry */
    sketches.forEach(function (o) {
      var n = o.line.geometry.attributes.position.count;
      o.line.geometry.setDrawRange(0, Math.ceil(n * ease(clamp((s0 - o.at) / 0.45))));
    });
    sketchMat.opacity = lerp(1, 0.35, ease(s2)) * (1 - ease(s6));
    zoneMat.opacity = 0.8 * (1 - ease(s2));
    washMat.opacity = 0.14 * ease(clamp((s0 - 0.5) / 0.4)) * (1 - ease(s2));
    dimMat.opacity = ease(clamp((s0 - 0.55) / 0.35)) * lerp(1, 0.35, ease(s2)) * (1 - ease(s3));
    labels.forEach(function (l) { l.material.opacity = dimMat.opacity; });

    /* survey */
    grid.visible = s1 > 0;
    grid.scale.x = Math.max(0.0001, ease(clamp(s1 / 0.5)));
    grid.material.opacity = lerp(0.24, 0.1, ease(s2)) * (1 - ease(s6));
    pegs.forEach(function (pg) {
      var g = ease(clamp((s1 - pg.at) / 0.2));
      pg.g.visible = g > 0.001 && s3 < 0.4;
      pg.g.scale.set(1, Math.max(g, 0.001), 1);
    });
    station.visible = s1 > 0.15 && s3 < 0.4;
    station.scale.setScalar(Math.max(0.001, ease(clamp((s1 - 0.15) / 0.25))));

    /* design, then build */
    for (var s = 3; s < STAGES; s++) {
      var sp = stageP(s), m = mats[s];
      var lit = s === active && sp > 0 && sp < 1;
      m.ghost.opacity = lerp(0.5, 0.25, ease(s3)) * (1 - ease(sp));
      m.edge.color.setHex(lit ? COBALT : INK);
      m.edge.opacity = sp <= 0 ? 0 : lit ? 0.95 : 0.22;
      m.solid.emissiveIntensity = lit ? 0.2 : 0;
    }
    lampMat.emissiveIntensity = 1.2 * ease(clamp((s6 - 0.8) / 0.2));
    for (var i = 0; i < parts.length; i++) {
      var q = parts[i], spq = stageP(q.stage);
      q.ghost.visible = s2 > 0 && s2 * 0.92 >= q.order && spq < 1;
      var g = ease(clamp((spq - q.delay) / q.dur));
      q.pivot.visible = g > 0.001;
      if (q.flat) q.pivot.scale.set(1, 1, Math.max(g, 0.001));
      else q.pivot.scale.set(1, Math.max(g, 0.001), 1);
    }
    renderer.render(scene, camera);
    if (!fig.classList.contains('mg-3d-ready')) {
      fig.classList.add('mg-3d-ready');
      if (opts.onReady) opts.onReady();
    }
  }
  function draw() { if (!raf) raf = requestAnimationFrame(frame); }

  function size() {
    var r = fig.getBoundingClientRect();
    var nw = Math.round(r.width), nh = Math.round(r.height);
    if (nw === w && nh === h) return;
    w = nw; h = nh;
    renderer.setSize(w, h, false);
    draw();
  }
  var ro = 'ResizeObserver' in window ? new ResizeObserver(size) : null;
  if (ro) ro.observe(fig); else addEventListener('resize', size);
  size();

  canvas.addEventListener('webglcontextlost', function (e) {
    e.preventDefault();
    lost = true;
    fig.classList.remove('mg-3d-ready');
    if (opts.onLost) opts.onLost();
  });

  function dispose() {
    alive = false;
    if (ro) ro.disconnect();
    scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
    mats.forEach(function (m) { m.ghost.dispose(); m.solid.dispose(); m.edge.dispose(); });
    renderer.dispose();
  }
  addEventListener('pagehide', function (e) { if (!e.persisted) dispose(); });

  return {
    set: function (v) { if (v !== p) { p = v; draw(); } },
    dispose: dispose,
    /* for performance checks: draw calls of the last frame */
    stats: function () { return renderer.info.render; }
  };
}
