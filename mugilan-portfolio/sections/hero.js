// ═══════════════════════════════════════════════
//  hero.js — 3D Hero Section
//  • Floating wireframe torus knot (signature piece)
//  • Orbiting glowing satellites
//  • Particle star field (reused component)
//  • Mouse parallax on entire scene
//  • Scroll fade-out
// ═══════════════════════════════════════════════

import * as THREE from 'three';
import { createScene }     from '../utils/sceneManager.js';
import { createParticles } from '../components/particles.js';
import { onScroll }        from '../utils/scrollTrigger.js';

export function initHero(canvas) {
  if (!canvas) return () => {};

  const { renderer, scene, camera, dispose } = createScene(canvas);
  camera.position.set(0, 0, 7);

  // ── Mouse tracking ──
  const mouse  = new THREE.Vector2(0, 0);
  const target = new THREE.Vector2(0, 0);

  window.addEventListener('mousemove', (e) => {
    mouse.x = (e.clientX / window.innerWidth  - 0.5) * 2;
    mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
  });

  // ════════════════════════════════════════
  //  1. MAIN TORUS KNOT — wireframe + solid layered
  // ════════════════════════════════════════
  const knotGeo = new THREE.TorusKnotGeometry(1.6, 0.42, 180, 24, 2, 3);

  // Solid inner — dark with slight accent glow
  const knotSolid = new THREE.Mesh(knotGeo, new THREE.MeshStandardMaterial({
    color: 0x0a0a12,
    emissive: 0x001a0a,
    roughness: 0.8,
    metalness: 0.1,
  }));

  // Wireframe overlay — neon green
  const knotWire = new THREE.Mesh(knotGeo, new THREE.MeshBasicMaterial({
    color: 0x00ff88,
    wireframe: true,
    transparent: true,
    opacity: 0.18,
  }));

  // Glowing outline pass via second slightly-larger mesh
  const knotGlow = new THREE.Mesh(
    new THREE.TorusKnotGeometry(1.65, 0.45, 80, 12, 2, 3),
    new THREE.MeshBasicMaterial({
      color: 0x00ff88,
      wireframe: true,
      transparent: true,
      opacity: 0.06,
    })
  );

  const knotGroup = new THREE.Group();
  knotGroup.add(knotSolid, knotWire, knotGlow);
  knotGroup.position.set(2.8, -0.2, 0);
  scene.add(knotGroup);

  // ════════════════════════════════════════
  //  2. ORBITING SATELLITES — glowing spheres
  // ════════════════════════════════════════
  const satelliteData = [
    { r: 2.8,  speed: 0.6,  size: 0.12, color: 0x00ff88, phase: 0 },
    { r: 3.2,  speed: -0.4, size: 0.08, color: 0x7c3aed, phase: Math.PI * 0.7 },
    { r: 2.5,  speed: 0.9,  size: 0.06, color: 0xff6b35, phase: Math.PI * 1.3 },
    { r: 3.6,  speed: -0.3, size: 0.10, color: 0x00ff88, phase: Math.PI * 0.3 },
    { r: 2.0,  speed: 1.2,  size: 0.05, color: 0x7c3aed, phase: Math.PI * 1.8 },
  ];

  const satellites = satelliteData.map(({ r, speed, size, color, phase }) => {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(size, 16, 16),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 })
    );

    // Glow halo
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(size * 2.5, 16, 16),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.15,
      })
    );
    mesh.add(halo);

    const pivot = new THREE.Group();
    pivot.rotation.z = phase;
    pivot.add(mesh);
    mesh.position.x = r;

    // Tilt each orbit differently
    pivot.rotation.x = (Math.random() - 0.5) * 1.2;

    scene.add(pivot);
    return { pivot, mesh, speed };
  });

  // ════════════════════════════════════════
  //  3. FLOATING CODE RINGS — decorative torus slices
  // ════════════════════════════════════════
  const rings = [];
  const ringColors = [0x00ff88, 0x7c3aed, 0xff6b35];

  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.0 + i * 0.5, 0.008, 8, 80),
      new THREE.MeshBasicMaterial({
        color: ringColors[i],
        transparent: true,
        opacity: 0.25 - i * 0.06,
      })
    );
    ring.rotation.x = Math.PI / 2 + i * 0.4;
    ring.rotation.y = i * 0.6;
    ring.position.set(2.8, -0.2, 0);
    scene.add(ring);
    rings.push({ mesh: ring, speed: 0.15 + i * 0.08, axis: i % 2 === 0 ? 'y' : 'x' });
  }

  // ════════════════════════════════════════
  //  4. BACKGROUND GRID PLANE
  // ════════════════════════════════════════
  const gridHelper = new THREE.GridHelper(30, 30, 0x0d0d18, 0x0d0d18);
  gridHelper.position.y = -4;
  gridHelper.material.transparent = true;
  gridHelper.material.opacity = 0.4;
  scene.add(gridHelper);

  // Perspective floor lines — custom shader plane
  const floorGeo = new THREE.PlaneGeometry(20, 20, 20, 20);
  const floorMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime:  { value: 0 },
      uColor: { value: new THREE.Color(0x00ff88) },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        pos.z += sin(pos.x * 0.5 + uTime) * 0.08;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float gridX = abs(fract(vUv.x * 12.0) - 0.5);
        float gridY = abs(fract(vUv.y * 12.0) - 0.5);
        float line  = min(gridX, gridY);
        float alpha = smoothstep(0.05, 0.0, line) * 0.18;
        // fade toward edges
        float fade  = (1.0 - length(vUv - 0.5) * 2.0);
        gl_FragColor = vec4(uColor, alpha * max(fade, 0.0));
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2.5;
  floor.position.set(0, -3, -4);
  scene.add(floor);

  // ════════════════════════════════════════
  //  5. PARTICLE FIELD
  // ════════════════════════════════════════
  const particles = createParticles(scene, {
    count:   200,
    spread:  20,
    size:    0.045,
    color:   0x00ff88,
    opacity: 0.35,
  });

  // Purple accent particles
  const particles2 = createParticles(scene, {
    count:   80,
    spread:  16,
    size:    0.03,
    color:   0x7c3aed,
    opacity: 0.3,
  });

  // ════════════════════════════════════════
  //  6. SCROLL FADE
  // ════════════════════════════════════════
  const heroSection = document.getElementById('hero');
  let scrollProgress = 0;

  if (heroSection) {
    onScroll(heroSection, {
      onProgress: (p) => { scrollProgress = p; }
    });
  }

  // ════════════════════════════════════════
  //  TICK
  // ════════════════════════════════════════
  function tick(t, dt) {
    // Mouse parallax — lerp camera toward mouse
    target.x = mouse.x * 0.5;
    target.y = mouse.y * 0.3;
    camera.position.x += (target.x - camera.position.x) * 0.04;
    camera.position.y += (target.y - camera.position.y) * 0.04;
    camera.lookAt(0, 0, 0);

    // Torus knot spin
    knotGroup.rotation.x = t * 0.18;
    knotGroup.rotation.y = t * 0.22;
    knotGroup.rotation.z = t * 0.08;

    // Knot breathing scale
    const breathe = 1 + Math.sin(t * 0.8) * 0.025;
    knotGroup.scale.setScalar(breathe);

    // Wire opacity pulse
    knotWire.material.opacity = 0.12 + Math.sin(t * 1.2) * 0.06;

    // Satellites orbit
    satellites.forEach(({ pivot, speed }) => {
      pivot.rotation.y += speed * dt;
    });

    // Rings spin
    rings.forEach(({ mesh, speed, axis }) => {
      if (axis === 'y') mesh.rotation.y += speed * dt;
      else              mesh.rotation.x += speed * dt;
      mesh.rotation.z += speed * 0.3 * dt;
    });

    // Floor animation
    floorMat.uniforms.uTime.value = t;

    // Particles
    particles.update(t);
    particles2.update(t + 1.5);

    // Scroll fade — entire canvas alpha
    const fadeOut = Math.max(0, 1 - scrollProgress * 3.5);
    canvas.style.opacity = fadeOut;

    renderer.render(scene, camera);
  }

  return tick;
}