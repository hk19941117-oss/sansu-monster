import { useEffect, useState } from "react";

/** メッセージを1文字ずつ出す。「モンスターの動き」がオフの時は、すぐ全部出す */
export function Typed({ text }: { text: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (document.querySelector(".app.still")) return setN(text.length);
    setN(0);
    const id = setInterval(() => setN((k) => (k >= text.length ? (clearInterval(id), k) : k + 1)), 26);
    return () => clearInterval(id);
  }, [text]);
  return (
    <span className="typed" aria-label={text}>
      <span aria-hidden>{text.slice(0, n)}</span>
      <span className="rest" aria-hidden>
        {text.slice(n)}
      </span>
    </span>
  );
}
