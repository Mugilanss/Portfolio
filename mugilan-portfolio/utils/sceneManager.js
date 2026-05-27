// ═══════════════════════════════════════════════
//  sceneManager.js — reusable Three.js scene factory
//  Creates an isolated renderer per canvas element
// ═══════════════════════════════════════════════

import * as THREE from 'three';

export function createScene(canvas) {
  // ── Renderer ──
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight);
  renderer.setClearColor(0x000000, 0); // transparent — CSS bg shows through
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;

  // ── Scene ──
  const scene = new THREE.Scene();

  // ── Camera ──
  const camera = new THREE.PerspectiveCamera(
    60,
    canvas.clientWidth / canvas.clientHeight,
    0.1,
    1000
  );
  camera.position.set(0, 0, 5);

  // ── Lights ──
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
  scene.add(ambientLight);

  // Key light — neon green tint
  const keyLight = new THREE.PointLight(0x00ff88, 2, 30);
  keyLight.position.set(5, 5, 5);
  scene.add(keyLight);

  // Fill light — purple accent
  const fillLight = new THREE.PointLight(0x7c3aed, 1.5, 20);
  fillLight.position.set(-5, -3, 3);
  scene.add(fillLight);

  // Rim light — orange warmth
  const rimLight = new THREE.DirectionalLight(0xff6b35, 0.6);
  rimLight.position.set(0, -5, -5);
  scene.add(rimLight);

  // ── Resize handler ──
  function handleResize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  const ro = new ResizeObserver(handleResize);
  ro.observe(canvas);

  // ── Dispose helper ──
  function dispose() {
    ro.disconnect();
    renderer.dispose();
  }

  return { renderer, scene, camera, dispose };
}