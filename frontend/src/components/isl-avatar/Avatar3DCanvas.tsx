"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export interface Keyframe {
  t: number;
  lArm: [number, number, number];
  rArm: [number, number, number];
  head: [number, number, number];
}

interface Avatar3DCanvasProps {
  keyframes: Keyframe[];
  playing: boolean;
  speed: number;
  cameraPreset: "front" | "side" | "hands";
  backgroundTheme: "lavender" | "white" | "dark";
}

function createArticulatedHand(skinMat: THREE.Material, isLeft: boolean): THREE.Group {
  const hand = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.05), skinMat);
  hand.add(palm);

  // 4 fingers
  const fingerOffsets = [-0.048, -0.016, 0.016, 0.048];
  const fingerLengths = [0.11, 0.13, 0.12, 0.095];
  fingerOffsets.forEach((x, idx) => {
    const finger = new THREE.Mesh(
      new THREE.CylinderGeometry(0.013, 0.011, fingerLengths[idx], 10),
      skinMat
    );
    finger.position.set(x, -0.08 - fingerLengths[idx] / 2, 0);
    hand.add(finger);
  });

  // Thumb
  const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.085, 10), skinMat);
  thumb.position.set(isLeft ? 0.085 : -0.085, -0.02, 0.015);
  thumb.rotation.z = isLeft ? -0.55 : 0.55;
  hand.add(thumb);

  return hand;
}

export function Avatar3DCanvas({
  keyframes,
  playing,
  speed,
  cameraPreset,
  backgroundTheme,
}: Avatar3DCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  const playingRef = useRef(playing);
  const speedRef = useRef(speed);
  const keyframesRef = useRef(keyframes);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    keyframesRef.current = keyframes;
  }, [keyframes]);

  useEffect(() => {
    const cam = cameraRef.current;
    if (!cam) return;
    if (cameraPreset === "side") {
      cam.position.set(2.4, 1.35, 1.4);
    } else if (cameraPreset === "hands") {
      cam.position.set(0, 1.1, 1.65);
    } else {
      cam.position.set(0, 1.35, 2.75);
    }
    cam.lookAt(0, 1.05, 0);
  }, [cameraPreset]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 420;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 1.35, 2.75);
    camera.lookAt(0, 1.05, 0);
    cameraRef.current = camera;

    const ambient = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
    keyLight.position.set(2.2, 3.5, 3);
    scene.add(keyLight);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.55 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0x8065d8, roughness: 0.45 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x242337, roughness: 0.65 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1a1a2e, roughness: 0.3 });

    const avatar = new THREE.Group();
    scene.add(avatar);

    // Torso & shoulders
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.27, 0.88, 24), shirtMat);
    torso.position.y = 0.86;
    avatar.add(torso);

    // Head + face
    const headGroup = new THREE.Group();
    headGroup.position.y = 1.52;
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 24), skinMat);
    const hairMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.23, 24, 24, 0, Math.PI * 2, 0, Math.PI * 0.55),
      hairMat
    );
    hairMesh.position.y = 0.02;

    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 12), eyeMat);
    leftEye.position.set(-0.075, 0.03, 0.2);
    const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 12), eyeMat);
    rightEye.position.set(0.075, 0.03, 0.2);

    headGroup.add(headMesh, hairMesh, leftEye, rightEye);
    avatar.add(headGroup);

    // Left Arm + Articulated 5-Finger Hand
    const lArmGroup = new THREE.Group();
    lArmGroup.position.set(-0.37, 1.24, 0);
    const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.062, 0.56, 16), shirtMat);
    lUpper.position.y = -0.26;
    const lHand = createArticulatedHand(skinMat, true);
    lHand.position.y = -0.58;
    lArmGroup.add(lUpper, lHand);
    avatar.add(lArmGroup);

    // Right Arm + Articulated 5-Finger Hand
    const rArmGroup = new THREE.Group();
    rArmGroup.position.set(0.37, 1.24, 0);
    const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.062, 0.56, 16), shirtMat);
    rUpper.position.y = -0.26;
    const rHand = createArticulatedHand(skinMat, false);
    rHand.position.y = -0.58;
    rArmGroup.add(rUpper, rHand);
    avatar.add(rArmGroup);

    let animTime = 0;
    let lastTs = performance.now();
    let rafId = 0;

    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTs) / 1000, 0.1);
      lastTs = now;

      if (playingRef.current) {
        animTime = (animTime + dt * speedRef.current * 0.65) % 1;
      }

      const kfs = keyframesRef.current;
      if (kfs.length >= 2) {
        let prev = kfs[0];
        let next = kfs[kfs.length - 1];
        for (let i = 0; i < kfs.length - 1; i++) {
          if (animTime >= kfs[i].t && animTime <= kfs[i + 1].t) {
            prev = kfs[i];
            next = kfs[i + 1];
            break;
          }
        }
        const span = Math.max(next.t - prev.t, 0.001);
        const alpha = Math.min(Math.max((animTime - prev.t) / span, 0), 1);

        lArmGroup.rotation.set(
          lerp(prev.lArm[0], next.lArm[0], alpha),
          lerp(prev.lArm[1], next.lArm[1], alpha),
          lerp(prev.lArm[2], next.lArm[2], alpha)
        );
        rArmGroup.rotation.set(
          lerp(prev.rArm[0], next.rArm[0], alpha),
          lerp(prev.rArm[1], next.rArm[1], alpha),
          lerp(prev.rArm[2], next.rArm[2], alpha)
        );
        headGroup.rotation.set(
          lerp(prev.head[0], next.head[0], alpha),
          lerp(prev.head[1], next.head[1], alpha),
          lerp(prev.head[2], next.head[2], alpha)
        );
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      renderer.dispose();
    };
  }, []);

  const bgClass =
    backgroundTheme === "dark"
      ? "bg-[#1a1829]"
      : backgroundTheme === "white"
        ? "bg-white"
        : "bg-[#F3F0FF]";

  if (webglError) {
    return (
      <div className={`flex h-full w-full items-center justify-center rounded-2xl border border-[#8065D8]/20 ${bgClass} p-6 text-center`}>
        <p className="text-sm text-[#74738A]">
          3D WebGL preview is unavailable on this device. Please refer to the sign description and hand configuration below.
        </p>
      </div>
    );
  }

  return <div ref={containerRef} className={`h-full w-full rounded-2xl border border-[#8065D8]/15 ${bgClass}`} />;
}
