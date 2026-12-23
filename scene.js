/* ============================================================
   P. Sri Sai Charan — immersive WebGL background
   Three.js (CDN ES module). A living neural / knowledge graph
   behind the hero + ambient particle depth across the page.
   Fully guarded: reduced-motion, no-WebGL, and tab-hidden all
   fall back cleanly to the CSS atmosphere (body.no-gl).
   ============================================================ */
import * as THREE from 'three';

(function () {
  'use strict';

  var canvas = document.getElementById('gl');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function fallback() { document.body.classList.add('no-gl'); }

  if (!canvas || reduce) { fallback(); return; }

  // Quick WebGL capability probe
  try {
    var test = document.createElement('canvas');
    if (!(test.getContext('webgl') || test.getContext('experimental-webgl'))) { fallback(); return; }
  } catch (e) { fallback(); return; }

  var isMobile = Math.min(window.innerWidth, window.innerHeight) < 760;
  var ACCENT = new THREE.Color(0x3dffa0);

  var renderer, scene, camera, world, graph, dust;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: !isMobile, powerPreference: 'high-performance' });
  } catch (e2) { fallback(); return; }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.3 : 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 200);
  camera.position.set(0, 0, 46);

  world = new THREE.Group();
  scene.add(world);

  /* ---------- Soft circular sprite (glowy dots, not squares) ---------- */
  function softSprite() {
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var g = c.getContext('2d');
    var grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.25, 'rgba(255,255,255,0.75)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
    var t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
  }
  var sprite = softSprite();

  /* ---------- Neural / knowledge graph cluster ---------- */
  var NODES = isMobile ? 34 : 62;
  var R = 18;
  var pts = [];
  for (var i = 0; i < NODES; i++) {
    // random point in sphere, biased toward a dense core
    var u = Math.random(), v = Math.random(), w = Math.random();
    var r = R * Math.cbrt(Math.random()) * (0.55 + 0.45 * Math.random());
    var theta = u * Math.PI * 2, phi = Math.acos(2 * v - 1);
    pts.push(new THREE.Vector3(
      r * Math.sin(phi) * Math.cos(theta),
      r * Math.sin(phi) * Math.sin(theta) * 0.82,
      r * Math.cos(phi)
    ));
    void w;
  }

  // node points
  var npos = new Float32Array(NODES * 3);
  for (i = 0; i < NODES; i++) { npos[i * 3] = pts[i].x; npos[i * 3 + 1] = pts[i].y; npos[i * 3 + 2] = pts[i].z; }
  var ngeo = new THREE.BufferGeometry();
  ngeo.setAttribute('position', new THREE.BufferAttribute(npos, 3));
  var nmat = new THREE.PointsMaterial({
    size: isMobile ? 2.0 : 2.4, map: sprite, color: ACCENT,
    transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
  });
  var nodeMesh = new THREE.Points(ngeo, nmat);

  // edges: connect each node to its nearest few neighbours
  var seen = {}, lverts = [];
  for (i = 0; i < NODES; i++) {
    var dists = [];
    for (var j = 0; j < NODES; j++) if (j !== i) dists.push([j, pts[i].distanceToSquared(pts[j])]);
    dists.sort(function (a, b) { return a[1] - b[1]; });
    var k = Math.min(3, dists.length);
    for (var m = 0; m < k; m++) {
      var jn = dists[m][0];
      var key = i < jn ? i + '_' + jn : jn + '_' + i;
      if (seen[key]) continue; seen[key] = 1;
      lverts.push(pts[i].x, pts[i].y, pts[i].z, pts[jn].x, pts[jn].y, pts[jn].z);
    }
  }
  var lgeo = new THREE.BufferGeometry();
  lgeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(lverts), 3));
  var lmat = new THREE.LineBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false });
  var lineMesh = new THREE.LineSegments(lgeo, lmat);

  graph = new THREE.Group();
  graph.add(lineMesh); graph.add(nodeMesh);
  world.add(graph);

  /* ---------- Ambient particle dust (whole-page depth) ---------- */
  var DUST = isMobile ? 1100 : 3200;
  var dpos = new Float32Array(DUST * 3);
  for (i = 0; i < DUST; i++) {
    dpos[i * 3] = (Math.random() - 0.5) * 150;
    dpos[i * 3 + 1] = (Math.random() - 0.5) * 120;
    dpos[i * 3 + 2] = (Math.random() - 0.5) * 120 - 20;
  }
  var dgeo = new THREE.BufferGeometry();
  dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  var dmat = new THREE.PointsMaterial({
    size: 0.72, map: sprite, color: new THREE.Color(0x9fb4c6),
    transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
  });
  dust = new THREE.Points(dgeo, dmat);
  world.add(dust);

  /* ---------- Interaction state ---------- */
  var px = 0, py = 0, tpx = 0, tpy = 0;   // pointer (target + eased)
  var scrollN = 0;                        // 0..1 progress through first ~1.2 screens

  window.addEventListener('pointermove', function (e) {
    tpx = (e.clientX / window.innerWidth) * 2 - 1;
    tpy = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  function onScroll() {
    var h = window.innerHeight * 1.15;
    scrollN = Math.min(1, Math.max(0, window.scrollY / h));
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function resize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', resize);

  /* ---------- Render loop ---------- */
  var t0 = performance.now(), faded = false;
  function frame(now) {
    var t = (now - t0) * 0.001;

    px += (tpx - px) * 0.045;
    py += (tpy - py) * 0.045;

    // pointer parallax on the whole field
    world.rotation.y = px * 0.35;
    world.rotation.x = -py * 0.22;

    // graph: steady rotation + breathing + scroll exit/fade
    graph.rotation.y = t * 0.1;
    graph.rotation.x = Math.sin(t * 0.18) * 0.1;
    var breathe = 1 + Math.sin(t * 0.7) * 0.03;
    graph.scale.setScalar(breathe);
    graph.position.y = scrollN * 30;                 // drifts up & away as you scroll
    var vis = 1 - scrollN;
    nmat.opacity = 0.95 * vis;
    lmat.opacity = 0.14 * vis;

    // dust: slow continuous drift (stays for ambient depth everywhere)
    dust.rotation.y = t * 0.012;
    dust.rotation.z = t * 0.006;

    // subtle camera dolly on scroll
    camera.position.z = 46 + scrollN * 10;

    renderer.render(scene, camera);
    if (!faded) { faded = true; canvas.classList.add('ready'); }
  }

  renderer.setAnimationLoop(frame);

  // Pause when tab is hidden (saves battery / CPU)
  document.addEventListener('visibilitychange', function () {
    renderer.setAnimationLoop(document.hidden ? null : frame);
  });
})();
