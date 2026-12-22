import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { siteConfig } from "../config/site";
import partnersData from "../data/partners.json";
import juryData from "../data/jury.json";
import speakersData from "../data/speakers.json";
import filmsData from "../data/films.json";
import winnersData from "../data/winners.json";
import galleryData from "../data/gallery.json";
import { Logo } from "../components/f27/Logo";
import { Mascot } from "../components/f27/Mascot";
import { closeOnBackdrop, LOGO_PARTS, openDialog } from "../lib/f27";

type Film = (typeof filmsData)[number] & { outOfCompetition?: boolean };
type Group = "f" | "w" | "g";
type Shown = { src: string; alt: string; caption: string; film: number };

const TIERS = ["Gold", "Silver", "Apoya", "Media Partners", "Organiza", "Socios"];
const STORAGE_KEY = "sticks-postcard-2027";
const GROUP_SIZE: Record<"f" | "w" | "g", number> = { f: filmsData.length, w: winnersData.length, g: galleryData.length };

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function Headline({ id, title, stamp }: { id?: string; title: string; stamp: string }) {
  return (
    <div className="headline">
      <h2 id={id}>{title}</h2>
      <span className="stamp">{stamp}</span>
    </div>
  );
}

export function Home() {
  const { t } = useTranslation();
  const films = filmsData as Film[];
  const galleryAlts = t("f27.gallery.alts", { returnObjects: true }) as string[];
  const photos = useMemo(
    () => galleryData.map((p, i) => ({ src: p.src, alt: Array.isArray(galleryAlts) ? galleryAlts[i] ?? p.alt : p.alt })),
    [galleryAlts],
  );
  const tape = t("f27.tape", { returnObjects: true }) as string[];
  const tapeLine = Array.isArray(tape) ? [...tape, ...tape] : [];
  const nextDatesRaw = t("f27.next.dates", { returnObjects: true });
  const nextDates = Array.isArray(nextDatesRaw) ? (nextDatesRaw as [string, string][]) : [];

  // ---- Viewer: one lightbox for posters, winners and photos ----
  const viewerRef = useRef<HTMLDialogElement>(null);
  const [view, setView] = useState<{ group: Group; index: number } | null>(null);

  const items = useMemo<Record<Group, Shown[]>>(
    () => ({
      f: films.map((f, i) => ({ src: f.poster, alt: f.title, caption: f.title, film: i })),
      w: winnersData.map((w) => ({ src: w.poster, alt: w.film, caption: w.film, film: films.findIndex((f) => f.poster === w.poster) })),
      g: photos.map((p) => ({ src: p.src, alt: p.alt, caption: t("f27.gallery.fallback"), film: -1 })),
    }),
    [films, photos, t],
  );

  const open = (group: Group, index: number) => {
    setView({ group, index });
    if (!viewerRef.current?.open) viewerRef.current?.showModal();
  };
  const step = (delta: number) =>
    setView((v) => (v ? { ...v, index: (v.index + delta + GROUP_SIZE[v.group]) % GROUP_SIZE[v.group] } : v));
  const shown = view ? items[view.group][view.index] : null;

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!viewerRef.current?.open) return;
      const delta = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
      if (delta) setView((v) => (v ? { ...v, index: (v.index + delta + GROUP_SIZE[v.group]) % GROUP_SIZE[v.group] } : v));
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);

  const touchStart = useRef(0);

  // ---- Postcard: pick a poster, add a line, download a 1600 × 900 PNG ----
  const [chosen, setChosen] = useState<number>(() => {
    try {
      const last = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      return Number.isInteger(last?.index) && films[last.index] ? last.index : -1;
    } catch {
      return -1;
    }
  });
  const [line, setLine] = useState<string>(() => {
    try {
      return String(JSON.parse(localStorage.getItem(STORAGE_KEY) || "null")?.line || "").slice(0, 85);
    } catch {
      return "";
    }
  });
  const [card, setCard] = useState("");
  const keptRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      if (chosen < 0) localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, JSON.stringify({ index: chosen, line }));
    } catch {
      /* private mode: the postcard still works, it just isn't remembered */
    }
  }, [chosen, line]);

  useEffect(() => {
    if (chosen < 0) return;
    let live = true;
    const film = films[chosen];
    (async () => {
      const [cover, mascot, ...logos] = await Promise.all([
        loadImage(film.poster),
        loadImage("/brand/mascot.webp"),
        ...LOGO_PARTS.map(loadImage),
      ]);
      await Promise.all([
        document.fonts.load('700 79px "Space Grotesk"'),
        document.fonts.load('400 32px "DM Sans"'),
        document.fonts.load('400 30px "DM Mono"'),
      ]).catch(() => undefined);
      if (!live) return;
      const canvas = document.createElement("canvas");
      canvas.width = 1600;
      canvas.height = 900;
      const c = canvas.getContext("2d");
      if (!c) return;
      const write = (text: string, y: number, max: number, size: number, font: string) => {
        c.font = font.replace("SIZE", String(size));
        let row = "";
        for (const part of text.split(/\s+/)) {
          if (c.measureText((row + " " + part).trim()).width > max && row) {
            c.fillText(row, 95, y, max);
            row = "";
            y += size * 1.1;
          }
          row += (row ? " " : "") + part;
        }
        c.fillText(row, 95, y, max);
        return y;
      };
      c.fillStyle = "#fef7e8";
      c.fillRect(0, 0, 1600, 900);
      c.fillStyle = "#ac99ff";
      c.fillRect(927, 0, 673, 900);
      c.fillStyle = "#100f0c";
      c.fillRect(924, 0, 4, 900);
      c.fillRect(0, 801, 927, 99);
      c.font = '29px "DM Mono"';
      c.fillStyle = "#fef7e8";
      c.fillText(`MONTEVIDEO, UY   ✳   ${t("f27.postcard.selection")} 2026`, 94, 862);
      c.fillStyle = "#100f0c";
      c.drawImage(mascot, 380, 501, 528, 297);
      c.save();
      c.translate(1262, 450);
      c.rotate(0.045);
      const w = Math.min(540, (754 * cover.width) / cover.height);
      const h = (w * cover.height) / cover.width;
      c.fillRect(-w / 2 + 8, -h / 2 + 8, w + 6, h + 6);
      c.fillRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6);
      c.drawImage(cover, -w / 2, -h / 2, w, h);
      c.restore();
      const pieces = [
        [0, 0, 465, 132],
        [482, 5, 125, 125],
        [613, 5, 25, 51],
        [655, 2, 592, 130],
      ];
      logos.forEach((img, i) => {
        const [x, y, pw, ph] = pieces[i];
        c.drawImage(img, 95 + x * 0.37, 77 + y * 0.37, pw * 0.37, ph * 0.37);
      });
      c.font = '30px "DM Mono"';
      c.fillText(t("f27.postcard.stuck"), 95, 208);
      const end = write(film.title, 306, 775, film.title.length > 30 ? 64 : 79, '700 SIZEpx "Space Grotesk"');
      if (line.trim()) write(line.trim(), end + 67, 720, 32, '400 SIZEpx "DM Sans"');
      setCard(canvas.toDataURL("image/png"));
    })().catch(() => undefined);
    return () => {
      live = false;
    };
  }, [chosen, line, films, t]);

  const keep = () => {
    if (!shown || shown.film < 0) return;
    if (chosen !== shown.film) setLine("");
    setChosen(shown.film);
    viewerRef.current?.close();
    window.setTimeout(() => {
      keptRef.current?.scrollIntoView({ block: "center" });
      keptRef.current?.focus({ preventScroll: true });
    }, 60);
  };

  // ---- Entrances once on scroll; the hero rests when it's off screen ----
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const hero = root.querySelector("#hero");
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.target === hero) {
            hero.classList.toggle("quiet", !e.isIntersecting);
            return;
          }
          if (e.isIntersecting) {
            e.target.classList.add("arrive");
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.08 },
    );
    root.querySelectorAll<HTMLElement>("#hero, .headline, .pose, .photos button, .posters button").forEach((el, i) => {
      if (el.matches(".zoom")) el.style.animationDelay = `${(i % 3) * 55}ms`;
      io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  const jury = juryData as { id: string; name: string; image: string; imagePosition: string }[];
  const speaker = speakersData[0];

  return (
    <div className="home" ref={rootRef}>
      <section id="hero" className="f27-hero">
        <div className="stage">
          <Mascot photos={photos} onOpenPhoto={(i) => open("g", i)} />
          <div className="copy">
            <div className="credits">
              <a href={siteConfig.links.souts} target="_blank" rel="noopener">
                <img src="/brand/souts.png" alt="SOUTS" />
              </a>
              <span>{t("f27.hero.present")}</span>
            </div>
            <h1 aria-label="Sticks n’ Festival 2027">
              <Logo stacked />
              <em className="year">2027</em>
            </h1>
            <p className="premise">
              <span>{t("f27.hero.premiseA")}</span> <b>{t("f27.hero.premiseB")}</b>
            </p>
            <p className="intro">{t("f27.hero.intro")}</p>
            <div className="details">
              <div>
                <i className="cal" />
                <span>{t("f27.hero.dates")}</span>
              </div>
              <div>
                <i className="pin" />
                Montevideo, Uruguay
              </div>
            </div>
            <div className="choices">
              <button className="cta" onClick={() => openDialog("openCall")}>{t("f27.hero.openCall")}</button>
              <button className="cta light" onClick={() => openDialog("visit")}>
                <i className="ticket" />
                <span>{t("f27.hero.attend")}</span>
              </button>
            </div>
            <div className="outlinks">
              <a href={siteConfig.links.filmfreeway} target="_blank" rel="noopener">
                <i className="ff" aria-hidden="true">FF</i>
                {t("f27.hero.ff")}
              </a>
              <a href={siteConfig.links.instagram} target="_blank" rel="noopener">
                <i className="ig" aria-hidden="true" />
                {t("f27.hero.ig")}
              </a>
            </div>
          </div>
        </div>
        <div className="tape" aria-hidden="true">
          <div>
            {[0, 1].map((n) => (
              <span key={n}>
                {tapeLine.map((w, i) => (
                  <span key={i}>
                    {w}
                    <i>✳</i>
                  </span>
                ))}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="sec next27" id="edition27">
        <div className="next-copy">
          <span className="lbl">{t("f27.next.kicker")}</span>
          <h2>{t("f27.next.title")}</h2>
          <p className="blurb">{t("f27.next.body")}</p>
          <ol className="steps">
            {nextDates.map(([date, what]) => (
              <li key={date}>
                <strong>{date}</strong>
                <span>{what}</span>
              </li>
            ))}
          </ol>
          <div className="choices">
            <button className="cta" onClick={() => openDialog("openCall")}>{t("f27.hero.openCall")}</button>
            <a className="cta light" href={siteConfig.links.instagram} target="_blank" rel="noopener">{t("f27.next.follow")}</a>
          </div>
        </div>
        <div className="next-art">
          <img src="/brand/curtain.webp" alt="" loading="lazy" />
          <span className="soon">{t("f27.next.soon")}</span>
        </div>
      </section>

      <section className="archive" id="archive">
        <img src="/brand/archive.webp" alt="" loading="lazy" />
        <div>
          <span className="lbl">{t("f27.archive.kicker")} · 2026</span>
          <h2>{t("f27.archive.title")}</h2>
          <p className="blurb">{t("f27.archive.body")}</p>
        </div>
      </section>

      <section className="sec" id="films">
        <div className="filmtop">
          <div>
            <Headline title={t("f27.films.title")} stamp={t("f27.archive.stamp")} />
            <p className="blurb">{t("f27.films.blurb")}</p>
          </div>
          <div className="pose seated" />
        </div>
        {chosen >= 0 && (
          <div className="souvenir" id="kept" tabIndex={-1} ref={keptRef}>
            <img id="postcard" src={card || undefined} alt={`${t("f27.postcard.alt")} · ${films[chosen].title}`} />
            <div>
              <span className="lbl">{t("f27.postcard.kicker")}</span>
              <h3>{t("f27.postcard.title")}</h3>
              <label htmlFor="memory">{t("f27.postcard.label")}</label>
              <input id="memory" maxLength={85} autoComplete="off" value={line} onChange={(e) => setLine(e.target.value)} />
              <div className="saveactions">
                <a download="What-Sticks.png" href={card || undefined} className="cta">{t("f27.postcard.download")}</a>
                <button className="textlink" onClick={() => { setChosen(-1); setLine(""); }}>{t("f27.postcard.clear")}</button>
              </div>
              <p className="private">{t("f27.postcard.private")}</p>
            </div>
          </div>
        )}
        <div className="posters">
          {films.map((film, i) => (
            <button key={film.id} className={i === chosen ? "zoom selected" : "zoom"} onClick={() => open("f", i)}>
              <img loading="lazy" src={film.poster} alt="" />
              <strong>{film.title}</strong>
              {film.outOfCompetition && <span className="lbl">{t("f27.films.outOfCompetition")}</span>}
            </button>
          ))}
        </div>
      </section>

      <section className="sec" id="awards">
        <Headline title={t("f27.awards.title")} stamp={t("f27.archive.stamp")} />
        <p className="blurb">{t("f27.awards.blurb")}</p>
        <div className="awards">
          {winnersData.map((w, i) => (
            <article key={w.film}>
              <button className="zoom" aria-label={w.film} onClick={() => open("w", i)}>
                <img loading="lazy" src={w.poster} alt={w.film} />
              </button>
              <div>
                <span className="lbl">{t(`f27.awards.${w.award}`)}</span>
                <h3>{w.film}</h3>
                <p>Dir. {w.director} · {w.country}</p>
              </div>
            </article>
          ))}
          <div className="pose win" />
        </div>
        <div className="mentions">
          <span className="lbl">{t("f27.awards.mentions")}</span>
          <ul>
            {(t("awards.mentionsList", { returnObjects: true }) as string[]).map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="sec" id="gallery">
        <Headline title={t("f27.gallery.title")} stamp={t("f27.archive.stamp")} />
        <p className="blurb">{t("f27.gallery.blurb")}</p>
        <div className="photos">
          {photos.map((p, i) => (
            <button key={p.src} className="zoom" onClick={() => open("g", i)}>
              <img loading="lazy" alt={p.alt} src={p.src} />
            </button>
          ))}
        </div>
      </section>

      <section className="sec" id="speakers">
        <Headline title={t("f27.speakers.title")} stamp={t("f27.archive.stamp")} />
        <article className="featured">
          <img loading="lazy" src={speaker.image} alt={speaker.name} />
          <div>
            <span className="lbl">{t("f27.speakers.role")}</span>
            <h3>{speaker.name}</h3>
            <p>{t("f27.speakers.bio")}</p>
          </div>
        </article>
      </section>

      <section className="sec" id="jury">
        <Headline title={t("f27.jury.title")} stamp={t("f27.archive.stamp")} />
        <div className="jurors">
          {jury.map((j) => (
            <article key={j.id}>
              <img loading="lazy" src={j.image} style={{ objectPosition: j.imagePosition }} alt={j.name} />
              <h3>{j.name}</h3>
              <p>{t(`f27.jury.roles.${j.id}`)}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="sec" id="sponsors">
        <Headline title={t("f27.sponsors.title")} stamp={t("f27.archive.stamp")} />
        <div className="tiers">
          {TIERS.map((tier) => (
            <div className="tier" key={tier}>
              <h3>{t(`f27.sponsors.tiers.${tier}`)}</h3>
              <div>
                {partnersData
                  .filter((p) => p.tier === tier)
                  .map((p) => (
                    <img key={p.id} loading="lazy" src={p.logo} alt={p.name} className={p.id === "capicua" ? "color" : undefined} />
                  ))}
              </div>
            </div>
          ))}
        </div>
        <a href={`${siteConfig.links.souts}/contact`} className="partner" target="_blank" rel="noopener">{t("f27.sponsors.cta")}</a>
      </section>

      <section className="f27-return">
        <div>
          <span className="lbl">Sticks n’ Festival · 2027</span>
          <h2>{t("f27.return.title")}</h2>
          <p className="blurb">{t("f27.return.blurb")}</p>
          <div className="choices">
            <button className="cta" onClick={() => openDialog("openCall")}>{t("f27.hero.openCall")}</button>
            <button className="cta light" onClick={() => openDialog("visit")}>{t("f27.hero.attend")}</button>
          </div>
        </div>
        <div className="pose seated" />
      </section>

      <dialog
        ref={viewerRef}
        className={view?.group === "g" ? "viewer photo" : "viewer"}
        aria-label={t("f27.gallery.title")}
        onClick={closeOnBackdrop}
        onClose={() => setView(null)}
        onTouchStart={(e) => (touchStart.current = e.changedTouches[0].clientX)}
        onTouchEnd={(e) => {
          const delta = touchStart.current - e.changedTouches[0].clientX;
          if (Math.abs(delta) > 55) step(Math.sign(delta));
        }}
      >
        <button className="close" aria-label={t("f27.ui.close")} onClick={() => viewerRef.current?.close()}>×</button>
        {shown && view && (
          <>
            <img className="full" src={shown.src} alt={shown.alt} />
            <div className="controls">
              <button aria-label={t("f27.ui.prev")} onClick={() => step(-1)}>‹</button>
              <div>
                <strong>{shown.caption}</strong>
                <span>{view.index + 1} / {items[view.group].length}</span>
              </div>
              <button aria-label={t("f27.ui.next")} onClick={() => step(1)}>›</button>
            </div>
            {view.group !== "g" && shown.film >= 0 && (
              <button className="cta" onClick={keep}>{t("f27.postcard.make")}</button>
            )}
          </>
        )}
      </dialog>
    </div>
  );
}
