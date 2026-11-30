/* Current — service-page 3D engine (2026-11)
   Shared by the per-service scenes in assets/scenes/. Same language as the
   homepage build (assets/build3d.js): blueprint lines that solidify into a
   matte white model, the piece being built lit cobalt, a camera on keyframes,
   rendering only when the scroll position or the size changes.

   What is new here is the section cut. Every service scene is shown as an
   architect's section model: the building stops at the plane z = CUT, facing
   the camera, and each piece that reaches the plane gets a cobalt cut face
   once it is complete.

   A scene module calls stage(fig, opts, def) where def is
     { stages, keys, build(k), tick?(st, k), shadow?: [halfX, halfZ], wide? }
   build(k) adds the parts through the kit k; keys are camera keyframes
   [progress, tx, ty, tz, distance (x the wide shot), azimuth, elevation]. */
import * as THREE from './vendor/three-r170.module.min.js';

var LEAD = 0.04;
export var WHITE = 0xF4F2EC, COBALT = 0x7A9DF0, INK = 0x14183C, GHOST = 0xC3C8D2;

export function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
export function ease(t) { return 1 - Math.pow(1 - t, 3); }
function smooth(t) { return t * t * (3 - 2 * t); }
export function lerp(a, b, t) { return a + (b - a) * t; }

export function stage(fig, opts, def) {
  opts = opts || {};
  var N = def.stages, SPAN = (0.97 - LEAD) / N, CUT = def.cut === undefined ? 0 : def.cut;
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
  var camera = new THREE.PerspectiveCamera(30, 1, 2, 1200);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x2a3166, 1.9));
  var sun = new THREE.DirectionalLight(0xfff6ea, 2.3);
  sun.position.set(60, 110, 80);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  var sh = def.shadow || [60, 45], sc = sun.shadow.camera;
  sc.left = -sh[0]; sc.right = sh[0]; sc.top = sh[1]; sc.bottom = -sh[1]; sc.near = 20; sc.far = 300;
  sun.shadow.bias = -0.0008; sun.shadow.radius = 2;
  scene.add(sun);

  var ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 300),
    new THREE.ShadowMaterial({ opacity: 0.32, color: 0x05071a }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  scene.add(ground);

  /* materials: one set per stage, so a stage can be lit as a whole */
  var mats = [];
  for (var s = 0; s < N; s++) {
    mats.push({
      ghost: new THREE.LineBasicMaterial({ color: GHOST, transparent: true, opacity: 0.5, depthWrite: false }),
      solid: new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.86, metalness: 0,
        emissive: COBALT, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
      edge: new THREE.LineBasicMaterial({ color: COBALT, transparent: true, opacity: 0 })
    });
  }
  /* the context: what already stands before the scene's work starts */
  var ctxMat = new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  var ctxEdge = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.22 });
  var capMat = new THREE.MeshBasicMaterial({ color: COBALT, transparent: true, opacity: 0, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  var extra = [ctxMat, ctxEdge, capMat];

  var parts = [], caps = [], Y = new THREE.Vector3(0, 1, 0), seg = [0, 1], drawStage = def.draw || 0;
  var v = new THREE.Vector3();

  /* the cut face of a finished piece: the outline of its vertices on the plane */
  function capFor(mesh) {
    mesh.updateWorldMatrix(true, false);
    var pos = mesh.geometry.attributes.position, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, n = 0;
    for (var i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
      if (Math.abs(v.z - CUT) > 0.08) continue;
      n++; x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
    }
    if (n < 3 || x1 - x0 < 0.01 || y1 - y0 < 0.01) return null;
    var c = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), capMat);
    c.position.set((x0 + x1) / 2, (y0 + y1) / 2, CUT + 0.03);
    return c;
  }

  /* stage < 0 means context: built, plain, never animated */
  function addPart(st, geo, pos, quat, delay, dur, o) {
    o = o || {};
    var pivot = new THREE.Group();
    pivot.position.copy(pos); if (quat) pivot.quaternion.copy(quat);
    var ctx = st < 0, m = ctx ? null : mats[st];
    var mesh = new THREE.Mesh(geo, o.mat || (ctx ? ctxMat : m.solid));
    mesh.castShadow = o.shadow !== false; mesh.receiveShadow = true;
    var eg = new THREE.EdgesGeometry(geo, 30);
    pivot.add(mesh, new THREE.LineSegments(eg, ctx ? ctxEdge : m.edge));
    scene.add(pivot);
    var q = { stage: st, pivot: pivot, mesh: mesh, grow: o.grow || 'y', tag: o.tag };
    if (!ctx) {
      var ghost = new THREE.LineSegments(eg, m.ghost);
      ghost.position.copy(pivot.position); ghost.quaternion.copy(pivot.quaternion);
      ghost.visible = false; pivot.visible = false; scene.add(ghost);
      var span = seg[1] - seg[0];
      q.ghost = ghost; q.delay = seg[0] + (delay || 0) * span; q.dur = (dur || 0.5) * span;
    }
    var c = capFor(mesh);
    if (c) { scene.add(c); caps.push({ part: q, mesh: c }); }
    parts.push(q);
    return q;
  }
  /* a piece growing from `from` towards `to`; w across x, d across z */
  function member(st, from, to, w, d, delay, dur, o) {
    var a = new THREE.Vector3().fromArray(from), b = new THREE.Vector3().fromArray(to);
    var dir = b.clone().sub(a), len = dir.length();
    var geo = o && o.cyl ? new THREE.CylinderGeometry(w / 2, w / 2, len, o.cyl === true ? 16 : o.cyl) : new THREE.BoxGeometry(w, len, d);
    geo.translate(0, len / 2, 0);
    return addPart(st, geo, a, new THREE.Quaternion().setFromUnitVectors(Y, dir.normalize()), delay, dur, o);
  }
  /* an axis-aligned box from corner a to corner b, rising from its base */
  function box(st, a, b, delay, dur, o) {
    var w = b[0] - a[0], h = b[1] - a[1], d = b[2] - a[2];
    var geo = new THREE.BoxGeometry(w, h, d); geo.translate(0, h / 2, 0);
    return addPart(st, geo, new THREE.Vector3((a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2), null, delay, dur, o);
  }
  /* a run laid along the ground or a ceiling, growing lengthwise from a to b */
  function run(st, a, b, w, h, delay, dur, o) {
    var A = new THREE.Vector3().fromArray(a), B = new THREE.Vector3().fromArray(b);
    var len = A.distanceTo(B);
    var geo = o && o.cyl ? new THREE.CylinderGeometry(w / 2, w / 2, len, 12).rotateX(Math.PI / 2) : new THREE.BoxGeometry(w, h, len);
    geo.translate(0, 0, len / 2);
    var holder = new THREE.Object3D(); holder.position.copy(A); holder.lookAt(B);
    o = Object.assign({ grow: 'z' }, o || {});
    return addPart(st, geo, A, holder.quaternion, delay, dur, o);
  }
  /* a sketch line drawn on during a stage: used for the blueprint and marks */
  var lines = [];
  function line(st, pts, from, to, o) {
    var g = new THREE.BufferGeometry().setFromPoints(pts.map(function (p) { return new THREE.Vector3().fromArray(p); }));
    var m = new THREE.LineBasicMaterial({ color: (o && o.color) || COBALT, transparent: true, opacity: 0 });
    var l = new THREE.Line(g, m); g.setDrawRange(0, 0); scene.add(l); extra.push(m);
    lines.push({ st: st, l: l, n: pts.length, from: from || 0, to: to || 1, o: o || {} });
    return l;
  }

  var k = {
    THREE: THREE, scene: scene, mats: mats, CUT: CUT,
    seg: function (a, b) { seg = [a, b]; },
    part: addPart, member: member, box: box, run: run, line: line,
    material: function (o) { var m = new THREE.MeshStandardMaterial(o); extra.push(m); return m; }
  };
  def.build(k);
  parts.forEach(function (q, i) { q.order = i / parts.length; });

  /* the whole model at full size: on narrow screens the camera keeps it in frame */
  var BOX = new THREE.Box3(), BC = new THREE.Vector3(), CORNERS = [];
  var pb = new THREE.Box3();                 /* built volume only: flat yards and site plates don't count */
  parts.forEach(function (q) { pb.setFromObject(q.pivot); if (pb.max.y - pb.min.y >= 0.3) BOX.union(pb); });
  if (BOX.isEmpty()) parts.forEach(function (q) { BOX.expandByObject(q.pivot); });
  BOX.getCenter(BC);
  for (var ci = 0; ci < 8; ci++) CORNERS.push(new THREE.Vector3(ci & 1 ? BOX.max.x : BOX.min.x, ci & 2 ? BOX.max.y : BOX.min.y, ci & 4 ? BOX.max.z : BOX.min.z));
  var pv = new THREE.Vector3();

  var KEYS = def.keys;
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
  var st = { stageP: stageP, ease: ease, clamp: clamp, lerp: lerp, parts: parts, mats: mats };

  function frame() {
    raf = 0;
    if (!alive || lost || !w || !h) return;
    var aspect = w / h, c = camAt(p), wd = def.wide || [120, 150];
    /* keys are framed at 3:2; narrower boxes keep that horizontal view */
    var wide = Math.max(wd[0], wd[1] / 1.5) * Math.max(1, 1.5 / aspect);
    var n = clamp((1.15 - aspect) / 0.45);     /* 0 on landscape boxes, 1 on a phone */
    var az = THREE.MathUtils.degToRad(c[4]), el = THREE.MathUtils.degToRad(Math.min(60, c[5] + 8 * n)), dist = wide * c[3];
    target.set(c[0], c[1], c[2]);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    function place(d) {
      camera.position.set(target.x + d * Math.cos(el) * Math.cos(az), target.y + d * Math.sin(el),
        target.z + d * Math.cos(el) * Math.sin(az));
      camera.lookAt(target);
      camera.updateMatrixWorld();
    }
    /* portrait: centre on the building and frame its full width, no crop and no slack.
       Any screen: medium and wide shots (key distance over 0.5) never cut the building;
       tighter keys are detail shots and keep their crop. */
    var sh = clamp((c[3] - 0.5) / 0.2), g = Math.max(n, sh);
    if (g > 0) {
      target.lerp(BC, 0.8 * g);
      var fd = dist;
      for (var it = 0; it < 8; it++) {
        place(fd);
        var m = 0;
        for (var ci = 0; ci < 8; ci++) {
          pv.copy(CORNERS[ci]).project(camera);
          m = pv.z > 1 ? 3 : Math.max(m, Math.abs(pv.x) / 0.92, Math.abs(pv.y) / 0.92);
          if (m >= 3) break;
        }
        if (Math.abs(m - 1) < 0.015) break;
        fd *= Math.max(0.5, Math.min(m, 3));
      }
      if (n > 0) dist += (fd - dist) * n;
      if (fd > dist) dist += (fd - dist) * sh;
    }
    place(dist);

    var active = Math.min(N - 1, Math.max(0, Math.floor((p - LEAD) / SPAN)));
    var sd = stageP(drawStage);
    st.p = p; st.active = active;

    for (var s = 0; s < N; s++) {
      var sp = stageP(s), m = mats[s];
      var lit = s === active && sp > 0 && sp < 1;
      m.ghost.opacity = 0.5 * (1 - ease(sp));
      m.edge.color.setHex(lit ? COBALT : INK);
      m.edge.opacity = sp <= 0 ? 0 : lit ? 0.95 : 0.22;
      m.solid.emissiveIntensity = lit ? 0.2 : 0;
    }
    for (var i = 0; i < parts.length; i++) {
      var q = parts[i];
      if (q.stage < 0) continue;
      var spq = stageP(q.stage);
      q.ghost.visible = sd > 0 && sd * 0.92 >= q.order && spq < 1 && q.stage > drawStage;
      var g = ease(clamp((spq - q.delay) / q.dur));
      q.g = g;
      q.pivot.visible = g > 0.001;
      var gg = Math.max(g, 0.001);
      if (q.grow === 'z') q.pivot.scale.set(1, 1, gg);
      else if (q.grow === 'x') q.pivot.scale.set(gg, 1, 1);
      else if (q.grow === 'all') q.pivot.scale.set(gg, gg, gg);
      else q.pivot.scale.set(1, gg, 1);
    }
    var capOn = 0;
    caps.forEach(function (c) {
      var on = c.part.stage < 0 || c.part.g > 0.98;
      c.mesh.visible = on; if (on) capOn = 1;
    });
    capMat.opacity = 0.85 * capOn;
    lines.forEach(function (L) {
      var sp = stageP(L.st), t = ease(clamp((sp - L.from) / (L.to - L.from)));
      L.l.geometry.setDrawRange(0, Math.ceil(L.n * t));
      var fade = L.o.fade === undefined ? N : L.o.fade;
      L.l.material.opacity = (L.o.opacity || 0.9) * (t > 0 ? 1 : 0) * (1 - ease(stageP(fade)));
    });
    if (def.tick) def.tick(st, k);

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
    e.preventDefault(); lost = true;
    fig.classList.remove('mg-3d-ready');
    if (opts.onLost) opts.onLost();
  });

  function dispose() {
    alive = false;
    if (ro) ro.disconnect();
    scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
    mats.forEach(function (m) { m.ghost.dispose(); m.solid.dispose(); m.edge.dispose(); });
    extra.forEach(function (m) { m.dispose(); });
    renderer.dispose();
  }
  addEventListener('pagehide', function (e) { if (!e.persisted) dispose(); });

  return {
    set: function (val) { if (val !== p) { p = val; draw(); } },
    dispose: dispose,
    stats: function () { return renderer.info.render; }
  };
}
