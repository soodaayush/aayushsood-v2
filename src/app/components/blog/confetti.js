"use client";

import { useEffect, useRef, useState } from "react";
import styles from "../../styles/blog/confetti.module.css";

const GRAVITY = 900; // px/s²
const MAX_FALL_SPEED = 260; // px/s, so pieces flutter down instead of dropping
const FADE_AFTER = 3.5; // seconds
const FADE_TIME = 1;

const random = (min, max) => min + Math.random() * (max - min);

// One burst from each bottom corner, aimed up and towards the middle
function createPieces(width, height, colors) {
  const perSide = width < 600 ? 45 : 90;

  return Array.from({ length: perSide * 2 }, (_, i) => {
    const fromLeft = i % 2 === 0;
    return {
      x: fromLeft ? 0 : width,
      y: height,
      vx: (fromLeft ? 1 : -1) * width * random(0.05, 0.55),
      vy: -Math.sqrt(2 * GRAVITY * height * random(0.35, 0.95)),
      w: random(6, 10),
      h: random(9, 15),
      angle: random(0, Math.PI * 2),
      spin: random(-6, 6),
      flip: random(0, Math.PI * 2),
      flipSpeed: random(5, 12),
      color: colors[Math.floor(Math.random() * colors.length)],
    };
  });
}

// Plays once per visit, for posts with `confetti: true` in their frontmatter
export default function Confetti() {
  const canvasRef = useRef(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;

    const width = window.innerWidth;
    const height = window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * ratio;
    canvas.height = height * ratio;

    const tokens = getComputedStyle(document.documentElement);
    const colors = ["--accent", "--accent", "--ink", "--muted"].map((name) =>
      tokens.getPropertyValue(name).trim(),
    );
    const pieces = createPieces(width, height, colors);

    let frame;
    let last;
    let elapsed = 0;

    const draw = (now) => {
      // Capped so a slow frame or a background tab doesn't make pieces jump
      const dt = Math.min((now - (last ?? now)) / 1000, 0.033);
      last = now;
      elapsed += dt;

      if (elapsed >= FADE_AFTER + FADE_TIME) {
        setDone(true);
        return;
      }

      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = Math.min(
        1,
        (FADE_AFTER + FADE_TIME - elapsed) / FADE_TIME,
      );

      for (const piece of pieces) {
        piece.vy = Math.min(piece.vy + GRAVITY * dt, MAX_FALL_SPEED);
        piece.vx *= Math.exp(-0.6 * dt);
        piece.x += piece.vx * dt;
        piece.y += piece.vy * dt;
        piece.angle += piece.spin * dt;
        piece.flip += piece.flipSpeed * dt;

        ctx.save();
        ctx.translate(piece.x, piece.y);
        ctx.rotate(piece.angle);
        ctx.scale(1, Math.cos(piece.flip));
        ctx.fillStyle = piece.color;
        ctx.fillRect(-piece.w / 2, -piece.h / 2, piece.w, piece.h);
        ctx.restore();
      }

      frame = requestAnimationFrame(draw);
    };

    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  if (done) return null;

  return (
    <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
  );
}
