import { siteConfig } from "../config/site";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function Footer() {
    const { t } = useTranslation();

    return (
        <footer className="bg-bone border-t border-ink/15">
            <div className="container mx-auto px-4 md:px-8 py-16 md:py-20">
                <div
                    className="w-full bg-ink aspect-[1287/172]"
                    role="img"
                    aria-label={siteConfig.name}
                    style={{
                        WebkitMaskImage: "url(/SnFLogo.png)",
                        maskImage: "url(/SnFLogo.png)",
                        WebkitMaskRepeat: "no-repeat",
                        maskRepeat: "no-repeat",
                        WebkitMaskSize: "contain",
                        maskSize: "contain",
                    }}
                />
                <div className="mt-12 grid gap-10 md:grid-cols-12">
                    <p className="md:col-span-5 text-lg text-muted-foreground max-w-sm">{t("footer.tagline")}</p>
                    <nav className="md:col-span-3 flex flex-col gap-2">
                        <Link to="/rules" className="hover:text-tomato transition-colors">{t("footer.rules")}</Link>
                        <Link to="/faq" className="hover:text-tomato transition-colors">{t("footer.faq")}</Link>
                    </nav>
                    <nav className="md:col-span-4 flex flex-col gap-2">
                        <a href={siteConfig.links.instagram} target="_blank" rel="noreferrer" className="hover:text-tomato transition-colors">Instagram</a>
                        <a href={siteConfig.links.filmfreeway} target="_blank" rel="noreferrer" className="hover:text-tomato transition-colors">FilmFreeway</a>
                        <a href={`mailto:${siteConfig.contact.email}`} className="hover:text-tomato transition-colors">{siteConfig.contact.email}</a>
                    </nav>
                </div>
                <div className="mt-14 pt-6 border-t border-ink/15 flex flex-col md:flex-row justify-between gap-3 text-sm text-muted-foreground">
                    <p>&copy; {new Date().getFullYear()} {siteConfig.name}</p>
                    <p>
                        {t("footer.organizedBy")}{" "}
                        <a href={siteConfig.links.souts} target="_blank" rel="noreferrer" className="text-ink underline underline-offset-4 hover:text-tomato transition-colors">
                            SOUTS
                        </a>
                    </p>
                </div>
            </div>
        </footer>
    );
}
