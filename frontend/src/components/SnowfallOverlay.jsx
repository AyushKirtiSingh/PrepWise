import { useEffect, useRef, useState } from "react";
import { useTheme } from "../context/ThemeContext";

const createFlake = (width, height, randomY = true) => {
  const size = 1.1 + Math.random() * 2.1; // subtle 1.1px - 3.2px radius
  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -10 - Math.random() * 40,
    r: size,
    // gentle fall speed proportional to flake size for subtle depth
    speedY: 16 + size * 10 + Math.random() * 14,
    driftAmp: 8 + Math.random() * 16,
    driftFreq: 0.35 + Math.random() * 0.55,
    windBase: (Math.random() - 0.5) * 6,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.34 + Math.random() * 0.36,
  };
};

const getFlakeCount = (width, height) => {
  const area = width * height;
  // ~1 flake per 24k px², gently clamped between 38 and 78
  return Math.max(38, Math.min(78, Math.round(area / 24000)));
};

const SnowfallOverlay = () => {
  const canvasRef = useRef(null);
  const isDarkRef = useRef(true);
  const flakesRef = useRef([]);
  const { isDark, snowEnabled } = useTheme();
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handleChange = (e) => setPrefersReducedMotion(e.matches);
    setPrefersReducedMotion(mq.matches);
    if (mq.addEventListener) {
      mq.addEventListener("change", handleChange);
      return () => mq.removeEventListener("change", handleChange);
    }
    mq.addListener(handleChange);
    return () => mq.removeListener(handleChange);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    if (!snowEnabled || prefersReducedMotion) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return undefined;
    }

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = null;
    let lastTime = performance.now();
    let elapsed = 0;

    const setupSize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const flakes = flakesRef.current;
      const targetCount = getFlakeCount(width, height);
      if (flakes.length === 0) {
        flakesRef.current = Array.from({ length: targetCount }, () =>
          createFlake(width, height, true)
        );
      } else if (flakes.length < targetCount) {
        while (flakes.length < targetCount) {
          flakes.push(createFlake(width, height, true));
        }
      } else if (flakes.length > targetCount) {
        flakes.length = targetCount;
      }
    };

    setupSize();

    const draw = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      ctx.clearRect(0, 0, width, height);
      const flakes = flakesRef.current;
      const dark = isDarkRef.current;

      for (let i = 0; i < flakes.length; i += 1) {
        const f = flakes[i];
        f.y += f.speedY * dt;
        const sway = Math.sin(elapsed * f.driftFreq + f.phase) * f.driftAmp * dt;
        f.x += f.windBase * dt + sway;

        if (f.y > height + 8) {
          flakes[i] = createFlake(width, height, false);
          continue;
        }
        if (f.x > width + 12) f.x = -10;
        if (f.x < -12) f.x = width + 10;

        if (dark) {
          // Crisp, soft translucent white on dark obsidian background
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(241, 245, 249, ${(f.alpha * 0.85).toFixed(3)})`;
          ctx.fill();
        } else {
          // Soft frosty slate-blue outer ring + pale ice highlight so flakes
          // read gently against warm beige/cream without vanishing
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(116, 134, 152, ${(f.alpha * 0.62).toFixed(3)})`;
          ctx.fill();

          if (f.r >= 1.6) {
            ctx.beginPath();
            ctx.arc(f.x - f.r * 0.2, f.y - f.r * 0.2, f.r * 0.48, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 255, 255, ${(f.alpha * 0.72).toFixed(3)})`;
            ctx.fill();
          }
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    const startLoop = () => {
      if (rafId !== null) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(draw);
    };

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const handleVisibility = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };

    window.addEventListener("resize", setupSize, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);

    if (!document.hidden) startLoop();

    return () => {
      stopLoop();
      window.removeEventListener("resize", setupSize);
      document.removeEventListener("visibilitychange", handleVisibility);
      ctx.clearRect(0, 0, width, height);
    };
  }, [snowEnabled, prefersReducedMotion]);

  if (!snowEnabled || prefersReducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100%",
        zIndex: 40,
        pointerEvents: "none",
      }}
    />
  );
};

export default SnowfallOverlay;
