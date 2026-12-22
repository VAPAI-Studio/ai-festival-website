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

function PartnerGroup({ tier, label }: { tier: string; label: string }) {
    const partners = (partnersData as Partner[]).filter((p) => p.tier === tier);
    if (partners.length === 0) return null;
    return (
        <div className="py-8 md:py-10 text-center">
            <h3 className="heading-sans text-base text-muted-foreground">{label}</h3>
            <div className="mt-6 flex flex-wrap justify-center gap-x-12 gap-y-8 items-center">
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
    const mentions = t("awards.mentionsList", { returnObjects: true }) as string[];

    const [recapPhoto, ...galleryPhotos] = galleryData;
    const people = (list: typeof juryData | typeof speakersData, roleKey: string) =>
        list.map((m) => ({ ...m, role: t(`${roleKey}.roles.${m.id}`) }));

    return (
        <div className="flex flex-col">
            {/* Hero: el título queda debajo de la pila de palitos */}
            <section className="relative min-h-[calc(100svh-4rem)] flex flex-col items-center justify-center overflow-hidden border-b border-ink/15">
                <div className="relative z-10 w-full px-4 md:px-8 text-center pb-28">
                    <p className="mb-8 md:mb-10 text-base md:text-lg text-muted-foreground">{t("hero.kicker")}</p>
                    <h1 aria-label={siteConfig.name}>
                        <span className="block mx-auto bg-ink w-full max-w-[1100px] aspect-[1287/190]" style={logoMask} />
                    </h1>
                    <p className="mt-8 md:mt-10 text-xl md:text-3xl font-medium">{t("hero.subtitle")}</p>
                    <p className="display text-mint text-[4.6rem] sm:text-9xl md:text-[10rem] lg:text-[13rem] leading-[0.85]">what sticks?</p>
                    <p className="mt-8 text-base md:text-lg font-medium">
                        {t("hero.dates")}, {siteConfig.city}
                    </p>
                </div>
                <Mikado />
            </section>

            {/* Edición 2027: título ancho y las fechas como talón de entrada */}
            <section id="edition" className="on-ink py-20 md:py-32">
                <div className="container mx-auto px-4 md:px-8">
                    <h2 className="display text-5xl sm:text-6xl md:text-8xl lg:text-9xl md:max-w-[80%] text-balance">{t("edition.title")}</h2>
                    <div className="mt-10 md:mt-14 md:ml-auto md:w-1/2 measure space-y-5 text-lg md:text-xl text-muted-foreground">
                        {(t("edition.paragraphs", { returnObjects: true }) as string[]).map((p, i) => (
                            <p key={i}>{p}</p>
                        ))}
                    </div>
                    <ol className="mt-16 md:mt-24 grid grid-cols-2 lg:grid-cols-4 rounded-[2rem] border border-bone/25 overflow-hidden">
                        {editionData.dates.map((d, i) => (
                            <li
                                key={d.id}
                                className={`relative p-5 md:p-8 flex flex-col gap-5 border-bone/25 border-dashed ${i % 2 === 1 ? "border-l" : ""} ${i >= 2 ? "border-t lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""}`}
                            >
                                <div
                                    className="stick-rule w-2/3"
                                    style={{ "--stick": STICK_COLORS[i % STICK_COLORS.length], "--stick-band": "var(--color-ink)" } as React.CSSProperties}
                                />
                                <p className="display-wide text-[clamp(1.4rem,5.6vw,2.6rem)] lg:text-[clamp(1.75rem,2.4vw,3rem)] whitespace-nowrap">{d[lang]}</p>
                                <p className="text-sm md:text-base text-muted-foreground">{t(`edition.dates.${d.id}`)}</p>
                            </li>
                        ))}
                    </ol>
                    <div className="mt-12 flex flex-wrap items-center gap-4">
                        <a
                            href={siteConfig.links.filmfreeway}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-full bg-bone text-ink px-6 py-3 font-semibold hover:bg-sun transition-colors"
                        >
                            {t("edition.cta")}
                        </a>
                        <a
                            href={siteConfig.links.instagram}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-full border border-bone/40 px-6 py-3 font-semibold hover:border-bone transition-colors"
                        >
                            {t("edition.follow")}
                        </a>
                        <p className="text-muted-foreground basis-full md:basis-auto md:ml-4">{t("edition.note")}</p>
                    </div>
                </div>
            </section>

            {/* Las preguntas: escalonadas, cada una con su palito */}
            <section id="questions" className="py-20 md:py-32 border-b border-ink/15 overflow-hidden">
                <div className="container mx-auto px-4 md:px-8">
                    <h2 className="heading-sans text-2xl md:text-3xl md:max-w-[50%] text-balance">
                        {t("questions.title")}
                    </h2>
                    <ul className="mt-14 md:mt-20 space-y-14 md:space-y-20">
                        {questions.map((q, i) => (
                            <li key={i} className={`relative md:max-w-[62%] ${i % 2 === 1 ? "ml-auto text-right" : ""}`}>
                                <div
                                    aria-hidden
                                    className="stick-rule w-24 md:w-40 mb-5 md:mb-6 inline-block"
                                    style={{
                                        "--stick": STICK_COLORS[i % STICK_COLORS.length],
                                        "--stick-band": "var(--color-bone)",
                                        transform: `rotate(${i % 2 === 1 ? 8 : -8}deg)`,
                                    } as React.CSSProperties}
                                />
                                <p className="display text-4xl sm:text-5xl md:text-7xl lg:text-8xl text-balance">{q}</p>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            {/* Recap 2026: texto y una foto grande, asimétrico */}
            <section id="recap" className="py-20 md:py-32 bg-paper">
                <div className="container mx-auto px-4 md:px-8 grid gap-10 md:gap-14 md:grid-cols-12 items-center">
                    <div className="md:col-span-5">
                        <h2 className="display text-6xl md:text-8xl">{t("recap.title")}</h2>
                        <p className="mt-8 measure text-lg md:text-xl text-muted-foreground">{t("recap.body")}</p>
                        <p className="mt-6 measure text-xl md:text-2xl font-semibold leading-snug">{t("recap.summary")}</p>
                    </div>
                    {recapPhoto && (
                        <figure className="md:col-span-7">
                            <img src={recapPhoto.src} alt={recapPhoto.alt} loading="lazy" className="w-full aspect-[4/3] object-cover rounded-[2rem]" />
                        </figure>
                    )}
                </div>
            </section>

            {/* Ganadores: el premio mayor grande, el otro al costado */}
            <section id="awards" className="py-20 md:py-32">
                <div className="container mx-auto px-4 md:px-8">
                    <h2 className="display text-6xl md:text-8xl">{t("awards.title")}</h2>
                    <div className="mt-12 md:mt-16 grid gap-12 md:grid-cols-12 items-end">
                        {winnersData.map((winner, i) => (
                            <article key={winner.award} className={i === 0 ? "md:col-span-6" : "md:col-span-4 md:col-start-9 md:mb-16"}>
                                <div className="aspect-[3/4] overflow-hidden rounded-[1.5rem] bg-ink/10">
                                    <img src={winner.poster} alt={winner.film} loading="lazy" className="w-full h-full object-cover" />
                                </div>
                                <div className="mt-5 space-y-2">
                                    <p className="font-semibold" style={{ color: i === 0 ? "var(--color-tomato)" : "#1a8f6d" }}>
                                        {t(`awards.${winner.award}`)}
                                    </p>
                                    <h3 className={`display ${i === 0 ? "text-6xl md:text-8xl" : "text-5xl md:text-6xl"}`}>{winner.film}</h3>
                                    <p className="text-muted-foreground">
                                        {t("awards.director")} {winner.director}, {winner.country}
                                        {t(`awards.prizes.${winner.award}`) && <>. {t(`awards.prizes.${winner.award}`)}</>}
                                    </p>
                                </div>
                            </article>
                        ))}
                    </div>
                    <div className="mt-16 border-t border-ink/15 pt-8 grid gap-3 md:grid-cols-12">
                        <h3 className="heading-sans md:col-span-3 text-lg">
                            {t("awards.mentions")}
                        </h3>
                        <ul className="md:col-span-9 space-y-1 text-lg text-muted-foreground">
                            {mentions.map((m) => (
                                <li key={m}>{m}</li>
                            ))}
                        </ul>
                    </div>
                </div>
            </section>

            {/* Selección oficial */}
            <section id="films" className="on-ink py-20 md:py-28 overflow-hidden">
                <div className="container mx-auto px-4 md:px-8 mb-10 md:mb-14 flex flex-wrap items-end justify-between gap-4">
                    <h2 className="display text-6xl md:text-8xl">{t("films.title")}</h2>
                    <p className="text-muted-foreground">{t("films.subtitle")}</p>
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
                                <div className="aspect-[3/4] overflow-hidden rounded-[1.25rem] bg-bone/10">
                                    <img
                                        src={film.poster}
                                        alt={film.title}
                                        draggable={false}
                                        loading="lazy"
                                        className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-[filter] duration-500 select-none pointer-events-none"
                                    />
                                </div>
                                <figcaption className="mt-3 leading-tight">
                                    <span className="font-semibold">{film.title}</span>
                                    {"outOfCompetition" in film && film.outOfCompetition && (
                                        <span className="block mt-1 text-sm text-muted-foreground">{t("films.outOfCompetition")}</span>
                                    )}
                                </figcaption>
                            </figure>
                        ))}
                    </div>
                </div>
            </section>

            {/* Galería: mosaico a sangre, el título ocupa un lugar del mosaico */}
            {galleryPhotos.length > 0 && (
                <section id="gallery" className="py-3 md:py-4 px-3 md:px-4">
                    <div className="columns-2 md:columns-3 gap-3 md:gap-4 [&>*]:mb-3 md:[&>*]:mb-4">
                        <div className="break-inside-avoid rounded-[1.5rem] bg-tomato text-bone p-6 md:p-10 aspect-[4/5] flex items-end">
                            <h2 className="display text-5xl md:text-7xl">{t("gallery.title")}</h2>
                        </div>
                        {galleryPhotos.map((photo) => (
                            <img key={photo.id} src={photo.src} alt={photo.alt} loading="lazy" className="w-full h-auto break-inside-avoid rounded-[1.5rem]" />
                        ))}
                    </div>
                </section>
            )}

            {/* Jurado y speakers: dos grupos, óvalos desfasados */}
            <section id="jury" className="py-20 md:py-32 bg-paper">
                <div className="container mx-auto px-4 md:px-8 grid gap-16 lg:gap-12 lg:grid-cols-12">
                    {[
                        { title: t("jury.title"), list: people(juryData, "jury"), span: "lg:col-span-8", cols: "grid-cols-2 sm:grid-cols-3" },
                        { title: t("speakers.title"), list: people(speakersData, "speakers"), span: "lg:col-span-4", cols: "grid-cols-2 lg:grid-cols-1 lg:max-w-[17rem]" },
                    ].map((group) => (
                        <div key={group.title} className={group.span}>
                            <h2 className="display text-6xl md:text-7xl">{group.title}</h2>
                            <div className={`mt-10 grid gap-x-5 gap-y-10 ${group.cols}`}>
                                {group.list.map((person, i) => (
                                    <figure key={person.id} className={`group ${i % 2 === 1 ? "sm:mt-16" : ""}`}>
                                        <div className="egg aspect-[4/5] overflow-hidden bg-ink/10">
                                            <img
                                                src={person.image}
                                                alt={person.name}
                                                loading="lazy"
                                                className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-[filter] duration-500"
                                                style={{ objectPosition: person.imagePosition ?? "center" }}
                                            />
                                        </div>
                                        <figcaption className="mt-4">
                                            <p className="text-lg md:text-xl font-semibold leading-tight">{person.name}</p>
                                            <p className="mt-1 text-sm text-muted-foreground">{person.role}</p>
                                        </figcaption>
                                    </figure>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Quiénes lo hicieron posible: muro de logos centrado */}
            <section id="sponsors" className="on-ink py-20 md:py-32">
                <div className="container mx-auto px-4 md:px-8">
                    <h2 className="display text-5xl md:text-7xl text-center md:max-w-[70%] mx-auto text-balance">{t("sponsors.heading")}</h2>
                    <div className="mt-10 divide-y divide-bone/15">
                        <PartnerGroup tier="Gold" label={t("sponsors.gold")} />
                        <PartnerGroup tier="Silver" label={t("sponsors.silver")} />
                        <PartnerGroup tier="Apoya" label={t("sponsors.supports")} />
                        <PartnerGroup tier="Media Partners" label={t("sponsors.mediaPartners")} />
                        <PartnerGroup tier="Organiza" label={t("sponsors.organizes")} />
                        <PartnerGroup tier="Socios" label={t("sponsors.partners")} />
                    </div>
                    <div className="mt-16 md:mt-24 text-center">
                        <p className="display text-4xl md:text-6xl md:max-w-[70%] mx-auto text-balance">{t("sponsors.pitch")}</p>
                        <a
                            href={`mailto:${siteConfig.contact.email}?subject=Sticks%20n'%20Festival%202027`}
                            className="mt-10 inline-block rounded-full bg-bone text-ink px-7 py-3.5 font-semibold hover:bg-sun transition-colors"
                        >
                            {t("sponsors.cta")}
                        </a>
                    </div>
                </div>
            </section>
        </div>
    );
}
