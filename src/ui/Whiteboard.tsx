import { useEffect, useRef, useState, type ReactNode } from "react";

/** 1本の線。点は 0〜1 の割合で持つ（画面の大きさが変わっても、くずれない） */
export type Stroke = { color: string; width: number; erase: boolean; pts: [number, number][] };

const PENS = [
  { color: "#1e2638", label: "くろの ペン" },
  { color: "#e5484d", label: "あかの ペン" },
  { color: "#2f7de0", label: "あおの ペン" },
];

/** ホワイトボード。問題を見ながら、指で計算や図をかいて考える。開いている間は、制限時間が止まる */
export function Whiteboard({ title, strokes, onChange, onClose }: { title: ReactNode; strokes: Stroke[]; onChange: (s: Stroke[]) => void; onClose: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [pen, setPen] = useState<{ color: string; erase: boolean }>({ color: PENS[0].color, erase: false });
  const [grid, setGrid] = useState(true);
  const drawing = useRef<Stroke | null>(null);
  const all = useRef(strokes);
  all.current = strokes;

  const paint = () => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, c.width, c.height);
    for (const s of drawing.current ? [...all.current, drawing.current] : all.current) {
      ctx.globalCompositeOperation = s.erase ? "destination-out" : "source-over";
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width * (window.devicePixelRatio || 1);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      s.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * c.width, y * c.height) : ctx.moveTo(x * c.width, y * c.height)));
      if (s.pts.length === 1) ctx.lineTo(s.pts[0][0] * c.width + 0.1, s.pts[0][1] * c.height);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = "source-over";
  };

  // 大きさに合わせて、かき直す
  useEffect(() => {
    const c = canvas.current!;
    const fit = () => {
      const r = c.getBoundingClientRect();
      const k = window.devicePixelRatio || 1;
      c.width = Math.round(r.width * k);
      c.height = Math.round(r.height * k);
      paint();
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(c);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(paint, [strokes]);

  const at = (e: React.PointerEvent): [number, number] => {
    const r = canvas.current!.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  };
  return (
    <div className="board-wrap" role="dialog" aria-label="ホワイトボード">
      <div className="wb-q">{title}</div>
      <div className="wb-tools">
        {PENS.map((p) => (
          <button key={p.color} type="button" className="wb-pen" aria-label={p.label} aria-pressed={!pen.erase && pen.color === p.color} onClick={() => setPen({ color: p.color, erase: false })}>
            <i style={{ background: p.color }} />
          </button>
        ))}
        <button type="button" aria-pressed={pen.erase} onClick={() => setPen({ ...pen, erase: true })}>
          けしゴム
        </button>
        <button type="button" onClick={() => onChange(strokes.slice(0, -1))} disabled={!strokes.length}>
          ↩ もどす
        </button>
        <button type="button" onClick={() => onChange([])} disabled={!strokes.length}>
          ぜんぶ けす
        </button>
        <button type="button" aria-pressed={grid} onClick={() => setGrid(!grid)}>
          マス目
        </button>
        <button type="button" className="wb-close" onClick={onClose}>
          答えを 入れる ▶
        </button>
      </div>
      <canvas
        ref={canvas}
        className={`wb-canvas${grid ? " grid" : ""}`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drawing.current = { color: pen.color, width: pen.erase ? 28 : 4, erase: pen.erase, pts: [at(e)] };
          paint();
        }}
        onPointerMove={(e) => {
          if (!drawing.current) return;
          drawing.current.pts.push(at(e));
          paint();
        }}
        onPointerUp={() => {
          if (drawing.current) onChange([...all.current, drawing.current]);
          drawing.current = null;
        }}
        onPointerCancel={() => {
          drawing.current = null;
          paint();
        }}
      />
    </div>
  );
}
