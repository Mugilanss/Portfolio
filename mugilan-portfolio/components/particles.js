// ═══════════════════════════════════════════════
//  particles.js — Reusable floating particle field
//  Used as ambient background across all sections
// ═══════════════════════════════════════════════

import * as THREE from 'three';

/**
 * Add a floating particle field to a Three.js scene.
 * @param {THREE.Scene} scene
 * @param {object} opts
 * @returns {{ update(t: number): void }}
 */
export function createParticles(scene, opts = {}) {
  const {
    count     = 280,
    spread    = 18,
    size      = 0.04,
    color     = 0x00ff88,
    opacity   = 0.55,
    speed     = 0.06,
    twinkle   = true,
  } = opts;

  // ── Geometry ──
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const scales    = new Float32Array(count);       // per-particle size variance
  const phases    = new Float32Array(count);       // per-particle twinkle phase

  for (let i = 0; i < count; i++) {
    positions[i * 3]     = (Math.random() - 0.5) * spread;
    positions[i * 3 + 1] = (Math.random() - 0.5) * spread;
    positions[i * 3 + 2] = (Math.random() - 0.5) * spread * 0.4;
    scales[i]  = 0.4 + Math.random() * 0.8;
    phases[i]  = Math.random() * Math.PI * 2;
  }

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aScale',   new THREE.BufferAttribute(scales, 1));

  // ── Material — circle sprite via shader ──
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime:    { value: 0 },
      uColor:   { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      uSize:    { value: size * window.devicePixelRatio * 120 },
    },
    vertexShader: `
      attribute float aScale;
      uniform float uTime;
      uniform float uSize;

      void main() {
        vec3 pos = position;
        // gentle float
        pos.y += sin(uTime * 0.4 + position.x * 0.8) * 0.12;
        pos.x += cos(uTime * 0.3 + position.z * 0.6) * 0.08;

        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = uSize * aScale * (1.0 / -mvPos.z);
        gl_Position  = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3  uColor;
      uniform float uOpacity;
      uniform float uTime;

      void main() {
        // soft circle
        vec2  uv   = gl_PointCoord - 0.5;
        float dist = length(uv);
        if (dist > 0.5) discard;

        float alpha = smoothstep(0.5, 0.1, dist);
        // twinkle
        float twink = 0.7 + 0.3 * sin(uTime * 2.0 + gl_FragCoord.x * 0.1);
        gl_FragColor = vec4(uColor, alpha * uOpacity * twink);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, mat);
  scene.add(points);

  // ── Update fn ──
  function update(t) {
    mat.uniforms.uTime.value = t;
    points.rotation.y = t * speed * 0.1;
    points.rotation.x = Math.sin(t * speed * 0.07) * 0.05;
  }

  function dispose() {
    scene.remove(points);
    geo.dispose();
    mat.dispose();
  }

  return { update, dispose };
}