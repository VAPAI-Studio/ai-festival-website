import { LOGO_PARTS } from "../../lib/f27";

/** The wordmark from its four original pieces. Stacked puts Festival under Sticks n'. */
export function Logo({ stacked = false }: { stacked?: boolean }) {
  return (
    <span className={stacked ? "logo stacked" : "logo"}>
      {LOGO_PARTS.map((src) => (
        <img key={src} src={src} alt="" />
      ))}
    </span>
  );
}
