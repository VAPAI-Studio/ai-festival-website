import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { siteConfig } from "../../config/site";
import { closeOnBackdrop, onDialog, VENUE_MAP, type DialogId } from "../../lib/f27";

export function Dialogs() {
  const { t } = useTranslation();
  const list = (key: string) => {
    const v = t(key, { returnObjects: true });
    return Array.isArray(v) ? (v as string[]) : [];
  };
  const callRef = useRef<HTMLDialogElement>(null);
  const visitRef = useRef<HTMLDialogElement>(null);

  useEffect(() => onDialog((id: DialogId) => (id === "openCall" ? callRef : visitRef).current?.showModal()), []);

  return (
    <>
      <dialog ref={callRef} className="f27-dialog" aria-labelledby="calltitle" onClick={closeOnBackdrop}>
        <button className="close" aria-label={t("f27.ui.close")} onClick={() => callRef.current?.close()}>×</button>
        <span className="lbl">Sticks n’ Festival</span>
        <h2 id="calltitle">{t("f27.call.title")}</h2>
        <p>{t("f27.call.p1")}</p>
        <div className="callfacts">
          <div>
            <h3>{t("f27.call.prizesTitle")}</h3>
            <ul>{list("f27.call.prizes").map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
          <div>
            <h3>{t("f27.call.rulesTitle")}</h3>
            <ul>{list("f27.call.rules").map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
        </div>
        <p>{t("f27.call.p2")}</p>
        <a href={siteConfig.links.filmfreeway} className="cta" target="_blank" rel="noopener">{t("f27.call.cta")}</a>
      </dialog>

      <dialog ref={visitRef} className="f27-dialog" aria-labelledby="visittitle" onClick={closeOnBackdrop}>
        <button className="close" aria-label={t("f27.ui.close")} onClick={() => visitRef.current?.close()}>×</button>
        <span className="lbl">{t("f27.hero.dates")}</span>
        <h2 id="visittitle">{t("f27.visit.title")}</h2>
        <p>Life Cinemas Cultural Alfabeta<br />Miguel Barreiro 3231, Montevideo, Uruguay</p>
        <a className="maplink" target="_blank" rel="noopener" href={VENUE_MAP}>{t("f27.visit.map")}</a>
        <p>{t("f27.visit.note")}</p>
        <div className="choices">
          <a className="cta" href="/Sticks2027.ics" download>{t("f27.visit.calendar")}</a>
          <a className="maplink" href={siteConfig.links.instagram} rel="noopener" target="_blank">Instagram</a>
        </div>
      </dialog>
    </>
  );
}
