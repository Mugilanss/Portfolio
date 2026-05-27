// ═══════════════════════════════════════════════
//  contact.js — Wormhole / Portal Vortex
//  • Tunnel of concentric rings pulling inward
//  • Electric arc sparks shooting across the portal
//  • Pulsing core glow
//  • Floating data-stream particles
// ═══════════════════════════════════════════════

import * as THREE from 'three';
import { createScene }     from '../utils/sceneManager.js';
import { createParticles } from '../components/particles.js';
import { onScroll }        from '../utils/scrollTrigger.js';

export function initContact(canvas) {
  if (!canvas) return () => {};

  const { renderer, scene, camera, dispose } = createScene(canvas);
  camera.position.set(0, 0, 7);
  camera.fov = 70;
  camera.updateProjectionMatrix();

  // ════════════════════════════════════════
  //  1. TUNNEL RINGS — concentric portals
  // ════════════════════════════════════════
  const RING_COUNT = 24;
  const rings = [];
  const ringGroup = new THREE.Group();

  for (let i = 0; i < RING_COUNT; i++) {
    const t       = i / RING_COUNT;
    const radius  = 0.3 + t * 3.8;
    const zDepth  = -i * 0.55;

    // Color lerp: green → purple → orange
    const col = new THREE.Color();
    if (t < 0.5) col.lerpColors(new THREE.Color(0x00ff88), new THREE.Color(0x7c3aed), t * 2);
    else         col.lerpColors(new THREE.Color(0x7c3aed), new THREE.Color(0xff6b35), (t - 0.5) * 2);

    const opacity = 0.55 - t * 0.38;
    const segments = Math.max(32, Math.floor(64 - i * 1.5));

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.012, 6, segments),
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );

    ring.position.z = zDepth;
    // Slight random tilt per ring
    ring.rotation.x = (Math.random() - 0.5) * 0.15;
    ring.rotation.y = (Math.random() - 0.5) * 0.15;

    ringGroup.add(ring);
    rings.push({
      mesh: ring,
      baseRadius: radius,
      baseZ: zDepth,
      baseOpacity: opacity,
      color: col.clone(),
      phase: Math.random() * Math.PI * 2,
    });
  }

  scene.add(ringGroup);

  // ════════════════════════════════════════
  //  2. PORTAL CORE — pulsing glow disc
  // ════════════════════════════════════════
  const coreMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime:  { value: 0 },
      uColor: { value: new THREE.Color(0x00ff88) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3  uColor;
      varying vec2  vUv;

      void main() {
        vec2 c    = vUv - 0.5;
        float r   = length(c);
        float ang = atan(c.y, c.x);

        // Rotating spiral arms
        float spiral = sin(ang * 4.0 - uTime * 2.5 + r * 12.0);
        float core   = smoothstep(0.5, 0.0, r);
        float glow   = smoothstep(0.5, 0.1, r) * (0.6 + 0.4 * spiral);
        float pulse  = 0.8 + 0.2 * sin(uTime * 3.0);

        float alpha  = (core * 0.7 + glow * 0.5) * pulse;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const coreDisc = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), coreMat);
  coreDisc.position.z = 1;
  scene.add(coreDisc);

  // Outer halo ring
  const haloMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime:  { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2  vUv;
      void main() {
        vec2 c = vUv - 0.5;
        float r = length(c);
        float band = smoothstep(0.42, 0.44, r) * smoothstep(0.50, 0.47, r);
        float glow = smoothstep(0.36, 0.44, r) * smoothstep(0.52, 0.44, r) * 0.3;
        float pulse = 0.7 + 0.3 * sin(uTime * 2.0);
        float alpha = (band * 0.8 + glow) * pulse;
        gl_FragColor = vec4(0.0, 1.0, 0.53, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const haloDisc = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), haloMat);
  haloDisc.position.z = 0.5;
  scene.add(haloDisc);

  // ════════════════════════════════════════
  //  3. ELECTRIC ARCS — line sparks
  // ════════════════════════════════════════
  const ARC_COUNT = 12;
  const arcs = [];

  function makeArcGeometry(segments = 24) {
    const pts = [];
    const r0  = 0.1 + Math.random() * 0.3;
    const r1  = 0.4 + Math.random() * 0.8;
    const ang0 = Math.random() * Math.PI * 2;
    const ang1 = ang0 + (Math.random() - 0.5) * 2.5;

    for (let i = 0; i <= segments; i++) {
      const p    = i / segments;
      const ang  = ang0 + (ang1 - ang0) * p;
      const r    = r0 + (r1 - r0) * p;
      const jitter = (Math.random() - 0.5) * 0.08 * Math.sin(p * Math.PI);
      pts.push(new THREE.Vector3(
        Math.cos(ang) * (r + jitter),
        Math.sin(ang) * (r + jitter),
        (Math.random() - 0.5) * 0.1
      ));
    }
    return new THREE.BufferGeometry().setFromPoints(pts);
  }

  for (let i = 0; i < ARC_COUNT; i++) {
    const mat = new THREE.LineBasicMaterial({
      color: Math.random() > 0.5 ? 0x00ff88 : 0x7c3aed,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const line = new THREE.Line(makeArcGeometry(), mat);
    line.position.z = 0.8;
    scene.add(line);
    arcs.push({
      line,
      mat,
      life: Math.random() * 2,
      maxLife: 0.15 + Math.random() * 0.35,
      nextSpawn: Math.random() * 1.5,
    });
  }

  function respawnArc(arc) {
    arc.line.geometry.dispose();
    arc.line.geometry = makeArcGeometry(20 + Math.floor(Math.random() * 20));
    arc.life     = 0;
    arc.maxLife  = 0.1 + Math.random() * 0.3;
    arc.nextSpawn = 0.1 + Math.random() * 1.2;
    arc.mat.color.setHex(Math.random() > 0.5 ? 0x00ff88 : 0x7c3aed);
  }

  // ════════════════════════════════════════
  //  4. DATA STREAM PARTICLES — flow into portal
  // ════════════════════════════════════════
  const STREAM_COUNT = 180;
  const streamGeo = new THREE.BufferGeometry();
  const streamPos = new Float32Array(STREAM_COUNT * 3);
  const streamVel = new Float32Array(STREAM_COUNT * 3);
  const streamPhases = new Float32Array(STREAM_COUNT);

  function resetStreamParticle(i) {
    // Spawn on a large ring around the portal
    const ang = Math.random() * Math.PI * 2;
    const rad = 3.5 + Math.random() * 2.5;
    streamPos[i*3]   = Math.cos(ang) * rad;
    streamPos[i*3+1] = Math.sin(ang) * rad;
    streamPos[i*3+2] = (Math.random() - 0.5) * 3;

    // Velocity toward center
    const speed = 0.4 + Math.random() * 0.8;
    streamVel[i*3]   = -Math.cos(ang) * speed;
    streamVel[i*3+1] = -Math.sin(ang) * speed;
    streamVel[i*3+2] =  Math.random() * 0.5;
    streamPhases[i]  = Math.random() * Math.PI * 2;
  }

  for (let i = 0; i < STREAM_COUNT; i++) resetStreamParticle(i);
  streamGeo.setAttribute('position', new THREE.BufferAttribute(streamPos, 3));

  const streamMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(0x00ff88) } },
    vertexShader: `
      uniform float uTime;
      attribute vec3 position;
      void main() {
        gl_PointSize = 2.5;
        gl_Position  = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      void main() {
        vec2  uv   = gl_PointCoord - 0.5;
        float dist = length(uv);
        if (dist > 0.5) discard;
        float a = smoothstep(0.5, 0.0, dist);
        gl_FragColor = vec4(uColor, a * 0.7);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const streamPoints = new THREE.Points(streamGeo, streamMat);
  scene.add(streamPoints);

  // ════════════════════════════════════════
  //  5. AMBIENT PARTICLES
  // ════════════════════════════════════════
  const particles = createParticles(scene, {
    count: 100, spread: 16, size: 0.03, color: 0x7c3aed, opacity: 0.25,
  });

  // ════════════════════════════════════════
  //  6. SCROLL VISIBILITY
  // ════════════════════════════════════════
  let visible = false;
  let entryProgress = 0;

  const contactSection = document.getElementById('contact');
  if (contactSection) {
    onScroll(contactSection, {
      onEnter: () => { visible = true; },
      onLeave: () => { visible = false; },
    });
  }

  // ════════════════════════════════════════
  //  TICK
  // ════════════════════════════════════════
  function tick(t, dt) {
    if (!visible) {
      renderer.render(scene, camera);
      return;
    }

    // Entry scale-in
    if (entryProgress < 1) entryProgress = Math.min(1, entryProgress + dt * 1.5);
    const s = easeOutExpo(entryProgress);
    ringGroup.scale.setScalar(s);

    // ── Tunnel rings — pull inward (z-scroll effect) ──
    rings.forEach((r, i) => {
      // Move ring toward camera over time, reset when passing camera
      r.mesh.position.z = r.baseZ + ((t * 0.5) % (RING_COUNT * 0.55));
      if (r.mesh.position.z > 2) {
        r.mesh.position.z -= RING_COUNT * 0.55;
      }

      // Pulse opacity
      r.mesh.material.opacity = r.baseOpacity * (0.7 + 0.3 * Math.sin(t * 1.2 + r.phase));

      // Gentle rotation per ring
      r.mesh.rotation.z = t * (0.05 + i * 0.003) * (i % 2 === 0 ? 1 : -1);
    });

    // ── Core shaders ──
    coreMat.uniforms.uTime.value = t;
    haloMat.uniforms.uTime.value = t;

    // ── Camera subtle breathe ──
    camera.position.z = 7 + Math.sin(t * 0.5) * 0.2;
    camera.position.x = Math.sin(t * 0.15) * 0.15;

    // ── Electric arcs ──
    arcs.forEach((arc) => {
      arc.nextSpawn -= dt;
      if (arc.nextSpawn <= 0 && arc.life >= arc.maxLife) {
        respawnArc(arc);
      }

      if (arc.nextSpawn <= 0) {
        arc.life += dt;
        // Fade in → hold → fade out
        const p = arc.life / arc.maxLife;
        arc.mat.opacity = p < 0.2
          ? p / 0.2
          : p > 0.8
          ? (1 - p) / 0.2
          : 1.0;
        arc.mat.opacity *= 0.85;
      }
    });

    // ── Stream particles ──
    const posAttr = streamGeo.attributes.position;
    for (let i = 0; i < STREAM_COUNT; i++) {
      const x = posAttr.getX(i) + streamVel[i*3]   * dt;
      const y = posAttr.getY(i) + streamVel[i*3+1] * dt;
      const z = posAttr.getZ(i) + streamVel[i*3+2] * dt;
      const distToCenter = Math.sqrt(x*x + y*y);

      // Accelerate as they approach center
      const accel = Math.max(1, 2.5 - distToCenter) * 0.5;
      streamVel[i*3]   *= (1 + accel * dt);
      streamVel[i*3+1] *= (1 + accel * dt);

      posAttr.setXYZ(i, x, y, z);

      // Reset when they reach center
      if (distToCenter < 0.25) resetStreamParticle(i);
    }
    posAttr.needsUpdate = true;
    streamMat.uniforms.uTime.value = t;

    particles.update(t);
    renderer.render(scene, camera);
  }

  return tick;
}

function easeOutExpo(x) {
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
}