import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Logo } from "./f27/Logo";
import { siteConfig } from "../config/site";
import { openDialog, useGoTo, VENUE_MAP } from "../lib/f27";

export function Footer() {
  const { t } = useTranslation();
  const goTo = useGoTo();

  return (
    <footer className="f27-footer">
      <div className="footbrand">
        <button className="brand" aria-label="Sticks n’ Festival" onClick={() => goTo("hero")}>
          <Logo />
        </button>
        <p>
          {t("f27.footer.place")}
          <br />
          Montevideo, Uruguay
        </p>
        <a target="_blank" rel="noopener" href={VENUE_MAP}>{t("f27.footer.directions")}</a>
      </div>
      <div>
        <h3>{t("f27.footer.festival")}</h3>
        <button onClick={() => openDialog("openCall")}>{t("f27.footer.openCall")}</button>
        <button onClick={() => goTo("awards")}>{t("f27.footer.winners")}</button>
        <button onClick={() => goTo("films")}>{t("f27.footer.selection")}</button>
        <Link to="/rules">{t("f27.footer.rules")}</Link>
        <Link to="/faq">{t("f27.footer.faq")}</Link>
      </div>
      <div>
        <h3>{t("f27.footer.connect")}</h3>
        <a href={siteConfig.links.instagram} target="_blank" rel="noopener">Instagram</a>
        <a href={siteConfig.links.filmfreeway} target="_blank" rel="noopener">FilmFreeway</a>
        <a href={`mailto:${siteConfig.contact.email}`}>{siteConfig.contact.email}</a>
      </div>
      <div className="legal">
        <span>© 2027 Sticks n’ Festival</span>
        <a href={siteConfig.links.souts} target="_blank" rel="noopener">{t("f27.footer.organized")}</a>
      </div>
    </footer>
  );
}
