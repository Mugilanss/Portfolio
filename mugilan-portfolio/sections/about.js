// ═══════════════════════════════════════════════
//  about.js — Skill Constellation Sphere
//  • Glowing wireframe icosphere core
//  • Skill labels as HTML sprites orbiting the sphere
//  • Constellation lines connecting nearby nodes
//  • Mouse-drag rotation
//  • Scroll-in animation
// ═══════════════════════════════════════════════

import * as THREE from 'three';
import { createScene }  from '../utils/sceneManager.js';
import { createParticles } from '../components/particles.js';
import { onScroll }     from '../utils/scrollTrigger.js';

// ── All skills mapped to sphere positions ──
const SKILLS = [
  // Languages
  { label: 'C++',         category: 'lang',    color: '#00ff88' },
  { label: 'Java',        category: 'lang',    color: '#00ff88' },
  { label: 'Python',      category: 'lang',    color: '#00ff88' },
  { label: 'JavaScript',  category: 'lang',    color: '#00ff88' },
  // Backend
  { label: 'Spring Boot', category: 'backend', color: '#7c3aed' },
  { label: 'FastAPI',     category: 'backend', color: '#7c3aed' },
  { label: 'REST APIs',   category: 'backend', color: '#7c3aed' },
  { label: 'System Design',category:'backend', color: '#7c3aed' },
  // AI/ML
  { label: 'RAG Pipeline',category: 'ai',      color: '#ff6b35' },
  { label: 'FAISS',       category: 'ai',      color: '#ff6b35' },
  { label: 'ChromaDB',    category: 'ai',      color: '#ff6b35' },
  { label: 'LLM',         category: 'ai',      color: '#ff6b35' },
  // DB / Cloud
  { label: 'MySQL',       category: 'cloud',   color: '#38bdf8' },
  { label: 'Docker',      category: 'cloud',   color: '#38bdf8' },
  { label: 'AWS',         category: 'cloud',   color: '#38bdf8' },
  { label: 'DSA',         category: 'cloud',   color: '#38bdf8' },
];

// Fibonacci sphere distribution — uniform spread
function fibonacciSphere(n, radius) {
  const points = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y     = 1 - (i / (n - 1)) * 2;
    const r     = Math.sqrt(1 - y * y);
    const theta = golden * i;
    points.push(new THREE.Vector3(
      Math.cos(theta) * r * radius,
      y * radius,
      Math.sin(theta) * r * radius
    ));
  }
  return points;
}

export function initAbout(canvas) {
  if (!canvas) return () => {};

  const { renderer, scene, camera, dispose } = createScene(canvas);
  camera.position.set(0, 0, 6);

  // ════════════════════════════════════════
  //  1. CORE ICOSPHERE — layered glow
  // ════════════════════════════════════════
  const coreGroup = new THREE.Group();

  // Solid dark core
  const coreMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.0, 3),
    new THREE.MeshStandardMaterial({
      color: 0x050510,
      emissive: 0x001508,
      roughness: 0.9,
      metalness: 0.0,
      transparent: true,
      opacity: 0.95,
    })
  );
  coreGroup.add(coreMesh);

  // Wireframe shell 1 — tight green
  const wire1 = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.02, 2),
    new THREE.MeshBasicMaterial({
      color: 0x00ff88,
      wireframe: true,
      transparent: true,
      opacity: 0.35,
    })
  );
  coreGroup.add(wire1);

  // Wireframe shell 2 — looser, rotates opposite
  const wire2 = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.08, 1),
    new THREE.MeshBasicMaterial({
      color: 0x7c3aed,
      wireframe: true,
      transparent: true,
      opacity: 0.2,
    })
  );
  coreGroup.add(wire2);

  // Outer glow sphere — shader
  const glowMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime:  { value: 0 },
      uColor: { value: new THREE.Color(0x00ff88) },
    },
    vertexShader: `
      varying vec3 vNormal;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uTime;
      varying vec3 vNormal;
      void main() {
        float fresnel = pow(1.0 - abs(dot(vNormal, vec3(0,0,1))), 3.0);
        float pulse   = 0.7 + 0.3 * sin(uTime * 1.5);
        gl_FragColor  = vec4(uColor, fresnel * 0.4 * pulse);
      }
    `,
    transparent: true,
    side: THREE.FrontSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const glowSphere = new THREE.Mesh(new THREE.SphereGeometry(1.3, 32, 32), glowMat);
  coreGroup.add(glowSphere);

  scene.add(coreGroup);

  // ════════════════════════════════════════
  //  2. SKILL NODES — spheres on fibonacci positions
  // ════════════════════════════════════════
  const positions = fibonacciSphere(SKILLS.length, 2.2);
  const nodeGroup = new THREE.Group();
  const nodeMeshes = [];

  SKILLS.forEach((skill, i) => {
    const col = new THREE.Color(skill.color);
    const node = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 12, 12),
      new THREE.MeshBasicMaterial({ color: col })
    );
    node.position.copy(positions[i]);

    // Halo
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 12, 12),
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.12,
      })
    );
    node.add(halo);
    nodeGroup.add(node);
    nodeMeshes.push({ mesh: node, skill, pos: positions[i] });
  });

  scene.add(nodeGroup);

  // ════════════════════════════════════════
  //  3. CONSTELLATION LINES between nearby nodes
  // ════════════════════════════════════════
  const lineGroup = new THREE.Group();
  const linePositions = [];

  for (let i = 0; i < positions.length; i++) {
    for (let j = i + 1; j < positions.length; j++) {
      const dist = positions[i].distanceTo(positions[j]);
      if (dist < 1.6) {  // connect nearby nodes only
        linePositions.push(positions[i].x, positions[i].y, positions[i].z);
        linePositions.push(positions[j].x, positions[j].y, positions[j].z);
      }
    }
  }

  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array(linePositions), 3)
  );
  const lineMat = new THREE.LineBasicMaterial({
    color: 0x00ff88,
    transparent: true,
    opacity: 0.1,
  });
  const lines = new THREE.LineSegments(lineGeo, lineMat);
  lineGroup.add(lines);
  scene.add(lineGroup);

  // ════════════════════════════════════════
  //  4. HTML SKILL LABELS (CSS3D-like via DOM overlay)
  // ════════════════════════════════════════
  const mount = document.getElementById('skill-sphere-mount');
  const labelContainer = document.createElement('div');
  labelContainer.style.cssText = `
    position: absolute; inset: 0;
    pointer-events: none;
    overflow: hidden;
  `;

  if (mount) {
    mount.style.position = 'relative';
    mount.appendChild(labelContainer);
  }

  const labelEls = SKILLS.map((skill, i) => {
    const el = document.createElement('div');
    el.textContent = skill.label;
    el.style.cssText = `
      position: absolute;
      font-family: 'Space Mono', monospace;
      font-size: 10px;
      color: ${skill.color};
      background: rgba(5,5,8,0.75);
      border: 1px solid ${skill.color}44;
      padding: 3px 8px;
      border-radius: 2px;
      white-space: nowrap;
      transform: translate(-50%, -50%);
      transition: opacity 0.3s, transform 0.3s;
      letter-spacing: 0.05em;
      pointer-events: none;
    `;
    labelContainer.appendChild(el);
    return el;
  });

  // ════════════════════════════════════════
  //  5. MOUSE DRAG ROTATION
  // ════════════════════════════════════════
  let isDragging = false;
  let prevMouse  = { x: 0, y: 0 };
  let velX = 0, velY = 0;
  let rotX = 0, rotY = 0;
  let autoRotate = true;

  const aboutSection = document.getElementById('about');

  if (aboutSection) {
    aboutSection.addEventListener('mousedown', (e) => {
      isDragging = true;
      autoRotate = false;
      prevMouse  = { x: e.clientX, y: e.clientY };
    });
  }

  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    velX += (e.clientX - prevMouse.x) * 0.004;
    velY += (e.clientY - prevMouse.y) * 0.004;
    prevMouse = { x: e.clientX, y: e.clientY };
  });

  window.addEventListener('mouseup', () => {
    isDragging = false;
    // Resume auto-rotate after 2 seconds
    setTimeout(() => { autoRotate = true; }, 2000);
  });

  // ════════════════════════════════════════
  //  6. SCROLL-IN ANIMATION
  // ════════════════════════════════════════
  let visible = false;
  let entryProgress = 0;

  if (aboutSection) {
    onScroll(aboutSection, {
      onEnter: () => { visible = true; },
      onLeave: () => { visible = false; },
    });
  }

  // ════════════════════════════════════════
  //  PARTICLES
  // ════════════════════════════════════════
  const particles = createParticles(scene, {
    count: 120, spread: 14, size: 0.035, color: 0x7c3aed, opacity: 0.28,
  });

  // ════════════════════════════════════════
  //  PROJECT 3D VECTOR HELPER
  // ════════════════════════════════════════
  const projVector  = new THREE.Vector3();
  const widthHalf   = () => canvas.clientWidth  / 2;
  const heightHalf  = () => canvas.clientHeight / 2;

  // ════════════════════════════════════════
  //  TICK
  // ════════════════════════════════════════
  function tick(t, dt) {
    // ── entry scale-in ──
    if (visible && entryProgress < 1) {
      entryProgress = Math.min(1, entryProgress + dt * 1.2);
    }
    const s = easeOutBack(entryProgress);
    coreGroup.scale.setScalar(s);
    nodeGroup.scale.setScalar(s);
    lineGroup.scale.setScalar(s);

    // ── rotation ──
    if (autoRotate) {
      rotY += 0.004;
      rotX  = Math.sin(t * 0.2) * 0.15;
    } else {
      velX *= 0.92;
      velY *= 0.92;
      rotY += velX;
      rotX += velY;
    }

    nodeGroup.rotation.y = rotY;
    nodeGroup.rotation.x = rotX;
    lineGroup.rotation.y = rotY;
    lineGroup.rotation.x = rotX;

    // ── core layers counter-rotate ──
    wire1.rotation.y  =  t * 0.15;
    wire1.rotation.x  =  t * 0.10;
    wire2.rotation.y  = -t * 0.12;
    wire2.rotation.z  =  t * 0.08;
    glowMat.uniforms.uTime.value = t;

    // ── update HTML label positions ──
    nodeMeshes.forEach(({ mesh, skill }, i) => {
      // Get world position of the node
      mesh.getWorldPosition(projVector);

      // Project to screen
      projVector.project(camera);

      const x = ( projVector.x * widthHalf()) + widthHalf();
      const y = (-projVector.y * heightHalf()) + heightHalf();

      // Depth-based opacity (behind sphere = dimmer)
      const depth   = (projVector.z + 1) / 2; // 0=back, 1=front
      const opacity = Math.max(0, depth * 1.4 - 0.2);
      const scale   = 0.7 + depth * 0.5;

      const el = labelEls[i];
      el.style.left    = x + 'px';
      el.style.top     = y + 'px';
      el.style.opacity = opacity;
      el.style.transform = `translate(-50%, -50%) scale(${scale})`;
    });

    // ── line opacity pulse ──
    lineMat.opacity = 0.08 + Math.sin(t * 0.8) * 0.04;

    particles.update(t);
    renderer.render(scene, camera);
  }

  return tick;
}

// ── Easing helpers ──
function easeOutBack(x) {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}