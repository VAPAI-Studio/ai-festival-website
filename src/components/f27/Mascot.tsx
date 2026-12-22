import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { MASCOT_SVG } from "./mascotSvg";

type Photo = { src: string; alt: string };

// Each press prints the next archive photo in this order.
const SEQUENCE = [3, 5, 0, 4, 8, 6, 1, 7, 2];

/**
 * N follows the pointer with its eyes and aims the camera.
 * Pressing it hops for 640 ms and prints a festival photo; the print opens the gallery.
 */
export function Mascot({ photos, onOpenPhoto }: { photos: Photo[]; onOpenPhoto: (index: number) => void }) {
  const { t } = useTranslation();
  const snapRef = useRef<HTMLButtonElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const counter = useRef(0);
  const timer = useRef(0);
  const [print, setPrint] = useState<number | null>(null);
  const [printKey, setPrintKey] = useState(0);

  useEffect(() => {
    const rig = svgRef.current;
    if (!rig) return;
    const look = rig.querySelector("#look");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let pointer: PointerEvent | null = null;

    const aim = () => {
      frame = 0;
      if (!pointer || !look) return;
      const r = rig.getBoundingClientRect();
      const x = pointer.clientX - r.left - 0.44 * r.width;
      const y = pointer.clientY - r.top - 0.26 * r.height;
      const reach = 0.28 * r.width;
      const k = 1 / Math.max(1, Math.hypot(x, y) / reach);
      look.setAttribute("transform", `translate(${Math.round((35 * x * k) / reach)} ${Math.round((25 * y * k) / reach)})`);
      rig.style.setProperty("--aim", `${Math.max(-14, Math.min(14, (-36 * y) / r.height))}deg`);
    };
    const reset = () => {
      look?.setAttribute("transform", "translate(-27 0)");
      rig.style.setProperty("--aim", "0deg");
    };
    const move = (e: PointerEvent) => {
      const hero = rig.closest(".f27-hero");
      if (motion.matches || e.pointerType === "touch" || hero?.classList.contains("quiet") || document.querySelector("dialog[open]")) return;
      pointer = e;
      if (!frame) frame = requestAnimationFrame(aim);
    };

    document.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", reset);
    motion.addEventListener("change", reset);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", reset);
      motion.removeEventListener("change", reset);
    };
  }, []);

  // Clicking elsewhere or pressing Escape puts the print away.
  useEffect(() => {
    if (print === null) return;
    const away = (e: MouseEvent) => {
      if (!(e.target as Element).closest(".art, dialog")) setPrint(null);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) setPrint(null);
    };
    document.addEventListener("click", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("click", away);
      document.removeEventListener("keydown", esc);
    };
  }, [print]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const snap = () => {
    const btn = snapRef.current;
    if (!btn || photos.length === 0) return;
    window.clearTimeout(timer.current);
    btn.classList.remove("shoot");
    void btn.offsetWidth;
    btn.classList.add("shoot");
    timer.current = window.setTimeout(() => btn.classList.remove("shoot"), 640);
    const next = SEQUENCE[counter.current++ % SEQUENCE.length] % photos.length;
    setPrint(next);
    setPrintKey((k) => k + 1);
  };

  return (
    <div className="art">
      <button ref={snapRef} className="snapper" onClick={snap} aria-label={t("f27.hero.snap")}>
        <svg
          ref={svgRef}
          xmlns="http://www.w3.org/2000/svg"
          viewBox="224 0 1200 946"
          aria-hidden="true"
          className="rig"
          dangerouslySetInnerHTML={{ __html: MASCOT_SVG }}
        />
        <span className="meet">
          <span className="shutter" />
          <span>{t("f27.hero.snap")}</span>
        </span>
      </button>
      {print !== null && photos[print] && (
        <button key={printKey} className="instant" onClick={() => onOpenPhoto(print)}>
          <img src={photos[print].src} alt={photos[print].alt} />
          <span>{t("f27.hero.print")}</span>
        </button>
      )}
    </div>
  );
}
