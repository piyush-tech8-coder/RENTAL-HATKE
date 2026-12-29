"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

const VOLT = 0xc8ff3d;

/** Cylinder between two points (frame tubes, forks, handlebars). */
function tube(a: THREE.Vector3, b: THREE.Vector3, radius: number, mat: THREE.Material) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, dir.length(), 16), mat);
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return mesh;
}

function buildWheel(dark: THREE.Material, volt: THREE.Material, metal: THREE.Material) {
  const wheel = new THREE.Group();
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.15, 20, 56), dark)); // tyre
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.035, 12, 56), volt)); // rim
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.22, 20), metal);
  hub.rotation.x = Math.PI / 2;
  wheel.add(hub);
  for (let i = 0; i < 8; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.44, 0.02), metal);
    spoke.rotation.z = (i * Math.PI) / 8;
    wheel.add(spoke);
  }
  return wheel;
}

function buildBike() {
  const dark = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.45, metalness: 0.6 });
  const body = new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.35, metalness: 0.25 });
  const volt = new THREE.MeshStandardMaterial({
    color: VOLT,
    emissive: VOLT,
    emissiveIntensity: 0.55,
    roughness: 0.3,
  });
  const metal = new THREE.MeshStandardMaterial({ color: 0x9a9a9a, roughness: 0.3, metalness: 0.9 });

  const bike = new THREE.Group();
  const rear = buildWheel(dark, volt, metal);
  const front = buildWheel(dark, volt, metal);
  rear.position.set(-1.75, 0, 0);
  front.position.set(1.75, 0, 0);
  bike.add(rear, front);

  const v = (x: number, y: number) => new THREE.Vector3(x, y, 0);
  // Frame, swingarm, fork
  bike.add(tube(v(1.15, 1.2), v(-0.6, 0.95), 0.07, dark));
  bike.add(tube(v(1.15, 1.2), v(0.2, 0.3), 0.07, dark));
  bike.add(tube(v(0.2, 0.3), v(-0.6, 0.95), 0.06, dark));
  bike.add(tube(v(0.2, 0.3), v(-1.75, 0), 0.06, metal));
  bike.add(tube(v(1.15, 1.25), v(1.75, 0), 0.06, metal));
  // Handlebar
  const bar = tube(new THREE.Vector3(1.05, 1.62, -0.42), new THREE.Vector3(1.05, 1.62, 0.42), 0.04, dark);
  bike.add(bar);
  bike.add(tube(v(1.15, 1.25), v(1.05, 1.62), 0.045, dark));
  // Engine, tank, seat, exhaust, headlight
  const engine = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.65, 0.5), dark);
  engine.position.set(0.35, 0.55, 0);
  bike.add(engine);
  const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.62, 8, 20), body);
  tank.rotation.z = Math.PI / 2 - 0.12;
  tank.position.set(0.5, 1.2, 0);
  bike.add(tank);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.025, 0.1), volt);
  stripe.position.set(0.5, 1.5, 0);
  stripe.rotation.z = -0.12;
  bike.add(stripe);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.16, 0.42), dark);
  seat.position.set(-0.75, 1.18, 0);
  bike.add(seat);
  bike.add(tube(v(0.1, 0.25), v(-1.7, 0.4), 0.08, metal));
  const headlight = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 20), volt);
  headlight.position.set(1.4, 1.38, 0);
  bike.add(headlight);

  bike.position.y = 0.95;
  return { bike, wheels: [rear, front] };
}

/** Interactive 3D motorbike: drag to rotate, wheels spin, gentle auto-rotate. */
export default function BikeScene() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      queueMicrotask(() => setFailed(true)); // WebGL unavailable
      return;
    }
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "pan-y"; // keep vertical page scroll on mobile

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(5.2, 2.6, 7.4);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8a8a, 1.1));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(4, 7, 5);
    scene.add(key);
    const rim = new THREE.PointLight(VOLT, 30, 14);
    rim.position.set(-4, 2, -3);
    scene.add(rim);

    const { bike, wheels } = buildBike();
    scene.add(bike);

    // Ground rings
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x0a0a0a, transparent: true, opacity: 0.12 });
    for (const r of [3.2, 4.4, 5.6]) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.015, 96), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.01;
      scene.add(ring);
    }
    const glow = new THREE.Mesh(
      new THREE.CircleGeometry(2.6, 64),
      new THREE.MeshBasicMaterial({ color: VOLT, transparent: true, opacity: 0.22 })
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.005;
    scene.add(glow);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.1, 0);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.minPolarAngle = Math.PI / 3.4;
    controls.maxPolarAngle = Math.PI / 2.05;
    controls.autoRotate = !reduceMotion;
    controls.autoRotateSpeed = 1.6;

    function resize() {
      if (!mount) return;
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      if (w === 0 || h === 0) return;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = w / h;
      camera.position.setLength(w < 420 ? 11.5 : 9.6);
      camera.updateProjectionMatrix();
    }
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    // Only render while visible and the tab is active.
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.05 });
    io.observe(mount);

    const clock = new THREE.Clock();
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!visible || document.hidden) return;
      const dt = clock.getDelta();
      if (!reduceMotion) {
        for (const w of wheels) w.rotation.z -= dt * 2.4;
        bike.position.y = 0.95 + Math.sin(clock.elapsedTime * 1.6) * 0.03;
        glow.scale.setScalar(1 + Math.sin(clock.elapsedTime * 1.6) * 0.04);
      }
      controls.update();
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      controls.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  if (failed) {
    return (
      <div className="flex h-full w-full items-center justify-center text-sm text-neutral-500">
        3D preview is not supported on this device.
      </div>
    );
  }
  return <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />;
}
