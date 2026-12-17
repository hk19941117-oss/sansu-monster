import { useEffect, useRef, type ReactNode } from "react";

const W = 240;
const H = 120;
/** ホームの背景。粗いマス目で描いて拡大する */
function paint(c: CanvasRenderingContext2D) {
  const box = (col: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  };
  ["#6cc3df", "#84cfe5", "#9fdbea", "#bde7ee", "#d9f2f0"].forEach((s, i) => box(s, 0, i * 15, W, 15));
  const cloud = (x: number, y: number) => {
    box("#ffffff", x + 4, y, 14, 3);
    box("#ffffff", x, y + 3, 26, 4);
    box("#e6f5f8", x + 2, y + 7, 22, 2);
  };
  cloud(24, 12);
  cloud(112, 6);
  cloud(190, 20);
  const hill = (col: string, baseY: number, amp: number, len: number, ph: number) => {
    for (let x = 0; x < W; x += 2) box(col, x, Math.round((baseY - amp * Math.sin(x / len + ph)) / 2) * 2, 2, H);
  };
  hill("#8fcf9a", 60, 10, 22, 0.6);
  hill("#5fb07a", 70, 7, 30, 2.4);
  box("#3f9463", 0, 82, W, H);
  box("#57ab6f", 0, 82, W, 2);
  for (let i = 0; i < 70; i++) {
    const x = (i * 53) % W;
    const y = 86 + ((i * 29) % 32);
    box(i % 3 ? "#2f7d55" : "#62b878", x, y, i % 2 ? 3 : 1, 1);
  }
  [[18, 92, "#ffc93c"], [44, 108, "#ffffff"], [206, 94, "#ffffff"], [222, 110, "#ffc93c"], [70, 96, "#ff8f8f"], [176, 110, "#ff8f8f"]].forEach(([x, y, col]) => {
    const [fx, fy, f] = [x as number, y as number, col as string];
    box(f, fx - 1, fy, 3, 1);
    box(f, fx, fy - 1, 1, 3);
    box("#2f7d55", fx, fy + 2, 1, 2);
  });
  c.fillStyle = "#2f7d55";
  for (let dx = -26; dx <= 26; dx++) c.fillRect(120 + dx, 102 - Math.round(Math.sqrt(1 - (dx / 27) ** 2) * 3), 1, Math.round(Math.sqrt(1 - (dx / 27) ** 2) * 6));
}

export function Scene({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (c) paint(c);
  }, []);
  return (
    <div className={`scene ${className}`}>
      <canvas ref={ref} width={W} height={H} aria-hidden="true" />
      {children}
    </div>
  );
}
