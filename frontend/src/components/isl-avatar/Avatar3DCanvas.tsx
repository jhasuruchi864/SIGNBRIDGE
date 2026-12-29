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
    if (cameraPreset === "front") {
      cam.position.set(0, 1.4, 3.2);
      cam.lookAt(0, 1.1, 0);
    } else if (cameraPreset === "side") {
      cam.position.set(2.6, 1.4, 1.8);
      cam.lookAt(0, 1.1, 0);
    } else if (cameraPreset === "hands") {
      cam.position.set(0, 1.15, 1.7);
      cam.lookAt(0, 1.0, 0);
    }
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

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 400;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgHex =
      backgroundTheme === "dark"
        ? 0x13121d
        : backgroundTheme === "white"
        ? 0xffffff
        : 0xf3f0ff;
    scene.background = new THREE.Color(bgHex);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 50);
    camera.position.set(0, 1.4, 3.2);
    camera.lookAt(0, 1.1, 0);
    cameraRef.current = camera;

    const ambient = new THREE.AmbientLight(0xffffff, 0.85);
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
    dirLight.position.set(2, 4, 3);
    scene.add(ambient, dirLight);

    // Articulated Upper-Body Human Avatar
    const avatar = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c2a8 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0x8065d8 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x242337 });

    // Torso
    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.24, 0.78, 20),
      shirtMat
    );
    torso.position.y = 0.9;
    avatar.add(torso);

    // Head Group
    const headGroup = new THREE.Group();
    headGroup.position.y = 1.48;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 24, 24), skinMat);
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
      hairMat
    );
    hair.position.y = 0.02;
    headGroup.add(head, hair);
    avatar.add(headGroup);

    // Left Arm + Hand
    const lArmGroup = new THREE.Group();
    lArmGroup.position.set(-0.34, 1.22, 0);
    const lUpper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.05, 0.48, 12),
      shirtMat
    );
    lUpper.position.y = -0.22;
    const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.13, 0.04), skinMat);
    lHand.position.y = -0.5;
    lArmGroup.add(lUpper, lHand);
    avatar.add(lArmGroup);

    // Right Arm + Hand
    const rArmGroup = new THREE.Group();
    rArmGroup.position.set(0.34, 1.22, 0);
    const rUpper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.05, 0.48, 12),
      shirtMat
    );
    rUpper.position.y = -0.22;
    const rHand = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.13, 0.04), skinMat);
    rHand.position.y = -0.5;
    rArmGroup.add(rUpper, rHand);
    avatar.add(rArmGroup);

    scene.add(avatar);

    let progress = 0;
    let lastTime = performance.now();
    let frameId = 0;

    const animate = (now: number) => {
      frameId = requestAnimationFrame(animate);
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      const kfs = keyframesRef.current;
      if (playingRef.current && kfs.length >= 2) {
        progress = (progress + dt * 0.45 * speedRef.current) % 1;
        let idx = 0;
        while (idx < kfs.length - 2 && kfs[idx + 1].t < progress) {
          idx++;
        }
        const a = kfs[idx];
        const b = kfs[idx + 1];
        const span = Math.max(0.001, b.t - a.t);
        const alpha = Math.min(1, Math.max(0, (progress - a.t) / span));

        lArmGroup.rotation.set(
          THREE.MathUtils.lerp(a.lArm[0], b.lArm[0], alpha),
          THREE.MathUtils.lerp(a.lArm[1], b.lArm[1], alpha),
          THREE.MathUtils.lerp(a.lArm[2], b.lArm[2], alpha)
        );
        rArmGroup.rotation.set(
          THREE.MathUtils.lerp(a.rArm[0], b.rArm[0], alpha),
          THREE.MathUtils.lerp(a.rArm[1], b.rArm[1], alpha),
          THREE.MathUtils.lerp(a.rArm[2], b.rArm[2], alpha)
        );
        headGroup.rotation.set(
          THREE.MathUtils.lerp(a.head[0], b.head[0], alpha),
          THREE.MathUtils.lerp(a.head[1], b.head[1], alpha),
          THREE.MathUtils.lerp(a.head[2], b.head[2], alpha)
        );
      }

      renderer.render(scene, camera);
    };
    frameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(frameId);
      renderer.dispose();
    };
  }, [backgroundTheme]);

  if (webglError) {
    return (
      <div className="flex h-80 items-center justify-center rounded-2xl border border-border bg-background p-6 text-center text-sm text-muted-foreground">
        WebGL is unavailable in this browser. Please use the written ISL sign description and verified reference guide below.
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="h-80 sm:h-96 w-full overflow-hidden rounded-2xl border border-border"
      aria-label="Interactive 3D ISL Avatar Canvas"
    />
  );
}
