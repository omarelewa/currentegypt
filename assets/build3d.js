/* Current — homepage 3D build (2026-11)
   A steel-framed industrial workshop that assembles as the "How we work"
   band scrolls: foundations, steel frame, MEP, envelope, handover. It
   starts as a faint blueprint of the whole building; each stage then
   solidifies into a matte white model, its lines lit cobalt while it builds.

   Loaded on demand by site.js (buildScope) only on capable devices. The
   isometric SVG stays underneath until the first frame is drawn, and comes
   back if WebGL is lost. Renders only when progress or size changes. */
import * as THREE from './vendor/three-r170.module.min.js';

var STAGES = 5, LEAD = 0.05, SPAN = (0.97 - LEAD) / STAGES;
var WHITE = 0xF4F2EC, COBALT = 0x7A9DF0, INK = 0x14183C, GHOST = 0xC3C8D2;

function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function ease(t) { return 1 - Math.pow(1 - t, 3); }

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
  sc.left = -26; sc.right = 26; sc.top = 22; sc.bottom = -22; sc.near = 10; sc.far = 90;
  sun.shadow.bias = -0.0006;
  sun.shadow.radius = 3;
  scene.add(sun);

  /* ground: shadow catcher plus a blueprint plot grid */
  var ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 70),
    new THREE.ShadowMaterial({ opacity: 0.32, color: 0x05071a }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  var grid = new THREE.GridHelper(56, 28, COBALT, COBALT);
  grid.material.transparent = true; grid.material.opacity = 0.13; grid.material.depthWrite = false;
  grid.position.y = 0.01;
  scene.add(grid);
  var plot = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.PlaneGeometry(44, 30)),
    new THREE.LineDashedMaterial({ color: GHOST, dashSize: 0.8, gapSize: 0.6, transparent: true, opacity: 0.45 }));
  plot.rotation.x = -Math.PI / 2; plot.position.y = 0.02;
  plot.computeLineDistances();
  scene.add(plot);

  /* per-stage materials: blueprint ghost, solid, and the solid's edges */
  var mats = [];
  for (var k = 0; k < STAGES; k++) {
    mats.push({
      ghost: new THREE.LineBasicMaterial({ color: GHOST, transparent: true, opacity: 0.26, depthWrite: false }),
      solid: new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.86, metalness: 0,
        emissive: COBALT, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
      edge: new THREE.LineBasicMaterial({ color: COBALT, transparent: true, opacity: 0 })
    });
  }
  var parts = [];   // { stage, pivot, delay, dur }
  var Y = new THREE.Vector3(0, 1, 0);

  /* One structural piece. It grows from `from` towards `to`; w runs along
     world x and d along world z for vertical pieces (and stays sensible for
     pieces in the y-z plane, since that rotation keeps local x on world x). */
  function member(stage, from, to, w, d, delay, dur, shape) {
    var a = new THREE.Vector3().fromArray(from), b = new THREE.Vector3().fromArray(to);
    var dir = b.clone().sub(a), len = dir.length();
    var geo = shape === 'cyl'
      ? new THREE.CylinderGeometry(w / 2, w / 2, len, 12)
      : new THREE.BoxGeometry(w, len, d);
    geo.translate(0, len / 2, 0);
    var pivot = new THREE.Group();
    pivot.position.copy(a);
    pivot.quaternion.setFromUnitVectors(Y, dir.normalize());
    var m = mats[stage];
    var mesh = new THREE.Mesh(geo, m.solid);
    mesh.castShadow = true; mesh.receiveShadow = true;
    var eg = new THREE.EdgesGeometry(geo, 30);
    var edges = new THREE.LineSegments(eg, m.edge);
    pivot.add(mesh, edges);
    /* the ghost is the same outline at full size, outside the growing pivot */
    var ghost = new THREE.LineSegments(eg, m.ghost);
    ghost.position.copy(pivot.position); ghost.quaternion.copy(pivot.quaternion);
    scene.add(pivot, ghost);
    parts.push({ stage: stage, pivot: pivot, delay: delay || 0, dur: dur || 0.5 });
    pivot.visible = false;
  }

  /* ---------- the building: 30 x 16 m, 7 m eaves, 6 portal frames ---------- */
  var L = 15, W = 8, H = 7, R = H + 2.3, P = 0.7;
  var xs = [-15, -9, -3, 3, 9, 15];

  /* 1  civil: footings, then the slab */
  xs.forEach(function (x, i) {
    [-W, W].forEach(function (z, j) {
      member(0, [x, 0, z], [x, P, z], 1.5, 1.5, i * 0.05 + j * 0.02, 0.3);
    });
  });
  member(0, [0, 0, 0], [0, 0.32, 0], 2 * L + 2, 2 * W + 2, 0.42, 0.45);

  /* 2  steel: columns, rafters to the ridge, eave and ridge beams, purlins,
        crane rails on brackets, and X-bracing in the end bays */
  xs.forEach(function (x, i) {
    [-W, W].forEach(function (z) {
      member(1, [x, P, z], [x, H, z], 0.42, 0.62, i * 0.05, 0.32);
      member(1, [x, H, z], [x, R, 0], 0.36, 0.36, 0.22 + i * 0.05, 0.28);
    });
  });
  [-W, W].forEach(function (z) {
    member(1, [-L, H, z], [L, H, z], 0.32, 0.32, 0.5, 0.3);
    member(1, [-L, 5.1, z * 0.93], [L, 5.1, z * 0.93], 0.4, 0.5, 0.55, 0.3);
  });
  member(1, [-L, R, 0], [L, R, 0], 0.32, 0.32, 0.52, 0.3);
  [0.33, 0.66].forEach(function (f, i) {
    [-1, 1].forEach(function (s) {
      member(1, [-L, H + 2.3 * f, s * W * (1 - f)], [L, H + 2.3 * f, s * W * (1 - f)], 0.16, 0.16, 0.6 + i * 0.06, 0.3);
    });
  });
  [-L, 9].forEach(function (x0) {
    [-W, W].forEach(function (z) {
      member(1, [x0, P, z], [x0 + 6, H, z], 0.1, 0.1, 0.72, 0.25);
      member(1, [x0 + 6, P, z], [x0, H, z], 0.1, 0.1, 0.76, 0.25);
    });
  });

  /* 3  MEP: cable tray and duct along the length, drops to a row of
        distribution boards, a fire main, and high-bay light rows */
  member(2, [-L + 1, 6.1, -5.5], [L - 1, 6.1, -5.5], 0.14, 0.7, 0, 0.45);
  member(2, [-L + 1, 6.3, 3], [L - 1, 6.3, 3], 0.8, 0.8, 0.12, 0.45, 'cyl');
  member(2, [-L + 1, 4.4, W - 0.7], [L - 1, 4.4, W - 0.7], 0.3, 0.3, 0.24, 0.45, 'cyl');
  [-12, -10.4, -8.8].forEach(function (x, i) {
    member(2, [x, 0.32, -W + 0.8], [x, 2.5, -W + 0.8], 1.3, 0.6, 0.3 + i * 0.05, 0.25);
    member(2, [x, 2.5, -W + 0.8], [x, 6.1, -5.5], 0.12, 0.12, 0.42 + i * 0.05, 0.25);
  });
  xs.slice(0, 5).forEach(function (x, i) {
    [-2, 2].forEach(function (z) {
      member(2, [x + 3, 6.9, z], [x + 3, 6.55, z], 0.9, 0.5, 0.5 + i * 0.05, 0.2);
    });
  });

  /* 4  envelope: wall panels bay by bay, gables, then roof sheets eave to ridge */
  for (var b = 0; b < 5; b++) {
    var cx = xs[b] + 3;
    [-W - 0.1, W + 0.1].forEach(function (z) {
      member(3, [cx, P, z], [cx, H, z], 5.96, 0.14, b * 0.06, 0.3);
    });
    [-1, 1].forEach(function (s) {
      member(3, [cx, H + 0.1, s * (W + 0.25)], [cx, R + 0.1, 0], 6.1, 0.14, 0.42 + b * 0.06, 0.3);
    });
  }
  /* back gable: solid; front gable: panels either side of a drive-through door */
  member(3, [-L - 0.1, P, 0], [-L - 0.1, H, 0], 0.14, 2 * W + 0.2, 0.3, 0.3);
  member(3, [L + 0.1, P, -5.4], [L + 0.1, H, -5.4], 0.14, 5.4, 0.3, 0.3);
  member(3, [L + 0.1, P, 5.4], [L + 0.1, H, 5.4], 0.14, 5.4, 0.3, 0.3);
  member(3, [L + 0.1, 5.6, 0], [L + 0.1, H, 0], 0.14, 5.4, 0.36, 0.25);
  var tri = new THREE.Shape([new THREE.Vector2(-W - 0.2, 0), new THREE.Vector2(W + 0.2, 0), new THREE.Vector2(0, 2.3)]);
  [-L - 0.1, L + 0.1].forEach(function (x) {
    var g = new THREE.ExtrudeGeometry(tri, { depth: 0.14, bevelEnabled: false });
    g.rotateY(Math.PI / 2); g.translate(-0.07, 0, 0);
    var pivot = new THREE.Group(); pivot.position.set(x, H, 0);
    var mesh = new THREE.Mesh(g, mats[3].solid); mesh.castShadow = true; mesh.receiveShadow = true;
    var eg = new THREE.EdgesGeometry(g, 30);
    pivot.add(mesh, new THREE.LineSegments(eg, mats[3].edge));
    var ghost = new THREE.LineSegments(eg, mats[3].ghost); ghost.position.copy(pivot.position);
    scene.add(pivot, ghost);
    parts.push({ stage: 3, pivot: pivot, delay: 0.62, dur: 0.3 });
    pivot.visible = false;
  });

  /* 5  handover: the roller door, the apron, kerbs and the yard */
  member(4, [L + 0.3, 5.5, 0], [L + 0.3, P, 0], 0.1, 5.3, 0, 0.35);
  member(4, [L + 1, 0, 0], [L + 1, 0.12, 0], 2, 2 * W + 2, 0, 0.3);
  member(4, [L + 2, 0, 0], [L + 8, 0, 0], 0.12, 9, 0.2, 0.4);
  [-1, 1].forEach(function (s) {
    member(4, [-L - 1, 0, s * (W + 3.2)], [L + 7, 0, s * (W + 3.2)], 0.35, 0.35, 0.3, 0.45);
  });
  [-12, -6, 0, 6].forEach(function (x, i) {
    member(4, [x, 0, -W - 5], [x, 1.4, -W - 5], 1.6, 1.6, 0.4 + i * 0.06, 0.25, 'cyl');
  });

  /* ---------- camera, sizing and drawing ---------- */
  var target = new THREE.Vector3(0, 3.2, 0), w = 0, h = 0, p = 0, raf = 0, alive = true, lost = false;

  function frame() {
    raf = 0;
    if (!alive || lost || !w || !h) return;
    /* the camera turns a little and settles as the building completes */
    var t = ease(clamp(p));
    var az = THREE.MathUtils.degToRad(34 + 22 * t), el = THREE.MathUtils.degToRad(27 - 5 * t);
    var aspect = w / h;
    var dist = Math.max(82, 78 / aspect) * (1.06 - 0.06 * t);
    camera.aspect = aspect;
    camera.position.set(
      target.x + dist * Math.cos(el) * Math.cos(az),
      target.y + dist * Math.sin(el),
      target.z + dist * Math.cos(el) * Math.sin(az));
    camera.lookAt(target);
    camera.updateProjectionMatrix();

    var active = Math.min(STAGES - 1, Math.max(0, Math.floor((p - LEAD) / SPAN)));
    for (var s = 0; s < STAGES; s++) {
      var sp = clamp((p - LEAD - s * SPAN) / SPAN), m = mats[s];
      var lit = s === active && sp > 0 && sp < 1 ? 1 : 0;
      m.ghost.opacity = 0.26 * (1 - ease(sp));
      m.edge.color.setHex(lit ? COBALT : INK);
      m.edge.opacity = sp <= 0 ? 0 : lit ? 0.95 : 0.22;
      m.solid.emissiveIntensity = lit ? (s === 2 ? 0.45 : 0.18) : 0;
    }
    for (var i = 0; i < parts.length; i++) {
      var q = parts[i], spq = clamp((p - LEAD - q.stage * SPAN) / SPAN);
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
