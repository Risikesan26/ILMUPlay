"use client";

import { useEffect, useRef } from "react";

// ---------------------------------------------------------------------------
// The Broken Game — crisp 60fps HTML5 Canvas mini-game for Section 2.
// Students fly a detailed Wau Bulan kite with cursor, touch, or arrow keys
// into a glowing Star Coin. Score stays 0 (bug!) until they fix the code.
// ---------------------------------------------------------------------------

export type DemoPhase = "ready" | "bug-shown" | "fixed" | "scored";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

const STARS = Array.from({ length: 28 }, (_, i) => ({
  x: ((i * 137) % 100) / 100,
  y: ((i * 73) % 72) / 100,
  r: 1 + (i % 3) * 0.6,
  phase: i * 0.7,
}));

export default function BrokenGameScene({
  collected,
  collecting,
  pilotEnabled,
  fixed = false,
  onCollected,
}: {
  collected: boolean;
  collecting: boolean;
  pilotEnabled: boolean;
  fixed?: boolean;
  onCollected: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({
    collected,
    collecting,
    pilotEnabled,
    fixed,
    onCollected,
  });

  useEffect(() => {
    stateRef.current = { collected, collecting, pilotEnabled, fixed, onCollected };
  }, [collected, collecting, pilotEnabled, fixed, onCollected]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let width = canvas.clientWidth || 720;
    let height = canvas.clientHeight || 320;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      if (!canvas) return;
      width = canvas.clientWidth || 720;
      height = canvas.clientHeight || 320;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // Kite physics state (normalized-ish in pixel space)
    const kite = {
      x: width * 0.24,
      y: height * 0.54,
      vx: 0,
      vy: 0,
      tilt: 0,
    };
    let pointer: { x: number; y: number } | null = null;
    const keys = new Set<string>();
    const trail: { x: number; y: number; alpha: number }[] = [];
    const particles: Particle[] = [];
    const popups: FloatingText[] = [];
    let fired = false;
    let lastTime = performance.now();

    const spawnBurst = (cx: number, cy: number, isGood: boolean) => {
      const palette = isGood
        ? ["#FFC93C", "#22A06B", "#34D399", "#FFF3C4"]
        : ["#E45858", "#A78BFA", "#FFB86B", "#FFFFFF"];
      for (let i = 0; i < 24; i++) {
        const angle = (Math.PI * 2 * i) / 24 + Math.random() * 0.25;
        const speed = 70 + Math.random() * 140;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0.75 + Math.random() * 0.35,
          maxLife: 1.0,
          color: palette[i % palette.length],
          size: 3 + Math.random() * 3.5,
        });
      }
      popups.push({
        x: cx,
        y: cy - 16,
        text: isGood ? "+1 SCORE!" : "+0?! BUG!",
        color: isGood ? "#34D399" : "#FF6B6B",
        life: 1.15,
      });
    };

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      pointer = {
        x: Math.max(36, Math.min(width - 36, clientX - rect.left)),
        y: Math.max(36, Math.min(height - 36, clientY - rect.top)),
      };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!stateRef.current.pilotEnabled) return;
      updatePointer(e.clientX, e.clientY);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!stateRef.current.pilotEnabled) return;
      updatePointer(e.clientX, e.clientY);
    };
    const onPointerLeave = () => {
      pointer = null;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (!stateRef.current.pilotEnabled) return;
      if (
        ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "w", "a", "s", "d"].includes(
          e.key
        )
      ) {
        keys.add(e.key);
        if (e.key.startsWith("Arrow")) e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key);

    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    const drawWau = (
      x: number,
      y: number,
      tilt: number,
      time: number
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tilt);

      // Soft glow
      ctx.fillStyle = "rgba(167, 139, 250, 0.22)";
      ctx.beginPath();
      ctx.arc(0, 0, 38, 0, Math.PI * 2);
      ctx.fill();

      // Animated ribbons
      const wave1 = Math.sin(time * 7) * 6;
      const wave2 = Math.cos(time * 7) * 6;
      ctx.lineCap = "round";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#FFC93C";
      ctx.beginPath();
      ctx.moveTo(-4, 24);
      ctx.quadraticCurveTo(-8 + wave1, 38, -5 - wave2, 52);
      ctx.stroke();

      ctx.strokeStyle = "#2BBFA3";
      ctx.beginPath();
      ctx.moveTo(4, 24);
      ctx.quadraticCurveTo(8 - wave1, 38, 5 + wave2, 52);
      ctx.stroke();

      // Main upper sail
      const grad = ctx.createLinearGradient(-26, -28, 26, 20);
      grad.addColorStop(0, "#A78BFA");
      grad.addColorStop(0.55, "#6D4AFF");
      grad.addColorStop(1, "#3B21B8");

      ctx.fillStyle = grad;
      ctx.strokeStyle = "#F1ECFF";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.quadraticCurveTo(22, -18, 30, -4);
      ctx.quadraticCurveTo(14, 4, 0, 14);
      ctx.quadraticCurveTo(-14, 4, -30, -4);
      ctx.quadraticCurveTo(-22, -18, 0, -28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner orange wing
      ctx.fillStyle = "#F4711C";
      ctx.beginPath();
      ctx.moveTo(0, -21);
      ctx.quadraticCurveTo(14, -12, 20, -4);
      ctx.lineTo(0, 5);
      ctx.lineTo(-20, -4);
      ctx.quadraticCurveTo(-14, -12, 0, -21);
      ctx.closePath();
      ctx.fill();

      // Crescent lower tail (Wau Bulan)
      ctx.fillStyle = "#2BBFA3";
      ctx.strokeStyle = "#E6FFFA";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, 8);
      ctx.quadraticCurveTo(18, 10, 22, 23);
      ctx.quadraticCurveTo(10, 18, 0, 28);
      ctx.quadraticCurveTo(-10, 18, -22, 23);
      ctx.quadraticCurveTo(-18, 10, 0, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cute eyes & smile
      ctx.fillStyle = "#191936";
      ctx.beginPath();
      ctx.arc(-6, -8, 2.3, 0, Math.PI * 2);
      ctx.arc(6, -8, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#191936";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -4, 4.5, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();

      ctx.restore();
    };

    const drawCoin = (cx: number, cy: number, time: number) => {
      const pulse = 1 + Math.sin(time * 4) * 0.08;
      const spinWidth = Math.max(0.25, Math.abs(Math.cos(time * 2.4)));

      // Outer target ring
      ctx.save();
      ctx.strokeStyle = "rgba(255, 201, 60, 0.35)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy, 32 * pulse, time, time + Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Glow
      const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 34);
      glow.addColorStop(0, "rgba(255, 201, 60, 0.5)");
      glow.addColorStop(1, "rgba(255, 201, 60, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.fill();

      // Spinning coin body
      ctx.save();
      ctx.translate(cx, cy + Math.sin(time * 3) * 4);
      ctx.scale(spinWidth, 1);

      const coinGrad = ctx.createLinearGradient(-16, -16, 16, 16);
      coinGrad.addColorStop(0, "#FFE58F");
      coinGrad.addColorStop(0.5, "#FFC93C");
      coinGrad.addColorStop(1, "#E67E22");
      ctx.fillStyle = coinGrad;
      ctx.strokeStyle = "#FFF7DF";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Star emblem
      ctx.fillStyle = "#FFF7DF";
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a1 = (i * 2 * Math.PI) / 5 - Math.PI / 2;
        const a2 = a1 + Math.PI / 5;
        const r1 = 8;
        const r2 = 3.5;
        if (i === 0) ctx.moveTo(Math.cos(a1) * r1, Math.sin(a1) * r1);
        else ctx.lineTo(Math.cos(a1) * r1, Math.sin(a1) * r1);
        ctx.lineTo(Math.cos(a2) * r2, Math.sin(a2) * r2);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const render = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const t = now / 1000;
      const st = stateRef.current;

      // Re-arm collision when coin reappears
      if (st.collected && fired) {
        fired = false;
      }

      const coinX = width * 0.77;
      const coinY = height * 0.44;

      // Update kite movement
      let targetX = width * 0.26 + Math.sin(t * 1.1) * 18;
      let targetY = height * 0.54 + Math.cos(t * 1.4) * 12;

      if (st.collecting) {
        targetX = width * 0.28;
        targetY = height * 0.55;
      } else if (pointer && st.pilotEnabled) {
        targetX = pointer.x;
        targetY = pointer.y;
      }

      if (st.pilotEnabled) {
        const keySpeed = 280 * dt;
        if (keys.has("ArrowLeft") || keys.has("a")) {
          pointer = null;
          kite.x -= keySpeed;
          targetX = kite.x;
        }
        if (keys.has("ArrowRight") || keys.has("d")) {
          pointer = null;
          kite.x += keySpeed;
          targetX = kite.x;
        }
        if (keys.has("ArrowUp") || keys.has("w")) {
          pointer = null;
          kite.y -= keySpeed;
          targetY = kite.y;
        }
        if (keys.has("ArrowDown") || keys.has("s")) {
          pointer = null;
          kite.y += keySpeed;
          targetY = kite.y;
        }
      }

      const dx = targetX - kite.x;
      const dy = targetY - kite.y;
      kite.vx += (dx * 6.5 - kite.vx) * (1 - Math.exp(-8 * dt));
      kite.vy += (dy * 6.5 - kite.vy) * (1 - Math.exp(-8 * dt));
      kite.x = Math.max(30, Math.min(width - 30, kite.x + kite.vx * dt));
      kite.y = Math.max(34, Math.min(height - 34, kite.y + kite.vy * dt));
      kite.tilt += (Math.max(-0.35, Math.min(0.35, kite.vx * 0.0018)) - kite.tilt) * 0.15;

      // Trail
      trail.push({ x: kite.x, y: kite.y, alpha: 0.75 });
      if (trail.length > 18) trail.shift();
      for (const p of trail) p.alpha *= 0.91;

      // Collision check
      if (!st.collected && !fired && st.pilotEnabled) {
        const dist = Math.hypot(kite.x - coinX, kite.y - coinY);
        if (dist < 42) {
          fired = true;
          spawnBurst(coinX, coinY, st.fixed);
          st.onCollected();
        }
      }

      // Draw frame
      ctx.save();
      ctx.scale(dpr, dpr);

      // Sky background
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, "#15193D");
      bg.addColorStop(0.6, "#23255B");
      bg.addColorStop(1, "#2F2C6B");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Twinkling stars
      for (const s of STARS) {
        const alpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2 + s.phase));
        ctx.fillStyle = `rgba(255, 247, 226, ${alpha})`;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Drifting clouds
      ctx.fillStyle = "rgba(255, 255, 255, 0.07)";
      const c1 = ((t * 14) % (width + 160)) - 80;
      const c2 = ((t * 9 + width * 0.5) % (width + 180)) - 90;
      for (const [cx, cy, r] of [
        [c1, height * 0.25, 26],
        [c1 + 22, height * 0.23, 20],
        [c2, height * 0.62, 24],
        [c2 + 24, height * 0.64, 18],
      ]) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, r * 1.6, r * 0.75, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Distant hills
      ctx.fillStyle = "#19193A";
      ctx.beginPath();
      ctx.moveTo(0, height);
      ctx.lineTo(0, height * 0.82);
      ctx.quadraticCurveTo(width * 0.25, height * 0.68, width * 0.5, height * 0.8);
      ctx.quadraticCurveTo(width * 0.78, height * 0.9, width, height * 0.76);
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();

      // Dotted flight path hint when ready
      if (!st.collected && st.pilotEnabled && !pointer) {
        ctx.save();
        ctx.strokeStyle = "rgba(255, 201, 60, 0.24)";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 8]);
        ctx.beginPath();
        ctx.moveTo(kite.x + 32, kite.y);
        ctx.quadraticCurveTo(width * 0.52, height * 0.3, coinX - 30, coinY);
        ctx.stroke();
        ctx.restore();
      }

      // Stardust trail
      for (let i = 0; i < trail.length; i++) {
        const p = trail[i];
        ctx.fillStyle = `rgba(167, 139, 250, ${p.alpha * 0.45})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3 + (i / trail.length) * 6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Coin
      if (!st.collected) {
        drawCoin(coinX, coinY, t);
      }

      // Wau Kite
      drawWau(kite.x, kite.y, kite.tilt, t);

      // Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 120 * dt;
        p.life -= dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Floating "+0?! BUG!" or "+1 SCORE!" popups
      for (let i = popups.length - 1; i >= 0; i--) {
        const pop = popups[i];
        pop.y -= 28 * dt;
        pop.life -= dt;
        if (pop.life <= 0) {
          popups.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.min(1, pop.life * 1.4);
        ctx.font = "900 18px Nunito, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="h-full w-full cursor-crosshair touch-none block"
      aria-label="Interactive Wau Bulan mini-game: fly the kite into the coin"
    />
  );
}
