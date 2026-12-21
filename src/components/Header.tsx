import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { siteConfig } from "../config/site";
import { useTranslation } from "react-i18next";

const logoMask = {
    WebkitMaskImage: "url(/SnFLogo.png)",
    maskImage: "url(/SnFLogo.png)",
    WebkitMaskRepeat: "no-repeat",
    maskRepeat: "no-repeat",
    WebkitMaskPosition: "left center",
    maskPosition: "left center",
    WebkitMaskSize: "contain",
    maskSize: "contain",
} as const;

export function Header() {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const location = useLocation();
    const navigate = useNavigate();
    const { t, i18n } = useTranslation();
    const isEs = i18n.language?.startsWith("es");

    const goTo = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
        e.preventDefault();
        setIsMenuOpen(false);
        const scroll = () => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
        if (location.pathname !== "/") {
            navigate("/");
            setTimeout(scroll, 120);
        } else {
            scroll();
        }
    };

    const navigation = [
        { name: t("nav.edition"), id: "edition" },
        { name: t("nav.awards"), id: "awards" },
        { name: t("nav.films"), id: "films" },
        { name: t("nav.gallery"), id: "gallery" },
        { name: t("nav.jury"), id: "jury" },
    ];

    const langButton = (
        <button
            onClick={() => i18n.changeLanguage(isEs ? "en" : "es")}
            className="label px-2 py-1 hover:text-tomato transition-colors"
            aria-label={isEs ? "Switch to English" : "Cambiar a español"}
        >
            {isEs ? "EN" : "ES"}
        </button>
    );

    return (
        <header className="sticky top-0 z-50 w-full border-b border-ink/15 bg-bone/90 backdrop-blur-md">
            <div className="container mx-auto flex h-16 items-center justify-between gap-6 px-4 md:px-8">
                <Link to="/" aria-label={siteConfig.name} className="shrink-0">
                    <span className="block h-6 w-44 bg-ink" style={logoMask} />
                </Link>

                <nav className="hidden lg:flex gap-7 items-center">
                    {navigation.map((item) => (
                        <a key={item.id} href={`/#${item.id}`} onClick={(e) => goTo(e, item.id)} className="text-sm font-medium hover:text-tomato transition-colors">
                            {item.name}
                        </a>
                    ))}
                </nav>

                <div className="flex items-center gap-2 md:gap-4">
                    {langButton}
                    <a
                        href={siteConfig.links.filmfreeway}
                        target="_blank"
                        rel="noreferrer"
                        className="hidden sm:inline-block rounded-full bg-ink text-bone px-4 py-2 text-sm font-medium hover:bg-tomato transition-colors"
                    >
                        {t("nav.cta")}
                    </a>
                    <button className="p-2 lg:hidden" onClick={() => setIsMenuOpen(!isMenuOpen)} aria-label="Menu" aria-expanded={isMenuOpen}>
                        {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                    </button>
                </div>
            </div>

            {isMenuOpen && (
                <nav className="absolute top-16 left-0 w-full bg-bone border-b border-ink/15 px-4 py-6 lg:hidden flex flex-col gap-4">
                    {navigation.map((item) => (
                        <a key={item.id} href={`/#${item.id}`} onClick={(e) => goTo(e, item.id)} className="text-2xl font-semibold tracking-tight">
                            {item.name}
                        </a>
                    ))}
                    <a href={siteConfig.links.filmfreeway} target="_blank" rel="noreferrer" className="mt-2 self-start rounded-full bg-ink text-bone px-5 py-2.5 font-medium">
                        {t("nav.cta")}
                    </a>
                </nav>
            )}
        </header>
    );
}
