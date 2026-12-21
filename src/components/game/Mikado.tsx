import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";

/**
 * Palitos chinos (pick-up sticks) sobre el hero.
 * Regla: solo se puede sacar un palito que no tenga ninguno encima.
 * Tres errores y la pila "se mueve": se reparte de nuevo.
 */

type Kind = "mikado" | "red" | "blue" | "yellow" | "green";

type Stick = {
    id: string;
    cx: number; // 0..1 del ancho
    cy: number; // 0..1 del alto
    angle: number; // grados
    kind: Kind;
    z: number; // orden de caída: mayor = más arriba
    spin: number; // giro extra con el que entra
};

const KINDS: Record<Kind, { body: string; band: string; points: number }> = {
    mikado: { body: "#0f151c", band: "#faf2e9", points: 20 },
    red: { body: "#ff3836", band: "#0f151c", points: 10 },
    blue: { body: "#7f9bc8", band: "#faf2e9", points: 5 },
    yellow: { body: "#f5b942", band: "#0f151c", points: 3 },
    green: { body: "#23be91", band: "#faf2e9", points: 2 },
};

const MAX_STRIKES = 3;
const BEST_KEY = "snf-mikado-best";

function gauss() {
    // Box-Muller acotado: suficiente para amontonar los palitos hacia el centro
    const u = Math.max(Math.random(), 1e-6);
    const v = Math.random();
    return Math.max(-2, Math.min(2, Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)));
}

function deal(count: number): Stick[] {
    const kinds: Kind[] = ["mikado"];
    const rest: Kind[] = ["red", "blue", "yellow", "green"];
    for (let i = 1; i < count; i++) kinds.push(rest[i % rest.length]);
    // mezclar para que el mikado no quede siempre abajo
    for (let i = kinds.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
    }
    const stamp = Date.now().toString(36);
    return kinds.map((kind, z) => ({
        id: `${stamp}-${z}`,
        cx: 0.5 + gauss() * 0.15,
        cy: 0.5 + gauss() * 0.13,
        angle: Math.random() * 180,
        kind,
        z,
        spin: (Math.random() - 0.5) * 140,
    }));
}

type Seg = { x1: number; y1: number; x2: number; y2: number };

function segOf(s: Stick, w: number, h: number, len: number): Seg {
    const a = (s.angle * Math.PI) / 180;
    const dx = (Math.cos(a) * len) / 2;
    const dy = (Math.sin(a) * len) / 2;
    const x = s.cx * w;
    const y = s.cy * h;
    return { x1: x - dx, y1: y - dy, x2: x + dx, y2: y + dy };
}

function cross(ax: number, ay: number, bx: number, by: number, cx: number, cy: number) {
    return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
}

function intersects(p: Seg, q: Seg) {
    const d1 = cross(q.x1, q.y1, q.x2, q.y2, p.x1, p.y1);
    const d2 = cross(q.x1, q.y1, q.x2, q.y2, p.x2, p.y2);
    const d3 = cross(p.x1, p.y1, p.x2, p.y2, q.x1, q.y1);
    const d4 = cross(p.x1, p.y1, p.x2, p.y2, q.x2, q.y2);
    return d1 * d2 < 0 && d3 * d4 < 0;
}

function formatTime(ms: number) {
    const total = Math.floor(ms / 1000);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function Mikado() {
    const { t } = useTranslation();
    const reduceMotion = useReducedMotion();
    const wrapRef = useRef<HTMLDivElement | null>(null);
    const [size, setSize] = useState({ w: 0, h: 0 });
    const [sticks, setSticks] = useState<Stick[]>([]);
    const [score, setScore] = useState(0);
    const [strikes, setStrikes] = useState(0);
    const [startedAt, setStartedAt] = useState<number | null>(null);
    const [elapsed, setElapsed] = useState(0);
    const [finalTime, setFinalTime] = useState<number | null>(null);
    const [shake, setShake] = useState<{ id: string; blockers: string[]; n: number } | null>(null);
    const [collapsed, setCollapsed] = useState(false);
    const [best, setBest] = useState<number | null>(null);
    const totalRef = useRef(0);

    useEffect(() => {
        const el = wrapRef.current;
        if (!el) return;
        const ro = new ResizeObserver(([entry]) => {
            const { width, height } = entry.contentRect;
            setSize({ w: Math.round(width), h: Math.round(height) });
        });
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    useEffect(() => {
        try {
            const raw = localStorage.getItem(BEST_KEY);
            if (raw) setBest(Number(raw));
        } catch {
            /* sin storage no hay récord */
        }
    }, []);

    const isSmall = size.w > 0 && size.w < 720;
    const count = isSmall ? 22 : 34;
    const len = isSmall ? size.w * 0.78 : Math.min(size.w * 0.44, size.h * 0.78);
    const thick = isSmall ? 6 : 8;

    const newDeal = useCallback((n: number) => {
        totalRef.current = n;
        setSticks(deal(n));
        setScore(0);
        setStrikes(0);
        setStartedAt(null);
        setElapsed(0);
        setFinalTime(null);
        setShake(null);
        setCollapsed(false);
    }, []);

    // Primer reparto cuando ya se conoce el tamaño
    const ready = size.w > 0;
    useEffect(() => {
        if (ready && totalRef.current === 0) newDeal(count);
    }, [ready, count, newDeal]);

    // Cronómetro
    useEffect(() => {
        if (startedAt === null || finalTime !== null) return;
        const id = window.setInterval(() => setElapsed(Date.now() - startedAt), 250);
        return () => window.clearInterval(id);
    }, [startedAt, finalTime]);

    const segs = useMemo(() => {
        const map = new Map<string, Seg>();
        for (const s of sticks) map.set(s.id, segOf(s, size.w, size.h, len));
        return map;
    }, [sticks, size.w, size.h, len]);

    const blockersOf = useCallback(
        (stick: Stick) => {
            const mine = segs.get(stick.id);
            if (!mine) return [];
            return sticks
                .filter((o) => o.z > stick.z && intersects(mine, segs.get(o.id)!))
                .map((o) => o.id);
        },
        [segs, sticks],
    );

    const won = totalRef.current > 0 && sticks.length === 0 && !collapsed;

    const pick = (stick: Stick) => {
        if (collapsed) return;
        const now = Date.now();
        if (startedAt === null) setStartedAt(now);
        const blockers = blockersOf(stick);
        if (blockers.length > 0) {
            const next = strikes + 1;
            setStrikes(next);
            setShake({ id: stick.id, blockers, n: now });
            if (next >= MAX_STRIKES) {
                setCollapsed(true);
                window.setTimeout(() => newDeal(count), reduceMotion ? 900 : 1500);
            }
            return;
        }
        setScore((v) => v + KINDS[stick.kind].points);
        const remaining = sticks.filter((s) => s.id !== stick.id);
        setSticks(remaining);
        if (remaining.length === 0) {
            const time = now - (startedAt ?? now);
            setFinalTime(time);
            if (best === null || time < best) {
                setBest(time);
                try {
                    localStorage.setItem(BEST_KEY, String(time));
                } catch {
                    /* sin storage no hay récord */
                }
            }
        }
    };

    const tip = thick * 2.4;
    const body = [
        `M ${-len / 2} 0`,
        `L ${-len / 2 + tip} ${-thick / 2}`,
        `L ${len / 2 - tip} ${-thick / 2}`,
        `L ${len / 2} 0`,
        `L ${len / 2 - tip} ${thick / 2}`,
        `L ${-len / 2 + tip} ${thick / 2}`,
        "Z",
    ].join(" ");
    const bandW = Math.max(5, len * 0.018);
    const bandAt = [0.2, 0.26, 0.74, 0.8].map((p) => -len / 2 + len * p);

    const playing = startedAt !== null && finalTime === null && !collapsed;
    const shownTime = finalTime ?? elapsed;

    return (
        <div ref={wrapRef} className="absolute inset-0 z-20 pointer-events-none select-none">
            {ready && (
                <svg
                    width={size.w}
                    height={size.h}
                    viewBox={`0 0 ${size.w} ${size.h}`}
                    className="absolute inset-0 overflow-visible"
                    role="img"
                    aria-label={t("game.aria")}
                >
                    <AnimatePresence>
                        {sticks.map((s) => {
                            const x = s.cx * size.w;
                            const y = s.cy * size.h;
                            const kind = KINDS[s.kind];
                            const shaking = shake?.id === s.id;
                            const blocking = shake?.blockers.includes(s.id);
                            const a = (s.angle * Math.PI) / 180;
                            // sale deslizándose sobre su propio eje, alejándose del centro
                            const dir = Math.cos(a) * (x - size.w / 2) + Math.sin(a) * (y - size.h / 2) >= 0 ? 1 : -1;
                            const outX = x + Math.cos(a) * len * 1.15 * dir;
                            const outY = y + Math.sin(a) * len * 1.15 * dir;
                            const fall = collapsed
                                ? { x: x + (x - size.w / 2) * 0.5, y: size.h + len, rotate: s.angle + s.spin, opacity: 0 }
                                : { x, y, rotate: s.angle, opacity: 1 };
                            return (
                                <motion.g
                                    key={s.id}
                                    initial={
                                        reduceMotion
                                            ? { x, y, rotate: s.angle, opacity: 0 }
                                            : { x, y: y - size.h * 0.9, rotate: s.angle + s.spin, opacity: 0 }
                                    }
                                    animate={fall}
                                    exit={{ x: outX, y: outY, opacity: 0, transition: { duration: reduceMotion ? 0.15 : 0.45, ease: "easeIn" } }}
                                    transition={
                                        collapsed
                                            ? { duration: reduceMotion ? 0.3 : 0.9, ease: "easeIn", delay: reduceMotion ? 0 : (totalRef.current - s.z) * 0.012 }
                                            : reduceMotion
                                              ? { duration: 0.3 }
                                              : { type: "spring", stiffness: 110, damping: 15, delay: 0.25 + s.z * 0.035 }
                                    }
                                    style={{ transformBox: "fill-box", transformOrigin: "center" }}
                                >
                                    <motion.g
                                        key={shaking || blocking ? shake?.n : "still"}
                                        animate={
                                            shaking && !reduceMotion
                                                ? { rotate: [0, -2.2, 2.2, -1.4, 1.4, 0] }
                                                : blocking && !reduceMotion
                                                  ? { y: [0, -3, 0] }
                                                  : {}
                                        }
                                        transition={{ duration: 0.45 }}
                                        style={{ transformBox: "fill-box", transformOrigin: "center" }}
                                    >
                                        <path d={body} fill="#0f151c" opacity={0.16} transform={`translate(0 ${thick * 0.55})`} />
                                        <g
                                            className="pointer-events-auto cursor-pointer [touch-action:pan-y]"
                                            onClick={() => pick(s)}
                                        >
                                            {/* zona de toque más generosa que el palito */}
                                            <line x1={-len / 2} x2={len / 2} y1={0} y2={0} stroke="transparent" strokeWidth={thick * 2.6} />
                                            <path d={body} fill={kind.body} stroke={blocking ? "#faf2e9" : "none"} strokeWidth={1.5} />
                                            {bandAt.map((bx, i) => (
                                                <rect key={i} x={bx} y={-thick / 2} width={bandW} height={thick} fill={kind.band} />
                                            ))}
                                        </g>
                                    </motion.g>
                                </motion.g>
                            );
                        })}
                    </AnimatePresence>
                </svg>
            )}

            {/* Marcador */}
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 px-4 pb-4 md:px-8 md:pb-6 font-mono text-[11px] md:text-xs uppercase tracking-[0.14em] text-ink">
                <div className="max-w-[60%] space-y-1" aria-live="polite">
                    <p className="font-semibold">{t("game.title")}</p>
                    <p className="text-ink/60 normal-case tracking-normal">
                        {collapsed
                            ? t("game.collapsed")
                            : won
                              ? t("game.won", { time: formatTime(shownTime), score })
                              : playing
                                ? t("game.playing")
                                : t("game.hint")}
                    </p>
                </div>
                <div className="flex items-center gap-3 md:gap-5 pointer-events-auto">
                    <span className="flex gap-1" aria-label={t("game.strikes", { n: strikes, max: MAX_STRIKES })}>
                        {Array.from({ length: MAX_STRIKES }).map((_, i) => (
                            <span
                                key={i}
                                className={`block h-2 w-2 rounded-full border border-ink ${i < strikes ? "bg-tomato border-tomato" : ""}`}
                            />
                        ))}
                    </span>
                    <span className="tabular-nums">{formatTime(shownTime)}</span>
                    <span className="tabular-nums">{String(score).padStart(3, "0")} pts</span>
                    {best !== null && <span className="hidden md:inline text-ink/60 tabular-nums">{t("game.best")} {formatTime(best)}</span>}
                    <button
                        type="button"
                        onClick={() => newDeal(count)}
                        className="rounded-full border border-ink px-3 py-1 hover:bg-ink hover:text-bone transition-colors"
                    >
                        {won ? t("game.again") : t("game.deal")}
                    </button>
                </div>
            </div>
        </div>
    );
}
