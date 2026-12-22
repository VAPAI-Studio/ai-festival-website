import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Logo } from "./f27/Logo";
import { openDialog, useGoTo } from "../lib/f27";
import { siteConfig } from "../config/site";

const SECTIONS = [
  ["edition27", "f27.nav27"],
  ["films", "f27.nav.films"],
  ["awards", "f27.nav.winners"],
  ["gallery", "f27.nav.gallery"],
  ["speakers", "f27.nav.speakers"],
  ["jury", "f27.nav.jury"],
] as const;

export function Header() {
  const { t, i18n } = useTranslation();
  const goTo = useGoTo();
  const [open, setOpen] = useState(false);
  const spanish = (i18n.resolvedLanguage || i18n.language || "en").startsWith("es");

  useEffect(() => {
    document.documentElement.lang = spanish ? "es" : "en";
  }, [spanish]);

  // The open menu closes on any click outside the burger, or on Escape.
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!(e.target as Element).closest(".burger")) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <header className={open ? "f27-header open" : "f27-header"}>
      <button className="brand" aria-label="Sticks n’ Festival" onClick={() => goTo("hero")}>
        <Logo />
      </button>
      <nav id="menu" className="f27-nav">
        {SECTIONS.map(([id, key]) => (
          <button key={id} onClick={() => goTo(id)}>{t(key)}</button>
        ))}
        <button onClick={() => openDialog("visit")}>{t("f27.nav.visit")}</button>
      </nav>
      <div className="f27-right">
        <a className="iglink" href={siteConfig.links.instagram} target="_blank" rel="noopener" aria-label="Instagram">
          <i className="ig" aria-hidden="true" />
        </a>
        <button
          className="language"
          aria-label={t("f27.nav.switchLang")}
          onClick={() => i18n.changeLanguage(spanish ? "en" : "es")}
        >
          <span className="globe" />
          <b>{spanish ? "ES" : "EN"}</b>
        </button>
        <button
          className="burger"
          aria-label={t("f27.nav.menu")}
          aria-controls="menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <i />
          <i />
        </button>
      </div>
    </header>
  );
}
