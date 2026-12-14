import { useEffect, useRef } from "react";

const LABELS = ["Python", "UI/UX", "Guitar", "Spanish", "Calculus", "Video Editing"];

export default function Constellation() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let stars = [];
    let nodes = [];
    let width = 0;
    let height = 0;
    let compact = false;
    let mouse = { x: 0, y: 0 };
    let raf = 0;

    const layout = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      compact = width < 768;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, width) * dpr;
      canvas.height = Math.max(1, height) * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = compact ? 70 : Math.min(260, Math.floor((width * height) / 7000));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.35 + 0.2,
        phase: Math.random() * Math.PI * 2,
        speed: 0.12 + Math.random() * 0.42,
        drift: (Math.random() - 0.5) * 0.18,
      }));

      nodes = LABELS.map((label, index) => ({
        label: compact ? "" : label,
        x: width * (0.08 + ((index * 0.17) % 0.84)),
        y: height * (0.12 + ((index * 0.23) % 0.72)),
        phase: index * 0.9,
        vx: (index % 2 === 0 ? 1 : -1) * (0.08 + (index % 3) * 0.04),
        vy: (index % 3 === 0 ? 1 : -1) * (0.06 + (index % 2) * 0.04),
      }));
      for (let index = 0; index < (compact ? 8 : 36); index += 1) {
        const angle = index * 1.17;
        nodes.push({
          label: "",
          x: width * (0.04 + ((Math.cos(angle) + 1) / 2) * 0.92),
          y: height * (0.06 + ((Math.sin(angle * 1.6) + 1) / 2) * 0.88),
          phase: index + 3,
          vx: Math.cos(angle) * 0.12,
          vy: Math.sin(angle * 1.3) * 0.1,
        });
      }
    };

    const draw = (time) => {
      ctx.clearRect(0, 0, width, height);
      const clouds = [
        [width * 0.18, height * 0.28, Math.min(width, height) * 0.38],
        [width * 0.78, height * 0.48, Math.min(width, height) * 0.46],
        [width * 0.48, height * 0.82, Math.min(width, height) * 0.3],
      ];
      clouds.forEach(([cx, cy, radius]) => {
        const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
        glow.addColorStop(0, "rgba(255,255,255,0.05)");
        glow.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
      });

      const shiftX = reduced ? 0 : (mouse.x - width / 2) * 0.018;
      const shiftY = reduced ? 0 : (mouse.y - height / 2) * 0.018;

      stars.forEach((star) => {
        if (!reduced) {
          star.y -= star.speed * 0.4;
          star.x += star.drift;
          if (star.y < -4) star.y = height + 4;
          if (star.x < -4) star.x = width + 4;
          if (star.x > width + 4) star.x = -4;
        }
        const twinkle = reduced ? 0.65 : 0.35 + Math.sin(time / 800 + star.phase) * 0.4;
        ctx.fillStyle = `rgba(226,226,226,${twinkle})`;
        ctx.beginPath();
        ctx.arc(star.x + shiftX, star.y + shiftY, star.r, 0, Math.PI * 2);
        ctx.fill();
      });

      const points = nodes.map((node) => {
        if (!reduced) {
          node.x += node.vx;
          node.y += node.vy;
          if (node.x < 24 || node.x > width - 24) node.vx *= -1;
          if (node.y < 24 || node.y > height - 24) node.vy *= -1;
          const dx = mouse.x - node.x;
          const dy = mouse.y - node.y;
          const distance = Math.hypot(dx, dy);
          if (distance < 200 && distance > 1) {
            node.x += (dx / distance) * 0.18;
            node.y += (dy / distance) * 0.18;
          }
        }
        const drift = reduced ? 0 : Math.sin(time / 1700 + node.phase) * 5;
        return { ...node, x: node.x + drift + shiftX, y: node.y + shiftY };
      });

      ctx.lineWidth = 1;
      for (let i = 0; i < points.length; i += 1) {
        for (let j = i + 1; j < points.length; j += 1) {
          const dx = points[i].x - points[j].x;
          const dy = points[i].y - points[j].y;
          const distance = Math.hypot(dx, dy);
          if (distance > (compact ? 96 : 150)) continue;
          ctx.strokeStyle = `rgba(210,210,210,${(1 - distance / 150) * 0.32})`;
          ctx.beginPath();
          ctx.moveTo(points[i].x, points[i].y);
          ctx.lineTo(points[j].x, points[j].y);
          ctx.stroke();
        }
      }

      points.forEach((point) => {
        ctx.beginPath();
        ctx.fillStyle = point.label ? "#f5f5f5" : "rgba(220,220,220,0.85)";
        ctx.shadowColor = "rgba(255,255,255,0.55)";
        ctx.shadowBlur = reduced ? 0 : 10;
        ctx.arc(point.x, point.y, point.label ? 3.2 : 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        if (point.label) {
          ctx.fillStyle = "rgba(245,245,245,0.72)";
          ctx.font = "600 12px Outfit, sans-serif";
          ctx.fillText(point.label, point.x + 8, point.y - 8);
        }
      });

      if (!reduced) raf = requestAnimationFrame(draw);
    };

    layout();
    raf = requestAnimationFrame(draw);
    const onResize = () => layout();
    const onMove = (event) => {
      mouse = { x: event.clientX, y: event.clientY };
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onMove);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return <canvas ref={ref} className="pointer-events-none fixed inset-0 z-0 h-full w-full" aria-hidden="true" />;
}
