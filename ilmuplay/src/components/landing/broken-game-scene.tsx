"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Group, Mesh } from "three";

// ---------------------------------------------------------------------------
// The Broken Game — a tiny playable 3D demo for section 2.
// The visitor FLIES the wau with the cursor (or arrow keys); touching the
// coin collects it. Score stays 0 (bug!) until the code is fixed.
// ---------------------------------------------------------------------------

const BRAND = {
  navy: "#191936",
  lavender: "#A78BFA",
  orange: "#FFB86B",
};

export type DemoPhase = "ready" | "bug-shown" | "fixed" | "scored";

// Shared pilot state — cursor target within the stage, key nudges.
const pilot = {
  target: new THREE.Vector3(0, 0, 0),
  pointer: null as { x: number; y: number } | null,
  keys: new Set<string>(),
};

/** Cursor + arrow-key control bound to the stage canvas. */
function useWauPilot(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    let canvas: HTMLCanvasElement | null = null;
    let timer: ReturnType<typeof setInterval> | null = null;

    const onMove = (e: PointerEvent) => {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      // Map to world coords for camera z=4.2 fov=40: visible height ≈ 3.06,
      // width scales with the canvas aspect.
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      const worldH = 3.06;
      const worldW = worldH * (rect.width / rect.height);
      pilot.pointer = {
        x: THREE.MathUtils.clamp(nx * (worldW / 2), -2.6, 2.6),
        y: THREE.MathUtils.clamp(ny * (worldH / 2), -1.35, 1.35),
      };
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
        pilot.keys.add(e.key);
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => pilot.keys.delete(e.key);

    // The canvas mounts lazily inside Suspense — poll until it exists.
    const tryBind = () => {
      canvas = document.querySelector<HTMLCanvasElement>(
        '[data-testid="broken-game-stage"] canvas'
      );
      if (canvas) {
        if (timer) clearInterval(timer);
        canvas.addEventListener("pointermove", onMove);
        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("keyup", onKeyUp);
      }
    };
    tryBind();
    if (!canvas) timer = setInterval(tryBind, 200);

    return () => {
      if (timer) clearInterval(timer);
      if (canvas) canvas.removeEventListener("pointermove", onMove);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      pilot.pointer = null;
      pilot.keys.clear();
    };
  }, [enabled]);
}

function MiniWau({
  collecting,
  kiteRef,
}: {
  collecting: boolean;
  kiteRef: React.RefObject<Group | null>;
}) {
  const vel = useRef(new THREE.Vector3());

  useFrame(({ clock }, delta) => {
    const group = kiteRef.current;
    if (!group) return;
    const t = clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);

    // Target: cursor/keys position; after collecting, glide back home.
    if (collecting) {
      pilot.target.set(0, -0.1, 0);
    } else if (pilot.pointer) {
      pilot.target.set(pilot.pointer.x, pilot.pointer.y, 0);
    } else {
      // Idle hover until the visitor moves the mouse.
      pilot.target.set(Math.sin(t * 0.5) * 0.5, 0.05 + Math.sin(t * 0.8) * 0.1, 0);
    }
    // Arrow keys nudge the target.
    const speed = 2.4 * dt;
    if (pilot.keys.has("ArrowLeft")) {
      pilot.target.x -= speed;
      pilot.pointer = null;
    }
    if (pilot.keys.has("ArrowRight")) {
      pilot.target.x += speed;
      pilot.pointer = null;
    }
    if (pilot.keys.has("ArrowUp")) {
      pilot.target.y += speed;
      pilot.pointer = null;
    }
    if (pilot.keys.has("ArrowDown")) {
      pilot.target.y -= speed;
      pilot.pointer = null;
    }
    pilot.target.x = THREE.MathUtils.clamp(pilot.target.x, -2.6, 2.6);
    pilot.target.y = THREE.MathUtils.clamp(pilot.target.y, -1.35, 1.35);

    // Glide with velocity easing.
    const desired = new THREE.Vector3().subVectors(pilot.target, group.position);
    const dist = desired.length();
    desired.normalize().multiplyScalar(Math.min(dist * 5, 5));
    vel.current.lerp(desired, 1 - Math.exp(-5 * dt));
    group.position.addScaledVector(vel.current, dt);

    // Bank into turns + gentle life.
    group.rotation.z = THREE.MathUtils.lerp(
      group.rotation.z,
      -vel.current.x * 0.12 + Math.sin(t * 1.4) * 0.05,
      1 - Math.exp(-4 * dt)
    );
    group.rotation.y = THREE.MathUtils.lerp(
      group.rotation.y,
      vel.current.x * 0.08,
      1 - Math.exp(-4 * dt)
    );
  });

  return (
    <group ref={kiteRef}>
      <SailGroup />
    </group>
  );
}

function SailGroup() {
  const sailShape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0.55);
    s.lineTo(0.42, 0.12);
    s.lineTo(0, -0.6);
    s.lineTo(-0.42, 0.12);
    s.closePath();
    return [s] as [THREE.Shape];
  }, []);
  const crestShape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.22, 0.34);
    s.quadraticCurveTo(0, 0.62, 0.22, 0.34);
    s.quadraticCurveTo(0, 0.48, -0.22, 0.34);
    return [s] as [THREE.Shape];
  }, []);

  return (
    <group>
      <mesh>
        <shapeGeometry args={sailShape} />
        <meshStandardMaterial color={BRAND.lavender} side={THREE.DoubleSide} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.28, 0.01]}>
        <shapeGeometry args={crestShape} />
        <meshStandardMaterial color={BRAND.orange} side={THREE.DoubleSide} roughness={0.45} />
      </mesh>
      <mesh position={[-0.06, 0.16, 0.02]}>
        <circleGeometry args={[0.022, 8]} />
        <meshStandardMaterial color={BRAND.navy} />
      </mesh>
      <mesh position={[0.06, 0.16, 0.02]}>
        <circleGeometry args={[0.022, 8]} />
        <meshStandardMaterial color={BRAND.navy} />
      </mesh>
      {Array.from({ length: 4 }).map((_, i) => (
        <mesh key={i} position={[0, -0.62 - i * 0.12, 0]}>
          <boxGeometry args={[0.2 - i * 0.02, 0.07, 0.01]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? BRAND.orange : "#F1ECFF"}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
    </group>
  );
}

function DemoCoin({
  collected,
  kiteRef,
  onCollected,
}: {
  collected: boolean;
  kiteRef: React.RefObject<Group | null>;
  onCollected: () => void;
}) {
  const mesh = useRef<Mesh>(null);
  const fired = useRef(false);

  useFrame(({ clock }) => {
    if (mesh.current && !collected) {
      mesh.current.rotation.y = clock.getElapsedTime() * 2;
      mesh.current.position.y = Math.sin(clock.getElapsedTime() * 1.6) * 0.08;
    }
    // Collision: the kite reaching the coin collects it.
    if (!collected && !fired.current && kiteRef.current) {
      const k = kiteRef.current.position;
      const dx = k.x - 1.45;
      const dy = k.y - 0.5;
      if (Math.sqrt(dx * dx + dy * dy) < 0.5) {
        fired.current = true;
        onCollected();
      }
    }
    // Re-arm the collision once the coin is back (after fixing / reset).
    if (collected && fired.current) fired.current = false;
  });

  return (
    <group position={[1.45, 0.5, 0]}>
      <mesh ref={mesh} visible={!collected}>
        <cylinderGeometry args={[0.22, 0.22, 0.06, 20]} />
        <meshStandardMaterial
          color={BRAND.orange}
          metalness={0.6}
          roughness={0.25}
          emissive="#7a4f18"
          emissiveIntensity={0.25}
        />
      </mesh>
      {!collected && (
        <mesh>
          <sphereGeometry args={[0.3, 10, 10]} />
          <meshBasicMaterial color={BRAND.orange} transparent opacity={0.18} />
        </mesh>
      )}
    </group>
  );
}

export default function BrokenGameScene({
  collected,
  collecting,
  pilotEnabled,
  onCollected,
}: {
  collected: boolean;
  collecting: boolean;
  pilotEnabled: boolean;
  onCollected: () => void;
}) {
  const kiteRef = useRef<Group>(null);
  useWauPilot(pilotEnabled);

  return (
    <Canvas
      camera={{ position: [0, 0, 4.2], fov: 40 }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true }}
      style={{ background: "transparent" }}
    >
      <ambientLight intensity={0.95} />
      <directionalLight position={[3, 5, 3]} intensity={1.1} />
      <MiniWau collecting={collecting} kiteRef={kiteRef} />
      <DemoCoin collected={collected} kiteRef={kiteRef} onCollected={onCollected} />
    </Canvas>
  );
}
