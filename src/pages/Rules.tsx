import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { siteConfig } from "../config/site";

type Pair = [string, string];

export function Rules() {
  const { t } = useTranslation();
  const list = <T,>(key: string) => {
    const v = t(key, { returnObjects: true });
    return Array.isArray(v) ? (v as T[]) : [];
  };

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="home rules27">
      <section className="sec">
        <span className="lbl">{t("f27.rules.kicker")}</span>
        <h1>{t("f27.rules.title")}</h1>
        <p className="blurb">{t("f27.rules.intro")}</p>
        <a href={siteConfig.links.filmfreeway} className="cta" target="_blank" rel="noopener">{t("f27.rules.cta")}</a>
      </section>

      <section className="sec rules-grid">
        <div>
          <h2>{t("f27.rules.datesTitle")}</h2>
          <dl className="pairs">
            {list<Pair>("f27.rules.dates").map(([when, what]) => (
              <div key={when}>
                <dt>{when}</dt>
                <dd>{what}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <h2>{t("f27.rules.prizesTitle")}</h2>
          <dl className="pairs">
            {list<Pair>("f27.rules.prizes").map(([name, prize]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{prize}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="sec">
        <h2>{t("f27.rules.rulesTitle")}</h2>
        <ol className="rulelist">
          {list<string>("f27.rules.rules").map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ol>
      </section>

      <section className="sec">
        <h2>{t("f27.rules.howTitle")}</h2>
        <p className="blurb">{t("f27.rules.how")}</p>
        <a href={siteConfig.links.filmfreeway} className="cta" target="_blank" rel="noopener">{t("f27.rules.cta")}</a>
        <p className="blurb">
          {t("f27.rules.questions")} <a className="textlink" href={`mailto:${siteConfig.contact.email}`}>{siteConfig.contact.email}</a>
        </p>
      </section>
    </div>
  );
}
