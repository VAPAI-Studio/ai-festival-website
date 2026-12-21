import { useEffect, useRef, useState } from "react";
import { siteConfig } from "../config/site";
import partnersData from "../data/partners.json";
import juryData from "../data/jury.json";
import speakersData from "../data/speakers.json";
import filmsData from "../data/films.json";
import winnersData from "../data/winners.json";
import galleryData from "../data/gallery.json";
import editionData from "../data/edition.json";
import { Mikado } from "../components/game/Mikado";
import { useTranslation } from "react-i18next";

type Partner = (typeof partnersData)[number] & { keepColor?: boolean; grayscale?: boolean; scale?: number };

const STICK_COLORS = ["var(--color-tomato)", "var(--color-sky)", "var(--color-sun)", "var(--color-mint)"];

const logoMask = {
    WebkitMaskImage: "url(/SnFLogo.png)",
    maskImage: "url(/SnFLogo.png)",
    WebkitMaskRepeat: "no-repeat",
    maskRepeat: "no-repeat",
    WebkitMaskPosition: "center",
    maskPosition: "center",
    WebkitMaskSize: "contain",
    maskSize: "contain",
} as const;

function SectionHead({ index, label, title }: { index: string; label: string; title: string }) {
    return (
        <div className="mb-12 md:mb-16 grid gap-4 md:grid-cols-12 items-end">
            <p className="label md:col-span-3 text-muted-foreground">
                {index} / {label}
            </p>
            <h2 className="md:col-span-9 text-4xl md:text-6xl lg:text-7xl font-semibold leading-[0.95] text-balance">{title}</h2>
        </div>
    );
}

function PartnerRow({ tier, label }: { tier: string; label: string }) {
    const partners = (partnersData as Partner[]).filter((p) => p.tier === tier);
    if (partners.length === 0) return null;
    return (
        <div className="grid gap-4 md:grid-cols-12 items-center border-t border-bone/20 py-6">
            <p className="label md:col-span-3 text-muted-foreground">{label}</p>
            <div className="md:col-span-9 flex flex-wrap gap-x-10 gap-y-6 items-center">
                {partners.map((partner) => {
                    const img = (
                        <img
                            src={partner.logo}
                            alt={partner.name}
                            loading="lazy"
                            style={partner.scale ? { transform: `scale(${partner.scale})` } : undefined}
                            className={`h-9 md:h-11 w-auto max-w-[9rem] md:max-w-[11rem] object-contain opacity-90 ${partner.keepColor ? "" : "brightness-0 invert"} ${partner.grayscale ? "grayscale" : ""}`}
                        />
                    );
                    return partner.url && partner.url !== "#" ? (
                        <a key={partner.id} href={partner.url} target="_blank" rel="noreferrer" className="hover:opacity-70 transition-opacity">
                            {img}
                        </a>
                    ) : (
                        <span key={partner.id}>{img}</span>
                    );
                })}
            </div>
        </div>
    );
}

export function Home() {
    const { t, i18n } = useTranslation();
    const lang = i18n.language?.startsWith("es") ? "es" : "en";

    const filmsTrackRef = useRef<HTMLDivElement | null>(null);
    const filmsOffsetRef = useRef(0);
    const filmsDragRef = useRef({ active: false, startX: 0, baseOffset: 0, pointerId: 0 });
    const filmsHoverRef = useRef(false);
    const [isDraggingFilms, setIsDraggingFilms] = useState(false);

    useEffect(() => {
        const track = filmsTrackRef.current;
        if (!track) return;

        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const SPEED = 70; // px por segundo
        let raf = 0;
        let lastTime = performance.now();

        const tick = (now: number) => {
            const dt = (now - lastTime) / 1000;
            lastTime = now;
            const halfWidth = track.scrollWidth / 2;
            if (!filmsDragRef.current.active && !filmsHoverRef.current && !reduceMotion && halfWidth > 0) {
                filmsOffsetRef.current -= SPEED * dt;
                if (filmsOffsetRef.current <= -halfWidth) filmsOffsetRef.current += halfWidth;
            }
            track.style.transform = `translateX(${filmsOffsetRef.current}px)`;
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, []);

    const onFilmsPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        filmsDragRef.current = { active: true, startX: e.clientX, baseOffset: filmsOffsetRef.current, pointerId: e.pointerId };
        setIsDraggingFilms(true);
        e.currentTarget.setPointerCapture(e.pointerId);
    };

    const onFilmsPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!filmsDragRef.current.active) return;
        const track = filmsTrackRef.current;
        if (!track) return;
        const dx = e.clientX - filmsDragRef.current.startX;
        const halfWidth = track.scrollWidth / 2;
        let next = filmsDragRef.current.baseOffset + dx;
        if (halfWidth > 0) next = (((next % halfWidth) + halfWidth) % halfWidth) - halfWidth;
        filmsOffsetRef.current = next;
    };

    const endFilmsDrag = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!filmsDragRef.current.active) return;
        filmsDragRef.current.active = false;
        setIsDraggingFilms(false);
        try {
            e.currentTarget.releasePointerCapture(filmsDragRef.current.pointerId);
        } catch {
            /* el puntero ya se soltó */
        }
    };

    const questions = t("questions.items", { returnObjects: true }) as string[];
    const stats = t("recap.stats", { returnObjects: true }) as { value: string; label: string }[];
    const mentions = t("awards.mentionsList", { returnObjects: true }) as string[];

    return (
        <div className="flex flex-col">
            {/* Hero: el título queda debajo de la pila de palitos */}
            <section className="relative min-h-[calc(100svh-4rem)] flex flex-col items-center justify-center overflow-hidden border-b border-ink/15">
                <div className="relative z-10 w-full px-4 md:px-8 text-center pb-24">
                    <p className="label mb-8 md:mb-10 text-muted-foreground">{t("hero.kicker")}</p>
                    <h1 aria-label={siteConfig.name}>
                        <span className="block mx-auto bg-ink w-full max-w-[1100px] aspect-[1287/190]" style={logoMask} />
                    </h1>
                    <p className="mt-8 md:mt-10 text-xl md:text-3xl font-medium tracking-tight">{t("hero.subtitle")}</p>
                    <p className="font-serif italic text-7xl sm:text-8xl md:text-9xl lg:text-[11rem] leading-[0.9] text-mint">what sticks?</p>
                    <p className="label mt-8">
                        {t("hero.dates")} · {siteConfig.city}
                    </p>
                </div>
                <Mikado />
            </section>

            {/* Edición 2027 */}
            <section id="edition" className="on-ink py-24 md:py-32">
                <div className="container mx-auto px-4 md:px-8">
                    <SectionHead index="01" label={t("edition.label")} title={t("edition.title")} />
                    <div className="grid gap-10 md:grid-cols-12">
                        <div className="md:col-start-4 md:col-span-7 space-y-6 text-lg md:text-xl leading-relaxed text-muted-foreground">
                            {(t("edition.paragraphs", { returnObjects: true }) as string[]).map((p, i) => (
                                <p key={i}>{p}</p>
                            ))}
                        </div>
                    </div>
                    <ol className="mt-16 md:mt-20 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
                        {editionData.dates.map((d, i) => (
                            <li key={d.id} className="space-y-4">
                                <div
                                    className="stick-rule"
                                    style={{ "--stick": STICK_COLORS[i % STICK_COLORS.length], "--stick-band": "var(--color-ink)" } as React.CSSProperties}
                                />
                                <p className="text-4xl md:text-5xl font-semibold tracking-tight">{d[lang]}</p>
                                <p className="label text-muted-foreground">{t(`edition.dates.${d.id}`)}</p>
                            </li>
                        ))}
                    </ol>
                    <div className="mt-16 flex flex-wrap items-center gap-4">
                        <a
                            href={siteConfig.links.filmfreeway}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-full bg-bone text-ink px-6 py-3 font-medium hover:bg-sun transition-colors"
                        >
                            {t("edition.cta")}
                        </a>
                        <a
                            href={siteConfig.links.instagram}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-full border border-bone/40 px-6 py-3 font-medium hover:border-bone transition-colors"
                        >
                            {t("edition.follow")}
                        </a>
                        <p className="label text-muted-foreground basis-full md:basis-auto">{t("edition.note")}</p>
                    </div>
                </div>
            </section>

            {/* Las preguntas de la edición */}
            <section id="questions" className="py-24 md:py-32 border-b border-ink/15">
                <div className="container mx-auto px-4 md:px-8">
                    <SectionHead index="02" label={t("questions.label")} title={t("questions.title")} />
                    <ol>
                        {questions.map((q, i) => (
                            <li key={i} className="grid gap-2 md:grid-cols-12 items-baseline border-t border-ink/15 py-7 md:py-9">
                                <span className="label md:col-span-3 text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
                                <p className="md:col-span-9 font-serif italic text-3xl md:text-5xl leading-[1.05] text-balance">{q}</p>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>

            {/* Recap 2026 */}
            <section id="recap" className="py-24 md:py-32 bg-paper">
                <div className="container mx-auto px-4 md:px-8">
                    <SectionHead index="03" label={t("recap.label")} title={t("recap.title")} />
                    <div className="grid gap-10 md:grid-cols-12">
                        <p className="md:col-start-4 md:col-span-7 text-lg md:text-xl leading-relaxed text-muted-foreground">{t("recap.body")}</p>
                    </div>
                    <dl className="mt-14 grid grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10">
                        {stats.map((s) => (
                            <div key={s.label} className="border-t border-ink pt-4">
                                <dd className="text-5xl md:text-7xl font-semibold tracking-tighter tabular-nums">{s.value}</dd>
                                <dt className="label mt-3 text-muted-foreground">{s.label}</dt>
                            </div>
                        ))}
                    </dl>
                </div>
            </section>

            {/* Ganadores */}
            <section id="awards" className="py-24 md:py-32 border-t border-ink/15">
                <div className="container mx-auto px-4 md:px-8">
                    <SectionHead index="04" label="2026" title={t("awards.title")} />
                    <div className="grid gap-8 md:grid-cols-2">
                        {winnersData.map((winner, i) => (
                            <article key={winner.award} className="grid grid-cols-5 gap-5 md:gap-8 items-end border-t border-ink pt-6">
                                <div className="col-span-2 aspect-[3/4] overflow-hidden bg-ink/10">
                                    <img src={winner.poster} alt={winner.film} loading="lazy" className="w-full h-full object-cover" />
                                </div>
                                <div className="col-span-3 space-y-3">
                                    <p className="label" style={{ color: STICK_COLORS[i] }}>
                                        {t(`awards.${winner.award}`)}
                                    </p>
                                    <h3 className="text-4xl md:text-6xl font-semibold leading-none">{winner.film}</h3>
                                    <p className="text-muted-foreground">
                                        {t("awards.director")} {winner.director} · {winner.country}
                                    </p>
                                    <p className="label text-muted-foreground">{t(`awards.prizes.${winner.award}`)}</p>
                                </div>
                            </article>
                        ))}
                    </div>
                    <p className="mt-10 border-t border-ink/15 pt-6 text-muted-foreground">
                        <span className="label mr-3 text-ink">{t("awards.mentions")}</span>
                        {mentions.join(" · ")}
                    </p>
                </div>
            </section>

            {/* Selección oficial */}
            <section id="films" className="on-ink py-24 md:py-32 overflow-hidden">
                <div className="container mx-auto px-4 md:px-8">
                    <SectionHead index="05" label={t("films.badge")} title={t("films.title")} />
                </div>
                <div
                    className={`relative marquee-viewport ${isDraggingFilms ? "is-dragging" : ""}`}
                    onPointerDown={onFilmsPointerDown}
                    onPointerMove={onFilmsPointerMove}
                    onPointerUp={endFilmsDrag}
                    onPointerCancel={endFilmsDrag}
                    onPointerEnter={() => (filmsHoverRef.current = true)}
                    onPointerLeave={() => (filmsHoverRef.current = false)}
                >
                    <div ref={filmsTrackRef} className="flex gap-5 marquee-track">
                        {[...filmsData, ...filmsData].map((film, i) => (
                            <figure key={`${film.id}-${i}`} className="flex-shrink-0 w-52 md:w-64 group">
                                <div className="aspect-[3/4] overflow-hidden bg-bone/10">
                                    <img
                                        src={film.poster}
                                        alt={film.title}
                                        draggable={false}
                                        loading="lazy"
                                        className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-[filter] duration-500 select-none pointer-events-none"
                                    />
                                </div>
                                <figcaption className="mt-3 flex items-baseline justify-between gap-3">
                                    <span className="font-medium leading-tight">{film.title}</span>
                                    <span className="label text-muted-foreground shrink-0">
                                        {"outOfCompetition" in film && film.outOfCompetition
                                            ? t("films.outOfCompetitionShort")
                                            : String((i % filmsData.length) + 1).padStart(2, "0")}
                                    </span>
                                </figcaption>
                            </figure>
                        ))}
                    </div>
                </div>
                <p className="container mx-auto px-4 md:px-8 mt-10 label text-muted-foreground">{t("films.subtitle")}</p>
            </section>

            {/* Galería */}
            {galleryData.length > 0 && (
                <section id="gallery" className="py-24 md:py-32">
                    <div className="container mx-auto px-4 md:px-8">
                        <SectionHead index="06" label="2026" title={t("gallery.title")} />
                        <div className="columns-2 md:columns-3 gap-3 md:gap-4 [&>*]:mb-3 md:[&>*]:mb-4">
                            {galleryData.map((photo) => (
                                <img key={photo.id} src={photo.src} alt={photo.alt} loading="lazy" className="w-full h-auto break-inside-avoid" />
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* Jurado y speakers */}
            <section id="jury" className="py-24 md:py-32 bg-paper">
                <div className="container mx-auto px-4 md:px-8">
                    <SectionHead index="07" label="2026" title={t("jury.heading")} />
                    <div className="grid gap-x-6 gap-y-12 grid-cols-2 lg:grid-cols-4">
                        {[
                            ...juryData.map((m) => ({ ...m, role: t(`jury.roles.${m.id}`), kind: t("jury.title") })),
                            ...speakersData.map((s) => ({ ...s, role: t(`speakers.roles.${s.id}`), kind: t("speakers.single") })),
                        ].map((person) => (
                            <figure key={person.id} className="group">
                                <div className="egg aspect-[4/5] overflow-hidden bg-ink/10">
                                    <img
                                        src={person.image}
                                        alt={person.name}
                                        loading="lazy"
                                        className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-[filter] duration-500"
                                        style={{ objectPosition: person.imagePosition ?? "center" }}
                                    />
                                </div>
                                <figcaption className="mt-5 space-y-1">
                                    <p className="label text-muted-foreground">{person.kind}</p>
                                    <p className="text-xl md:text-2xl font-semibold leading-tight tracking-tight">{person.name}</p>
                                    <p className="text-sm text-muted-foreground">{person.role}</p>
                                </figcaption>
                            </figure>
                        ))}
                    </div>
                </div>
            </section>

            {/* Quiénes lo hicieron posible */}
            <section id="sponsors" className="on-ink py-24 md:py-32">
                <div className="container mx-auto px-4 md:px-8">
                    <SectionHead index="08" label="2026" title={t("sponsors.heading")} />
                    <PartnerRow tier="Gold" label={t("sponsors.gold")} />
                    <PartnerRow tier="Silver" label={t("sponsors.silver")} />
                    <PartnerRow tier="Apoya" label={t("sponsors.supports")} />
                    <PartnerRow tier="Media Partners" label={t("sponsors.mediaPartners")} />
                    <PartnerRow tier="Organiza" label={t("sponsors.organizes")} />
                    <PartnerRow tier="Socios" label={t("sponsors.partners")} />
                    <div className="mt-16 grid gap-6 md:grid-cols-12 items-end border-t border-bone/20 pt-10">
                        <p className="md:col-span-8 text-3xl md:text-5xl font-semibold leading-[1] text-balance">{t("sponsors.pitch")}</p>
                        <div className="md:col-span-4 md:text-right">
                            <a
                                href={`mailto:${siteConfig.contact.email}?subject=Sticks%20n'%20Festival%202027`}
                                className="inline-block rounded-full bg-bone text-ink px-6 py-3 font-medium hover:bg-sun transition-colors"
                            >
                                {t("sponsors.cta")}
                            </a>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
