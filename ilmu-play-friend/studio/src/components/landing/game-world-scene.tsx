"use client";

import { useMemo, useRef, useState, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Group, Mesh } from "three";

// ---------------------------------------------------------------------------
// ILMUplay game-world scene — the visual identity of the landing page.
// A purple & orange wau kite flies over floating islands, layered mountains,
// clouds and coins. Real-time 3D is reserved for this single hero scene;
// everything else on the page is lightweight DOM/SVG.
// ---------------------------------------------------------------------------

const BRAND = {
  navy: "#191936",
  blue: "#2855E8",
  lavender: "#A78BFA",
  orange: "#FFB86B",
  white: "#FFFFFF",
  islandGreen: "#3E8E62",
  islandSoil: "#5B4A8A",
};

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// ---------------------------------------------------------------------------
// The Wau kite — purple and orange, the hero of the world.
// ---------------------------------------------------------------------------

function WauKite3D({ reducedMotion }: { reducedMotion: boolean }) {
  const group = useRef<Group>(null);
  const tail = useRef<Group[]>([]);

  const sailGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 1.5);
    shape.lineTo(1.05, 0.32);
    shape.lineTo(0, -1.55);
    shape.lineTo(-1.05, 0.32);
    shape.closePath();
    return new THREE.ShapeGeometry(shape, 12);
  }, []);

  const crestGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.55, 0.95);
    shape.quadraticCurveTo(0, 1.65, 0.55, 0.95);
    shape.quadraticCurveTo(0, 1.35, -0.55, 0.95);
    return new THREE.ShapeGeometry(shape, 8);
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (group.current && !reducedMotion) {
      group.current.position.y = 0.7 + Math.sin(t * 0.75) * 0.22;
      group.current.rotation.z = Math.sin(t * 0.6) * 0.07;
      group.current.rotation.y = 0.15 + Math.sin(t * 0.4) * 0.12;
    }
    tail.current.forEach((seg, i) => {
      if (seg && !reducedMotion) {
        seg.rotation.x = Math.sin(t * 1.8 - i * 0.55) * 0.3;
      }
    });
  });

  return (
    <group ref={group} position={[0, 0.7, 0]} scale={1.35}>
      {/* Purple main sail */}
      <mesh geometry={sailGeo}>
        <meshStandardMaterial color="#8B5CF6" side={THREE.DoubleSide} roughness={0.5} />
      </mesh>
      {/* Orange wing panel */}
      <mesh geometry={sailGeo} scale={[0.66, 0.52, 1]} position={[0, 0.72, 0.012]}>
        <meshStandardMaterial color={BRAND.orange} side={THREE.DoubleSide} roughness={0.45} />
      </mesh>
      {/* Head crest */}
      <mesh geometry={crestGeo} position={[0, 0.28, 0.015]}>
        <meshStandardMaterial color={BRAND.orange} side={THREE.DoubleSide} roughness={0.45} />
      </mesh>
      {/* Ribs */}
      {[-0.72, 0, 0.72].map((x) => (
        <mesh key={x} position={[x * 0.95, x === 0 ? 0 : 0.03, 0.02]}>
          <boxGeometry args={[0.05, x === 0 ? 2.9 : 0.48, 0.02]} />
          <meshStandardMaterial color="#F1ECFF" roughness={0.6} />
        </mesh>
      ))}
      {/* Friendly face */}
      <mesh position={[-0.13, 0.42, 0.03]}>
        <circleGeometry args={[0.05, 12]} />
        <meshStandardMaterial color={BRAND.navy} />
      </mesh>
      <mesh position={[0.13, 0.42, 0.03]}>
        <circleGeometry args={[0.05, 12]} />
        <meshStandardMaterial color={BRAND.navy} />
      </mesh>
      <mesh position={[0, 0.31, 0.03]}>
        <torusGeometry args={[0.11, 0.026, 8, 16, Math.PI]} />
        <meshStandardMaterial color={BRAND.navy} />
      </mesh>
      {/* Ribbon tail alternating orange/white */}
      {Array.from({ length: 6 }).map((_, i) => (
        <group
          key={i}
          ref={(el) => {
            if (el) tail.current[i] = el;
          }}
          position={[0, -1.55 - i * 0.27, 0]}
        >
          <mesh>
            <boxGeometry args={[0.5 - i * 0.05, 0.15, 0.015]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? BRAND.orange : "#F1ECFF"}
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
// Floating island — soil cone with green top.
// ---------------------------------------------------------------------------

function Island({
  position,
  scale = 1,
  reducedMotion,
}: {
  position: [number, number, number];
  scale?: number;
  reducedMotion: boolean;
}) {
  const group = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (group.current && !reducedMotion) {
      group.current.position.y =
        position[1] + Math.sin(clock.getElapsedTime() * 0.5 + position[0]) * 0.12;
      group.current.rotation.y += 0.0015;
    }
  });
  return (
    <group ref={group} position={position} scale={scale}>
      {/* Green meadow top */}
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[0.85, 0.8, 0.28, 10]} />
        <meshStandardMaterial color={BRAND.islandGreen} roughness={0.9} />
      </mesh>
      {/* Soil underside */}
      <mesh position={[0, -0.75, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.8, 1.5, 10]} />
        <meshStandardMaterial color={BRAND.islandSoil} roughness={0.85} />
      </mesh>
      {/* Little tree */}
      <mesh position={[0.25, 0.55, 0]}>
        <cylinderGeometry args={[0.05, 0.06, 0.3, 6]} />
        <meshStandardMaterial color="#6B4A2E" />
      </mesh>
      <mesh position={[0.25, 0.85, 0]}>
        <coneGeometry args={[0.3, 0.55, 8]} />
        <meshStandardMaterial color="#2E7D4F" roughness={0.8} />
      </mesh>
      {/* Tiny crystal */}
      <mesh position={[-0.3, 0.45, 0.1]}>
        <octahedronGeometry args={[0.14]} />
        <meshStandardMaterial
          color={BRAND.lavender}
          emissive={BRAND.lavender}
          emissiveIntensity={0.4}
          roughness={0.2}
        />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Coin, cloud, code-block (reused shapes)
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
    mesh.current.rotation.y = t * 1.5;
    mesh.current.position.y = position[1] + Math.sin(t * 1.1) * 0.15;
  });
  return (
    <group position={position}>
      <mesh ref={mesh}>
        <cylinderGeometry args={[0.26, 0.26, 0.06, 20]} />
        <meshStandardMaterial
          color={BRAND.orange}
          metalness={0.6}
          roughness={0.25}
          emissive="#7a4f18"
          emissiveIntensity={0.15}
        />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.32, 10, 10]} />
        <meshBasicMaterial color={BRAND.orange} transparent opacity={0.13} />
      </mesh>
    </group>
  );
}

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
    const rand = seeded(Math.round(position[0] * 1000 + 11));
    return Array.from({ length: 4 }).map((_, i) => ({
      x: (i - 1.5) * 0.52 + rand() * 0.18,
      y: rand() * 0.14,
      r: 0.3 + rand() * 0.2,
    }));
  }, [position]);
  useFrame(({ clock }) => {
    if (!group.current || reducedMotion) return;
    group.current.position.x =
      position[0] + Math.sin(clock.getElapsedTime() * speed) * 0.9;
  });
  return (
    <group ref={group} position={position}>
      {puffs.map((p, i) => (
        <mesh key={i} position={[p.x, p.y, 0]}>
          <sphereGeometry args={[p.r, 14, 14]} />
          <meshStandardMaterial color={BRAND.white} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

const CODE_LABELS = ["+", "if", "{ }", "1", "loop", "="];

function CodeBlock3D({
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
    group.current.position.y = position[1] + Math.sin(t * 0.85 + position[0]) * 0.2;
    group.current.rotation.z = Math.sin(t * 0.45 + position[1]) * 0.12;
  });
  return (
    <group ref={group} position={position}>
      <mesh>
        <boxGeometry args={[0.52, 0.38, 0.16]} />
        <meshStandardMaterial
          color={BRAND.navy}
          roughness={0.35}
          emissive={BRAND.blue}
          emissiveIntensity={0.3}
        />
      </mesh>
      <LabelSprite label={label} />
    </group>
  );
}

function LabelSprite({ label }: { label: string }) {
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
    return new THREE.CanvasTexture(canvas);
  }, [label]);
  return (
    <mesh position={[0, 0, 0.1]}>
      <planeGeometry args={[0.52, 0.38]} />
      <meshBasicMaterial map={texture} transparent />
    </mesh>
  );
}

// ---------------------------------------------------------------------------
// Mountains + sun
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
    shape.moveTo(-16, 0);
    let x = -16;
    while (x < 16) {
      const peak = height * (0.5 + rand() * 0.5);
      const next = x + 2.2 + rand() * 2;
      shape.quadraticCurveTo(x + 1.1, peak, next, 0);
      x = next;
    }
    shape.lineTo(16, -3);
    shape.lineTo(-16, -3);
    shape.closePath();
    return new THREE.ShapeGeometry(shape, 8);
  }, [z, height]);
  return (
    <mesh geometry={geometry} position={[0, y, z]}>
      <meshStandardMaterial color={color} side={THREE.DoubleSide} roughness={1} />
    </mesh>
  );
}

function Sun() {
  const mesh = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (mesh.current) mesh.current.rotation.z = clock.getElapsedTime() * 0.04;
  });
  return (
    <group position={[5.6, 3.6, -7]}>
      <mesh ref={mesh}>
        <circleGeometry args={[0.95, 32]} />
        <meshBasicMaterial color={BRAND.orange} />
      </mesh>
      <mesh>
        <circleGeometry args={[1.35, 32]} />
        <meshBasicMaterial color={BRAND.orange} transparent opacity={0.22} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Mouse parallax rig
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
      group.current.rotation.y, target.current.x * 0.14, 0.05
    );
    group.current.rotation.x = THREE.MathUtils.lerp(
      group.current.rotation.x, -target.current.y * 0.07, 0.05
    );
  });
  return <group ref={group}>{children}</group>;
}

// ---------------------------------------------------------------------------
// The composed world
// ---------------------------------------------------------------------------

export default function GameWorldScene({
  reducedMotion,
}: {
  reducedMotion: boolean;
}) {
  const [dpr, setDpr] = useState(1.5);
  useEffect(() => {
    setDpr(window.matchMedia("(max-width: 768px)").matches ? 1 : 1.5);
  }, []);

  return (
    <Canvas
      camera={{ position: [0, 0.7, 8.5], fov: 44 }}
      dpr={dpr}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ background: "transparent" }}
    >
      <ambientLight intensity={0.9} />
      <directionalLight position={[5, 7, 4]} intensity={1.2} />
      <pointLight position={[-6, 2, 3]} intensity={0.4} color={BRAND.lavender} />

      <ParallaxRig reducedMotion={reducedMotion}>
        <Sun />
        {/* Layered blue mountains */}
        <MountainRidge color="#7FB3FF" z={-8} height={3.0} y={-0.4} />
        <MountainRidge color="#5A8DE8" z={-6} height={2.4} y={-1.1} />
        <MountainRidge color="#3D6BD0" z={-4} height={1.8} y={-2.0} />

        {/* Clouds */}
        <Cloud position={[-4.4, 2.4, -2.5]} speed={0.11} reducedMotion={reducedMotion} />
        <Cloud position={[3.6, 3.2, -4.5]} speed={0.08} reducedMotion={reducedMotion} />
        <Cloud position={[-2.4, 3.8, -5.5]} speed={0.06} reducedMotion={reducedMotion} />

        {/* Floating islands */}
        <Island position={[-4.6, 1.2, -1.5]} scale={0.9} reducedMotion={reducedMotion} />
        <Island position={[4.7, 2.0, -2.5]} scale={0.7} reducedMotion={reducedMotion} />
        <Island position={[3.2, -1.0, 0.5]} scale={0.55} reducedMotion={reducedMotion} />

        {/* The kite — focal point */}
        <WauKite3D reducedMotion={reducedMotion} />

        {/* Coins */}
        <Coin position={[-2.7, 1.1, 0.8]} delay={0} reducedMotion={reducedMotion} />
        <Coin position={[2.8, 0.6, 1.0]} delay={1.3} reducedMotion={reducedMotion} />
        <Coin position={[-1.8, -0.3, 1.3]} delay={2.6} reducedMotion={reducedMotion} />
        <Coin position={[2.0, 1.9, -0.5]} delay={4.0} reducedMotion={reducedMotion} />
        <Coin position={[-3.6, 2.2, -1.0]} delay={5.2} reducedMotion={reducedMotion} />

        {/* Code blocks */}
        <CodeBlock3D position={[-3.8, 0.4, 1.1]} label={CODE_LABELS[0]} reducedMotion={reducedMotion} />
        <CodeBlock3D position={[4.1, -0.2, 0.4]} label={CODE_LABELS[1]} reducedMotion={reducedMotion} />
        <CodeBlock3D position={[-4.9, 2.6, -2.0]} label={CODE_LABELS[2]} reducedMotion={reducedMotion} />
        <CodeBlock3D position={[2.4, 2.8, -1.6]} label={CODE_LABELS[3]} reducedMotion={reducedMotion} />
        <CodeBlock3D position={[5.3, 1.6, -2.5]} label={CODE_LABELS[4]} reducedMotion={reducedMotion} />
        <CodeBlock3D position={[-2.2, -1.2, 1.8]} label={CODE_LABELS[5]} reducedMotion={reducedMotion} />

        {/* Rolling foreground hill */}
        <MountainRidge color="#2E7D4F" z={2} height={0.9} y={-3.6} />
      </ParallaxRig>
    </Canvas>
  );
}

// Re-export small pieces used by the broken-game demo scene.
export { Coin, Cloud, WauKite3D, MountainRidge, Sun, ParallaxRig, CodeBlock3D, LabelSprite };
