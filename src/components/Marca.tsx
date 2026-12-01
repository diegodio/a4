import { Link } from "react-router-dom";

export function Marca() {
  return (
    <Link to="/" className="flex items-center gap-1.5 font-semibold tracking-tight" aria-label="A4 — início">
      <span className="inline-flex h-6 w-5 items-center justify-center rounded-[3px] border border-foreground/70 bg-white text-[9px] font-bold text-[#1e3a5f]">
        A4
      </span>
      <span>A4</span>
    </Link>
  );
}
