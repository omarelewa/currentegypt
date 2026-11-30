/* Current — homepage 3D build (2026-11, v2: from the inquiry)
   The whole job as one scroll, seven stages, in the "How we work" band:
     0 inquiry   a bare plot; the brief is sketched on it in cobalt
     1 survey    the site grid sweeps across, pegs go in, a total station
     2 design    the building draws itself as a blueprint wireframe
     3 civil     footings and slab        4 steel   frames, purlins, rails
     5 MEP + envelope                      6 handover
   From stage 3 each piece of the blueprint solidifies into a matte white
   model, its lines lit cobalt while it builds. The camera starts high over
   the plot and comes down to a three-quarter view as building begins.

   Loaded on demand by site.js (isoScrub) only on capable devices. The
   isometric SVG stays underneath until the first frame is drawn, and comes
   back if WebGL is lost. Renders only when progress or size changes. */
import * as THREE from './vendor/three-r170.module.min.js';

var STAGES = 7, LEAD = 0.04, SPAN = (0.97 - LEAD) / STAGES;
var WHITE = 0xF4F2EC, COBALT = 0x7A9DF0, INK = 0x14183C, GHOST = 0xC3C8D2;

function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function ease(t) { return 1 - Math.pow(1 - t, 3); }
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
  var camera = new THREE.PerspectiveCamera(30, 1, 1, 400);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x2a3166, 1.9));
  var sun = new THREE.DirectionalLight(0xfff6ea, 2.4);
  sun.position.set(22, 34, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 512 : 1024, small ? 512 : 1024);
  var sc = sun.shadow.camera;
  sc.left = -28; sc.right = 28; sc.top = 24; sc.bottom = -24; sc.near = 10; sc.far = 90;
  sun.shadow.bias = -0.0006;
  sun.shadow.radius = 3;
  scene.add(sun);

  var L = 15, W = 8, H = 7, R = H + 2.3, P = 0.7;
  var xs = [-15, -9, -3, 3, 9, 15];

  /* ---------- the plot (always there) ---------- */
  var ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 70),
    new THREE.ShadowMaterial({ opacity: 0.32, color: 0x05071a }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  var plotMat = new THREE.LineDashedMaterial({ color: GHOST, dashSize: 0.8, gapSize: 0.6, transparent: true, opacity: 0 });
  var plot = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(44, 30)), plotMat);
  plot.rotation.x = -Math.PI / 2; plot.position.y = 0.02;
  plot.computeLineDistances();
  scene.add(plot);

  /* ---------- 0 inquiry: the brief, sketched ---------- */
  function loop(hx, hz, rot, n) {
    var pts = [], per = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz], [-hx, -hz]];
    for (var s = 0; s < 4; s++) {
      for (var i = 0; i < n; i++) {
        var t = i / n, a = per[s], b = per[s + 1];
        var x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t);
        pts.push(new THREE.Vector3(x * Math.cos(rot) - z * Math.sin(rot), 0.05, x * Math.sin(rot) + z * Math.cos(rot)));
      }
    }
    pts.push(pts[0].clone());
    return new THREE.BufferGeometry().setFromPoints(pts);
  }
  var sketchMat = new THREE.LineBasicMaterial({ color: COBALT, transparent: true, opacity: 0.95 });
  var sketches = [loop(L + 0.4, W - 0.25, 0.008, 60), loop(L - 0.3, W + 0.35, -0.006, 60)].map(function (g) {
    var l = new THREE.Line(g, sketchMat); l.geometry.setDrawRange(0, 0); scene.add(l); return l;
  });
  /* a light wash inside the sketch, so the footprint reads at a glance */
  var washMat = new THREE.MeshBasicMaterial({ color: COBALT, transparent: true, opacity: 0, depthWrite: false });
  var wash = new THREE.Mesh(new THREE.PlaneGeometry(2 * L, 2 * W), washMat);
  wash.rotation.x = -Math.PI / 2; wash.position.y = 0.03; scene.add(wash);
  /* the brief's two key dimensions, as drawn dimension lines with ticks */
  var dimMat = new THREE.LineBasicMaterial({ color: COBALT, transparent: true, opacity: 0 });
  var dz = W + 3.4, dx = L + 3.4, tk = 0.7, dv = [
    -L, 0.05, dz, L, 0.05, dz,  -L, 0.05, dz - tk, -L, 0.05, dz + tk,  L, 0.05, dz - tk, L, 0.05, dz + tk,
    -L, 0.05, W + 0.6, -L, 0.05, dz + 0.3,  L, 0.05, W + 0.6, L, 0.05, dz + 0.3,
    dx, 0.05, -W, dx, 0.05, W,  dx - tk, 0.05, -W, dx + tk, 0.05, -W,  dx - tk, 0.05, W, dx + tk, 0.05, W,
    L + 0.6, 0.05, -W, dx + 0.3, 0.05, -W,  L + 0.6, 0.05, W, dx + 0.3, 0.05, W];
  /* the brief's figures on those lines: numbers and metres read the same
     in both languages, so they can live in the scene */
  function label(text, x, z, rot) {
    var c = document.createElement('canvas'), ctx = c.getContext('2d');
    c.width = 256; c.height = 96;
    ctx.font = '700 56px Manrope, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#7A9DF0'; ctx.fillText(text, 128, 50);
    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    var m = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 2.025),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false }));
    m.rotation.set(-Math.PI / 2, 0, rot); m.position.set(x, 0.06, z);
    scene.add(m); return m;
  }
  var labels = [label('30 m', 0, dz + 1.7, 0), label('16 m', dx + 1.7, 0, Math.PI / 2)];
  var dimGeo = new THREE.BufferGeometry();
  dimGeo.setAttribute('position', new THREE.Float32BufferAttribute(dv, 3));
  scene.add(new THREE.LineSegments(dimGeo, dimMat));

  /* ---------- 1 survey: grid sweep, pegs, a total station ---------- */
  var grid = new THREE.GridHelper(56, 28, COBALT, COBALT);
  grid.material.transparent = true; grid.material.opacity = 0.14; grid.material.depthWrite = false;
  grid.position.set(-28, 0.01, 0);
  grid.geometry.translate(28, 0, 0);     // sweep from the west edge
  grid.scale.x = 0.0001; grid.visible = false;
  scene.add(grid);

  var pegMat = new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.7 });
  var capMat = new THREE.MeshStandardMaterial({ color: COBALT, emissive: COBALT, emissiveIntensity: 0.5 });
  var pegGeo = new THREE.CylinderGeometry(0.11, 0.11, 1.3, 8); pegGeo.translate(0, 0.65, 0);
  var capGeo = new THREE.BoxGeometry(0.34, 0.2, 0.34); capGeo.translate(0, 1.2, 0);
  var pegs = [];
  xs.forEach(function (x, i) {
    [-W, W].forEach(function (z, j) {
      var g = new THREE.Group(); g.position.set(x, 0, z);
      var a = new THREE.Mesh(pegGeo, pegMat), b = new THREE.Mesh(capGeo, capMat);
      a.castShadow = true; g.add(a, b); g.visible = false; scene.add(g);
      pegs.push({ g: g, at: 0.3 + (i * 2 + j) * 0.04 });
    });
  });
  var station = new THREE.Group(); station.position.set(L + 6, 0, W + 6);
  var legGeo = new THREE.CylinderGeometry(0.06, 0.06, 1.75, 6); legGeo.translate(0, 0.87, 0);
  [0, 2.1, 4.2].forEach(function (a) {
    var leg = new THREE.Mesh(legGeo, pegMat);
    leg.position.set(Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55);
    leg.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3);
    leg.castShadow = true; station.add(leg);
  });
  var head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.4), capMat); head.position.y = 1.95; station.add(head);
  station.visible = false; scene.add(station);

  /* ---------- 2 design, then 3-6 the build ---------- */
  var mats = [];
  for (var k = 0; k < STAGES; k++) {
    mats.push({
      ghost: new THREE.LineBasicMaterial({ color: GHOST, transparent: true, opacity: 0.3, depthWrite: false }),
      solid: new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.86, metalness: 0,
        emissive: COBALT, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
      edge: new THREE.LineBasicMaterial({ color: COBALT, transparent: true, opacity: 0 })
    });
  }
  var parts = [];   // { stage, pivot, ghost, delay, dur }
  var Y = new THREE.Vector3(0, 1, 0);
  var seg = [0, 1]; // the slice of its stage a group of pieces builds in

  function addPart(stage, geo, pos, quat, delay, dur) {
    var pivot = new THREE.Group();
    pivot.position.copy(pos); if (quat) pivot.quaternion.copy(quat);
    var m = mats[stage];
    var mesh = new THREE.Mesh(geo, m.solid);
    mesh.castShadow = true; mesh.receiveShadow = true;
    var eg = new THREE.EdgesGeometry(geo, 30);
    pivot.add(mesh, new THREE.LineSegments(eg, m.edge));
    /* the blueprint is the same outline at full size, outside the growing pivot */
    var ghost = new THREE.LineSegments(eg, m.ghost);
    ghost.position.copy(pivot.position); ghost.quaternion.copy(pivot.quaternion);
    ghost.visible = false; pivot.visible = false;
    scene.add(pivot, ghost);
    var span = seg[1] - seg[0];
    parts.push({ stage: stage, pivot: pivot, ghost: ghost,
      delay: seg[0] + (delay || 0) * span, dur: (dur || 0.5) * span });
  }

  /* One structural piece, growing from `from` towards `to`. w runs along
     world x and d along world z for vertical pieces (and stays sensible in
     the y-z plane, since that rotation keeps local x on world x). */
  function member(stage, from, to, w, d, delay, dur, shape) {
    var a = new THREE.Vector3().fromArray(from), b = new THREE.Vector3().fromArray(to);
    var dir = b.clone().sub(a), len = dir.length();
    var geo = shape === 'cyl'
      ? new THREE.CylinderGeometry(w / 2, w / 2, len, 12)
      : new THREE.BoxGeometry(w, len, d);
    geo.translate(0, len / 2, 0);
    addPart(stage, geo, a, new THREE.Quaternion().setFromUnitVectors(Y, dir.normalize()), delay, dur);
  }

  /* 3  civil: footings, then the slab */
  xs.forEach(function (x, i) {
    [-W, W].forEach(function (z, j) {
      member(3, [x, 0, z], [x, P, z], 1.5, 1.5, i * 0.05 + j * 0.02, 0.3);
    });
  });
  member(3, [0, 0, 0], [0, 0.32, 0], 2 * L + 2, 2 * W + 2, 0.42, 0.45);

  /* 4  steel: columns, rafters, eave and ridge beams, purlins, crane rails,
        X-bracing in the end bays */
  xs.forEach(function (x, i) {
    [-W, W].forEach(function (z) {
      member(4, [x, P, z], [x, H, z], 0.42, 0.62, i * 0.05, 0.32);
      member(4, [x, H, z], [x, R, 0], 0.36, 0.36, 0.22 + i * 0.05, 0.28);
    });
  });
  [-W, W].forEach(function (z) {
    member(4, [-L, H, z], [L, H, z], 0.32, 0.32, 0.5, 0.3);
    member(4, [-L, 5.1, z * 0.93], [L, 5.1, z * 0.93], 0.4, 0.5, 0.55, 0.3);
  });
  member(4, [-L, R, 0], [L, R, 0], 0.32, 0.32, 0.52, 0.3);
  [0.33, 0.66].forEach(function (f, i) {
    [-1, 1].forEach(function (s) {
      member(4, [-L, H + 2.3 * f, s * W * (1 - f)], [L, H + 2.3 * f, s * W * (1 - f)], 0.16, 0.16, 0.6 + i * 0.06, 0.3);
    });
  });
  [-L, 9].forEach(function (x0) {
    [-W, W].forEach(function (z) {
      member(4, [x0, P, z], [x0 + 6, H, z], 0.1, 0.1, 0.72, 0.25);
      member(4, [x0 + 6, P, z], [x0, H, z], 0.1, 0.1, 0.76, 0.25);
    });
  });

  /* 5a MEP, first half of the stage: tray, duct, fire main, boards, lights */
  seg = [0, 0.5];
  member(5, [-L + 1, 6.1, -5.5], [L - 1, 6.1, -5.5], 0.14, 0.7, 0, 0.45);
  member(5, [-L + 1, 6.3, 3], [L - 1, 6.3, 3], 0.8, 0.8, 0.12, 0.45, 'cyl');
  member(5, [-L + 1, 4.4, W - 0.7], [L - 1, 4.4, W - 0.7], 0.3, 0.3, 0.24, 0.45, 'cyl');
  [-12, -10.4, -8.8].forEach(function (x, i) {
    member(5, [x, 0.32, -W + 0.8], [x, 2.5, -W + 0.8], 1.3, 0.6, 0.3 + i * 0.05, 0.25);
    member(5, [x, 2.5, -W + 0.8], [x, 6.1, -5.5], 0.12, 0.12, 0.42 + i * 0.05, 0.25);
  });
  xs.slice(0, 5).forEach(function (x, i) {
    [-2, 2].forEach(function (z) {
      member(5, [x + 3, 6.9, z], [x + 3, 6.55, z], 0.9, 0.5, 0.5 + i * 0.05, 0.2);
    });
  });

  /* 5b envelope, second half: wall panels bay by bay, gables, roof sheets */
  seg = [0.45, 1];
  for (var b = 0; b < 5; b++) {
    var cx = xs[b] + 3;
    [-W - 0.1, W + 0.1].forEach(function (z) {
      member(5, [cx, P, z], [cx, H, z], 5.96, 0.14, b * 0.06, 0.3);
    });
    [-1, 1].forEach(function (s) {
      member(5, [cx, H + 0.1, s * (W + 0.25)], [cx, R + 0.1, 0], 6.1, 0.14, 0.42 + b * 0.06, 0.3);
    });
  }
  member(5, [-L - 0.1, P, 0], [-L - 0.1, H, 0], 0.14, 2 * W + 0.2, 0.3, 0.3);
  member(5, [L + 0.1, P, -5.4], [L + 0.1, H, -5.4], 0.14, 5.4, 0.3, 0.3);
  member(5, [L + 0.1, P, 5.4], [L + 0.1, H, 5.4], 0.14, 5.4, 0.3, 0.3);
  member(5, [L + 0.1, 5.6, 0], [L + 0.1, H, 0], 0.14, 5.4, 0.36, 0.25);
  var tri = new THREE.Shape([new THREE.Vector2(-W - 0.2, 0), new THREE.Vector2(W + 0.2, 0), new THREE.Vector2(0, 2.3)]);
  [-L - 0.1, L + 0.1].forEach(function (x) {
    var g = new THREE.ExtrudeGeometry(tri, { depth: 0.14, bevelEnabled: false });
    g.rotateY(Math.PI / 2); g.translate(-0.07, 0, 0);
    addPart(5, g, new THREE.Vector3(x, H, 0), null, 0.62, 0.3);
  });
  seg = [0, 1];

  /* 6  handover: roller door, apron, kerbs, the yard */
  member(6, [L + 0.3, 5.5, 0], [L + 0.3, P, 0], 0.1, 5.3, 0, 0.35);
  member(6, [L + 1, 0, 0], [L + 1, 0.12, 0], 2, 2 * W + 2, 0, 0.3);
  member(6, [L + 2, 0, 0], [L + 8, 0, 0], 0.12, 9, 0.2, 0.4);
  [-1, 1].forEach(function (s) {
    member(6, [-L - 1, 0, s * (W + 3.2)], [L + 7, 0, s * (W + 3.2)], 0.35, 0.35, 0.3, 0.45);
  });
  [-12, -6, 0, 6].forEach(function (x, i) {
    member(6, [x, 0, -W - 5], [x, 1.4, -W - 5], 1.6, 1.6, 0.4 + i * 0.06, 0.25, 'cyl');
  });

  /* the blueprint draws in build order */
  parts.forEach(function (q, i) { q.order = i / parts.length; });

  /* ---------- camera, sizing and drawing ---------- */
  var target = new THREE.Vector3(0, 3.2, 0), w = 0, h = 0, p = 0, raf = 0, alive = true, lost = false;
  function stageP(s) { return clamp((p - LEAD - s * SPAN) / SPAN); }

  function frame() {
    raf = 0;
    if (!alive || lost || !w || !h) return;
    var t = ease(clamp(p));
    /* high over the plot for the brief and survey, then down to a
       three-quarter view by the time building starts */
    var down = ease(clamp((p - LEAD - SPAN) / (2 * SPAN)));
    var az = THREE.MathUtils.degToRad(lerp(26, 34, down) + 22 * ease(clamp((p - LEAD - 3 * SPAN) / (4 * SPAN))));
    var el = THREE.MathUtils.degToRad(lerp(62, 27, down) - 5 * ease(clamp((p - LEAD - 3 * SPAN) / (4 * SPAN))));
    var aspect = w / h;
    var dist = Math.max(82, 78 / aspect) * (1.06 - 0.06 * t) * lerp(0.9, 1, down);
    camera.aspect = aspect;
    target.y = lerp(0, 3.2, down);
    camera.position.set(
      target.x + dist * Math.cos(el) * Math.cos(az),
      target.y + dist * Math.sin(el),
      target.z + dist * Math.cos(el) * Math.sin(az));
    camera.lookAt(target);
    camera.updateProjectionMatrix();

    var s0 = stageP(0), s1 = stageP(1), s2 = stageP(2), s3 = stageP(3), s6 = stageP(6);
    var active = Math.min(STAGES - 1, Math.max(0, Math.floor((p - LEAD) / SPAN)));

    /* inquiry: the plot, the sketch, the brief's dimensions */
    plotMat.opacity = 0.45 * ease(clamp(s0 * 3));
    sketches.forEach(function (l, i) {
      var n = l.geometry.attributes.position.count;
      l.geometry.setDrawRange(0, Math.ceil(n * ease(clamp((s0 - i * 0.15) / 0.6))));
    });
    sketchMat.opacity = lerp(1, 0.35, ease(s2)) * (1 - ease(s3));
    washMat.opacity = 0.16 * ease(clamp((s0 - 0.45) / 0.4)) * (1 - ease(s2));
    dimMat.opacity = 1 * ease(clamp((s0 - 0.5) / 0.4)) * lerp(1, 0.35, ease(s2)) * (1 - ease(s6));

    labels.forEach(function (l) { l.material.opacity = dimMat.opacity; });

    /* survey: the grid sweeps, pegs go in, the station sets up */
    grid.visible = s1 > 0;
    grid.scale.x = Math.max(0.0001, ease(clamp(s1 / 0.5)));
    grid.material.opacity = lerp(0.26, 0.13, ease(s2));
    pegs.forEach(function (pg) {
      var g = ease(clamp((s1 - pg.at) / 0.2));
      pg.g.visible = g > 0.001 && s3 < 0.25;
      pg.g.scale.set(1, Math.max(g, 0.001), 1);
    });
    station.visible = s1 > 0.15 && s3 < 0.3;
    station.scale.setScalar(Math.max(0.001, ease(clamp((s1 - 0.15) / 0.25))));

    /* design, then build */
    for (var s = 3; s < STAGES; s++) {
      var sp = stageP(s), m = mats[s];
      var lit = s === active && sp > 0 && sp < 1;
      m.ghost.opacity = lerp(0.6, 0.3, ease(s3)) * (1 - ease(sp));
      m.edge.color.setHex(lit ? COBALT : INK);
      m.edge.opacity = sp <= 0 ? 0 : lit ? 0.95 : 0.22;
      m.solid.emissiveIntensity = lit ? (s === 5 ? 0.3 : 0.18) : 0;
    }
    for (var i = 0; i < parts.length; i++) {
      var q = parts[i], spq = stageP(q.stage);
      q.ghost.visible = s2 > 0 && s2 * 0.92 >= q.order && spq < 1;
      var g = ease(clamp((spq - q.delay) / q.dur));
      q.pivot.visible = g > 0.001;
      q.pivot.scale.set(1, Math.max(g, 0.001), 1);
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
    dispose: dispose
  };
}
