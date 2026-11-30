(() => {
  const canvas = document.getElementById('bg3d');
  if (!canvas || !window.THREE) return;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true});
  } catch {
    return;
  }
  const mobile = matchMedia('(max-width: 768px)').matches;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const count = mobile ? 90 : 170;
  const radius = mobile ? 34 : 46;
  const blue = 0x8fa3ff;
  const gold = 0xffe600;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 500);
  camera.position.z = 100;
  const world = new THREE.Group();
  scene.add(world);

  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 64;
  const ctx = sprite.getContext('2d');
  const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, 'white');
  glow.addColorStop(.25, 'rgba(255,255,255,.6)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(sprite);
  const blending = THREE.AdditiveBlending;

  function points(vertices, size, color, opacity) {
    const geometry = new THREE.BufferGeometry().setFromPoints(vertices);
    const material = new THREE.PointsMaterial({
      size, color, opacity, map: texture, transparent: true, depthWrite: false, blending
    });
    return new THREE.Points(geometry, material);
  }
  function lineMaterial(color, opacity) {
    return new THREE.LineBasicMaterial({color, opacity, transparent: true, depthWrite: false, blending});
  }

  const nodes = Array.from({length: count}, (_, i) => {
    const y = 1 - 2 * i / (count - 1);
    const r = Math.sqrt(1 - y * y);
    const angle = i * Math.PI * (3 - Math.sqrt(5));
    return new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r).multiplyScalar(radius);
  });
  world.add(points(nodes, 3.2, blue, .95));
  const edges = [];
  for (let i = 0; i < count; i++) {
    for (let j = i + 1; j < count; j++) {
      if (nodes[i].distanceTo(nodes[j]) < radius * .36) edges.push(nodes[i], nodes[j]);
    }
  }
  world.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(edges), lineMaterial(blue, .28)));
  const randomEdge = () => 2 * Math.floor(Math.random() * edges.length / 2);
  const pulses = Array.from({length: mobile ? 8 : 16}, () => ({
    edge: randomEdge(), progress: Math.random(), speed: .36 + Math.random() * .6
  }));
  const sparks = points(pulses.map(() => new THREE.Vector3()), 5, gold, 1);
  sparks.frustumCulled = false;
  world.add(sparks);
  const orbit = (r, a) => new THREE.Vector3(r * Math.cos(a), 0, r * Math.sin(a));
  const rings = [[1.28,.5,.2], [1.5,-.9,.6], [1.72,.15,-.5]].map(([scale, x, z], i) => {
    const r = scale * radius;
    const group = new THREE.Group();
    group.rotation.set(x, 0, z);
    const path = Array.from({length: 128}, (_, j) => orbit(r, j * Math.PI / 64));
    group.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(path), lineMaterial(i === 1 ? gold : blue, i === 1 ? .35 : .2)));
    const satellite = points([new THREE.Vector3()], 6, i === 1 ? gold : 0xffffff, 1);
    group.add(satellite);
    world.add(group);
    return {satellite, r, angle: i * 2, speed: (.25 + i * .12) * (i % 2 ? -1 : 1)};
  });

  const stars = points(Array.from({length: mobile ? 200 : 450}, () => new THREE.Vector3(
    (Math.random() - .5) * 420, (Math.random() - .5) * 260, -40 - Math.random() * 120
  )), 1.6, 0xffffff, .5);
  scene.add(stars);
  const sides = [0xffffff, gold].map((color, i) => {
    const n = Math.round((mobile ? 70 : 200) * (i ? .18 : 1));
    const coords = Array.from({length: n}, (_, j) => ({
      x: (j % 2 ? 1 : -1) * (.6 + .42 * Math.random()), y: (2 * Math.random() - 1) * .95, z: -70 + Math.random() * 90
    }));
    const cloud = points(coords.map(() => new THREE.Vector3()), i ? 3.4 : 2.6, color, .85);
    cloud.frustumCulled = false;
    scene.add(cloud);
    return {cloud, coords};
  });
  let mx = 0, my = 0, elapsed = 0, previous = 0, request = null;
  const projected = new THREE.Vector3();
  function draw(dt) {
    elapsed += dt;
    pulses.forEach((p, i) => {
      p.progress += dt * p.speed;
      if (p.progress >= 1) { p.progress %= 1; p.edge = randomEdge(); }
      projected.lerpVectors(edges[p.edge], edges[p.edge + 1], p.progress);
      sparks.geometry.attributes.position.setXYZ(i, projected.x, projected.y, projected.z);
    });
    sparks.geometry.attributes.position.needsUpdate = true;
    rings.forEach(r => {
      r.angle += dt * r.speed;
      r.satellite.position.set(r.r * Math.cos(r.angle), 0, r.r * Math.sin(r.angle));
    });
    const blend = 1 - Math.exp(-2 * dt);
    world.rotation.y += dt * .08;
    world.rotation.x += (my * .4 - world.rotation.x) * blend;
    stars.position.x += (-mx * 14 - stars.position.x) * blend;
    stars.position.y += (my * 9 - stars.position.y) * blend;
    sides.forEach(({cloud}, i) => {
      cloud.material.opacity = .65 + Math.sin(elapsed * (i ? 1.9 : 1.3) + i) * (i ? .3 : .2);
      cloud.position.x += (-mx * 22 - cloud.position.x) * blend;
      cloud.position.y += (my * 14 - cloud.position.y) * blend;
    });
    renderer.render(scene, camera);
  }
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    sides.forEach(({cloud, coords}) => {
      const pos = cloud.geometry.attributes.position;
      coords.forEach((s, i) => {
        const half = (camera.position.z - s.z) * Math.tan(camera.fov * Math.PI / 360);
        pos.setXYZ(i, s.x * half * camera.aspect, s.y * half, s.z);
      });
      pos.needsUpdate = true;
    });
    draw(0);
  }
  function frame(now) {
    draw(Math.min((now - previous) / 1000, .05));
    previous = now;
    request = requestAnimationFrame(frame);
  }
  function sync() {
    cancelAnimationFrame(request);
    if (!document.hidden && !motion.matches) {
      previous = performance.now();
      request = requestAnimationFrame(frame);
    }
  }
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', sync);
  motion.addListener(sync);
  resize();
  sync();
})();
