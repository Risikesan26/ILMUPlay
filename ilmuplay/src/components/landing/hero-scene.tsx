"use client";

import { useMemo, useRef, useState, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Group, Mesh } from "three";

// ---------------------------------------------------------------------------
// ILMUplay hero 3D scene: a Malaysian wau kite floating over a layered
// landscape with coins, clouds and floating code blocks. Real-time 3D is
// reserved for this one interactive centrepiece; the rest of the landing
// page uses lightweight CSS/SVG depth.
// ---------------------------------------------------------------------------

/** Deterministic pseudo-random so the scene is stable between renders. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const BRAND = {
  navy: "#191936",
  blue: "#2855E8",
  lavender: "#A78BFA",
  lightLavender: "#F1ECFF",
  orange: "#FFB86B",
  white: "#FFFFFF",
};

// ---------------------------------------------------------------------------
// The Wau kite — crescent-moon shaped traditional Malaysian kite.
// ---------------------------------------------------------------------------

function WauKite({
  reducedMotion,
}: {
  reducedMotion: boolean;
}) {
  const group = useRef<Group>(null);
  const tailSegs = useRef<Group[]>([]);

  // Kite sail: diamond body via a custom shape.
  const sailGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 1.6); // top point
    shape.lineTo(1.1, 0.35); // right wing
    shape.lineTo(0, -1.6); // tail point
    shape.lineTo(-1.1, 0.35); // left wing
    shape.closePath();
    return new THREE.ShapeGeometry(shape, 12);
  }, []);

  // Head crest (wau bulan's moon-curve).
  const crestGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.55, 1.05);
    shape.quadraticCurveTo(0, 1.75, 0.55, 1.05);
    shape.quadraticCurveTo(0, 1.45, -0.55, 1.05);
    return new THREE.ShapeGeometry(shape, 8);
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (group.current) {
      if (!reducedMotion) {
        group.current.rotation.z = Math.sin(t * 0.6) * 0.08;
        group.current.position.y = Math.sin(t * 0.8) * 0.18;
        // Gentle sway facing the wind.
        group.current.rotation.y = 0.12 + Math.sin(t * 0.4) * 0.1;
      }
    }
    // Tail ripples like a ribbon.
    tailSegs.current.forEach((seg, i) => {
      if (seg && !reducedMotion) {
        seg.rotation.x = Math.sin(t * 2 - i * 0.6) * 0.25;
      }
    });
  });

  return (
    <group ref={group}>
      {/* Main sail — primary blue */}
      <mesh geometry={sailGeo}>
        <meshStandardMaterial
          color={BRAND.blue}
          side={THREE.DoubleSide}
          roughness={0.55}
        />
      </mesh>
      {/* Coloured panels (lavender top wing) */}
      <mesh geometry={sailGeo} scale={[0.62, 0.5, 1]} position={[0, 0.86, 0.012]}>
        <meshStandardMaterial
          color={BRAND.lavender}
          side={THREE.DoubleSide}
          roughness={0.5}
        />
      </mesh>
      {/* Head crest */}
      <mesh geometry={crestGeo} position={[0, 0.35, 0.015]}>
        <meshStandardMaterial
          color={BRAND.lavender}
          side={THREE.DoubleSide}
          roughness={0.5}
        />
      </mesh>
      {/* Decorative ribs */}
      {[-0.75, 0, 0.75].map((x) => (
        <mesh key={x} position={[x * 0.9, x === 0 ? 0 : 0.05, 0.02]}>
          <boxGeometry args={[0.045, x === 0 ? 3.0 : 0.5, 0.02]} />
          <meshStandardMaterial color={BRAND.lightLavender} roughness={0.6} />
        </mesh>
      ))}
      {/* Eye — friendly face dot on the crest */}
      <mesh position={[-0.14, 0.5, 0.03]}>
        <circleGeometry args={[0.05, 12]} />
        <meshStandardMaterial color={BRAND.navy} />
      </mesh>
      <mesh position={[0.14, 0.5, 0.03]}>
        <circleGeometry args={[0.05, 12]} />
        <meshStandardMaterial color={BRAND.navy} />
      </mesh>
      {/* Smile */}
      <mesh position={[0, 0.38, 0.03]}>
        <torusGeometry args={[0.12, 0.028, 8, 16, Math.PI]} />
        <meshStandardMaterial color={BRAND.navy} />
      </mesh>
      {/* Ribbon tail */}
      {Array.from({ length: 6 }).map((_, i) => (
        <group
          key={i}
          ref={(el) => {
            if (el) tailSegs.current[i] = el;
          }}
          position={[0, -1.6 - i * 0.28, 0]}
        >
          <mesh>
            <boxGeometry args={[0.5 - i * 0.05, 0.16, 0.015]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? BRAND.orange : BRAND.lavender}
              side={THREE.DoubleSide}
              roughness={0.6}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Spinning golden coin
// ---------------------------------------------------------------------------

function Coin({
  position,
  delay,
  reducedMotion,
}: {
  position: [number, number, number];
  delay: number;
  reducedMotion: boolean;
}) {
  const mesh = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (!mesh.current || reducedMotion) return;
    const t = clock.getElapsedTime() + delay;
    mesh.current.rotation.y = t * 1.4;
    mesh.current.position.y = position[1] + Math.sin(t * 1.2) * 0.14;
  });
  return (
    <group position={position}>
      <mesh ref={mesh}>
        <cylinderGeometry args={[0.28, 0.28, 0.06, 24]} />
        <meshStandardMaterial
          color={BRAND.orange}
          metalness={0.55}
          roughness={0.3}
          emissive="#8a5a20"
          emissiveIntensity={0.12}
        />
      </mesh>
      {/* Static glow halo so coins read at small sizes */}
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[0.34, 12, 12]} />
        <meshBasicMaterial color={BRAND.orange} transparent opacity={0.14} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Fluffy cloud (spheres cluster)
// ---------------------------------------------------------------------------

function Cloud({
  position,
  speed,
  reducedMotion,
}: {
  position: [number, number, number];
  speed: number;
  reducedMotion: boolean;
}) {
  const group = useRef<Group>(null);
  const puffs = useMemo(() => {
    const rand = seeded(Math.round(position[0] * 1000 + 7));
    return Array.from({ length: 4 }).map((_, i) => ({
      x: (i - 1.5) * 0.55 + rand() * 0.2,
      y: rand() * 0.16,
      r: 0.32 + rand() * 0.22,
    }));
  }, [position]);

  useFrame(({ clock }) => {
    if (!group.current || reducedMotion) return;
    const t = clock.getElapsedTime() * speed;
    group.current.position.x = position[0] + Math.sin(t) * 0.8;
  });

  return (
    <group ref={group} position={position}>
      {puffs.map((p, i) => (
        <mesh key={i} position={[p.x, p.y, 0]}>
          <sphereGeometry args={[p.r, 16, 16]} />
          <meshStandardMaterial color={BRAND.white} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Floating code block (little puzzle-piece of programming)
// ---------------------------------------------------------------------------

const CODE_LABELS = ["+", "if", "{ }", "1", "loop"];

function CodeBlock({
  position,
  label,
  reducedMotion,
}: {
  position: [number, number, number];
  label: string;
  reducedMotion: boolean;
}) {
  const group = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!group.current || reducedMotion) return;
    const t = clock.getElapsedTime();
    group.current.position.y = position[1] + Math.sin(t * 0.9 + position[0]) * 0.22;
    group.current.rotation.z = Math.sin(t * 0.5 + position[1]) * 0.12;
  });
  return (
    <group ref={group} position={position}>
      <mesh>
        <boxGeometry args={[0.55, 0.4, 0.18]} />
        <meshStandardMaterial
          color={BRAND.navy}
          roughness={0.4}
          emissive={BRAND.blue}
          emissiveIntensity={0.25}
        />
      </mesh>
      <BlockLabel label={label} />
    </group>
  );
}

/** A label sprite drawn on canvas (kept crisp without loading fonts). */
function BlockLabel({ label }: { label: string }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 96;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#F1ECFF";
    ctx.font = "bold 44px Nunito, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 64, 52);
    const tex = new THREE.CanvasTexture(canvas);
    return tex;
  }, [label]);
  return (
    <mesh position={[0, 0, 0.11]}>
      <planeGeometry args={[0.55, 0.4]} />
      <meshBasicMaterial map={texture} transparent />
    </mesh>
  );
}

// ---------------------------------------------------------------------------
// Layered mountains + hills backdrop
// ---------------------------------------------------------------------------

function MountainRidge({
  color,
  z,
  height,
  y,
}: {
  color: string;
  z: number;
  height: number;
  y: number;
}) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    const rand = seeded(Math.round(z * 100 + height * 50));
    shape.moveTo(-14, 0);
    let x = -14;
    while (x < 14) {
      const peak = height * (0.5 + rand() * 0.5);
      const next = x + 2 + rand() * 2;
      shape.quadraticCurveTo(x + 1, peak, next, 0);
      x = next;
    }
    shape.lineTo(14, -3);
    shape.lineTo(-14, -3);
    shape.closePath();
    return new THREE.ShapeGeometry(shape, 8);
  }, [z, height]);

  return (
    <mesh geometry={geometry} position={[0, y, z]}>
      <meshStandardMaterial color={color} side={THREE.DoubleSide} roughness={1} />
    </mesh>
  );
}

// ---------------------------------------------------------------------------
// Sun with soft rays
// ---------------------------------------------------------------------------

function Sun() {
  const mesh = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (mesh.current) mesh.current.rotation.z = clock.getElapsedTime() * 0.05;
  });
  return (
    <group position={[5.2, 3.4, -6]}>
      <mesh ref={mesh}>
        <circleGeometry args={[0.9, 32]} />
        <meshBasicMaterial color={BRAND.orange} />
      </mesh>
      <mesh>
        <circleGeometry args={[1.25, 32]} />
        <meshBasicMaterial color={BRAND.orange} transparent opacity={0.25} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Mouse parallax rig — moves the whole scene subtly with the pointer.
// ---------------------------------------------------------------------------

function ParallaxRig({
  children,
  reducedMotion,
}: {
  children: React.ReactNode;
  reducedMotion: boolean;
}) {
  const group = useRef<Group>(null);
  const target = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (reducedMotion) return;
    const onMove = (e: PointerEvent) => {
      target.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      target.current.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, [reducedMotion]);

  useFrame(() => {
    if (!group.current || reducedMotion) return;
    group.current.rotation.y = THREE.MathUtils.lerp(
      group.current.rotation.y,
      target.current.x * 0.12,
      0.05
    );
    group.current.rotation.x = THREE.MathUtils.lerp(
      group.current.rotation.x,
      -target.current.y * 0.06,
      0.05
    );
  });

  return <group ref={group}>{children}</group>;
}

// ---------------------------------------------------------------------------
// The composed scene
// ---------------------------------------------------------------------------

export default function HeroScene({ reducedMotion }: { reducedMotion: boolean }) {
  const [dpr, setDpr] = useState(1.5);

  useEffect(() => {
    // Lower pixel ratio on small screens for performance.
    const isSmall = window.matchMedia("(max-width: 768px)").matches;
    setDpr(isSmall ? 1 : 1.5);
  }, []);

  return (
    <Canvas
      camera={{ position: [0, 0.6, 8], fov: 42 }}
      dpr={dpr}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ background: "transparent" }}
    >
      <ambientLight intensity={0.85} />
      <directionalLight position={[4, 6, 4]} intensity={1.1} castShadow={false} />
      <pointLight position={[-5, 2, 3]} intensity={0.35} color={BRAND.lavender} />

      <ParallaxRig reducedMotion={reducedMotion}>
        {/* Environment */}
        <Sun />
        <MountainRidge color="#C9B8F5" z={-7} height={2.6} y={-0.6} />
        <MountainRidge color="#A78BFA" z={-5} height={2.0} y={-1.2} />
        <MountainRidge color="#6D5BD0" z={-3} height={1.5} y={-2.0} />
        <Cloud position={[-4.2, 2.2, -2]} speed={0.12} reducedMotion={reducedMotion} />
        <Cloud position={[3.4, 3.0, -4]} speed={0.09} reducedMotion={reducedMotion} />
        <Cloud position={[-2.2, 3.6, -5]} speed={0.07} reducedMotion={reducedMotion} />

        {/* Hero kite */}
        <group position={[0, 0.7, 0]} scale={1.25}>
          <WauKite reducedMotion={reducedMotion} />
        </group>

        {/* Coins orbiting the flight path */}
        <Coin position={[-2.6, 0.9, 0.6]} delay={0} reducedMotion={reducedMotion} />
        <Coin position={[2.7, 0.4, 0.9]} delay={1.3} reducedMotion={reducedMotion} />
        <Coin position={[-1.7, -0.4, 1.2]} delay={2.6} reducedMotion={reducedMotion} />
        <Coin position={[1.9, 1.5, -0.4]} delay={4.1} reducedMotion={reducedMotion} />

        {/* Floating code blocks */}
        <CodeBlock position={[-3.4, 1.8, -0.5]} label={CODE_LABELS[0]} reducedMotion={reducedMotion} />
        <CodeBlock position={[3.8, -0.5, 0.2]} label={CODE_LABELS[1]} reducedMotion={reducedMotion} />
        <CodeBlock position={[-4.0, 0.2, 1.0]} label={CODE_LABELS[2]} reducedMotion={reducedMotion} />
        <CodeBlock position={[2.2, 2.4, -1.2]} label={CODE_LABELS[3]} reducedMotion={reducedMotion} />
        <CodeBlock position={[4.4, 1.4, -2.0]} label={CODE_LABELS[4]} reducedMotion={reducedMotion} />

        {/* Rolling foreground hill */}
        <MountainRidge color="#22A06B" z={1.5} height={0.8} y={-3.2} />
      </ParallaxRig>
    </Canvas>
  );
}
