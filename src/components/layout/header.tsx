import { ModeToggle } from "@/components/layout/mode-toggle";
import { useState, useEffect, useRef } from "react";
import { NavLink } from "react-router";
import { ListIcon, XIcon, GearIcon, ShootingStarIcon } from "@phosphor-icons/react";
// import LanguageSelector from "@/components/layout/lenguageSelector";
import { useTranslation } from 'react-i18next';
import logo from '@/assets/ibuki_doro.png'
import { Button } from "../ui/button";

export default function Header() {
    const [isOpen, setIsOpen] = useState(false);
    const [isVisible, setIsVisible] = useState(true);
    const lastScrollY = useRef(0);
    const { t } = useTranslation();

    const toggleMenu = () => setIsOpen(!isOpen);

    useEffect(() => {
        const handleScroll = () => {
            const currentScrollY = window.scrollY;

            // Siempre visible si estamos en la parte superior o si el menú móvil está abierto
            if (currentScrollY <= 10) {
                setIsVisible(true);
            } else if (isOpen) {
                setIsVisible(true);
            } else if (currentScrollY + 10 < lastScrollY.current) {
                // Scrolleando hacia arriba
                setIsVisible(true);
            } else if (currentScrollY > lastScrollY.current) {
                // Scrolleando hacia abajo
                setIsVisible(false);
            }

            lastScrollY.current = currentScrollY;
        };

        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, [isOpen]);

    const publicLinks = [
        { name: t("header.builder"), path: "/" },
        { name: t("header.dataBank"), path: "/data-bank" },
        { name: t("baseStats.lightCone", { ns: "builder" }), path: "/light-cones" },
        { name: t("relics.title", { ns: "builder" }), path: "/relics" },
        { name: t("header.teams"), path: "/teams" },
        { name: t("header.dmg"), path: "/dmg-calc" },
        { name: t("header.speed"), path: "/speed-calc" },
        // { name: t("header.settings"), path: "/settings" },
    ];

    return (
        <header
            className={`sticky top-0 bg-muted p-4 z-50 transition-transform duration-300 ${isVisible ? "translate-y-0" : "-translate-y-full"
                }`}
        >
            <nav className="flex justify-between items-center w-full">
                {/* Mobile Menu Button */}
                <button
                    className="md:hidden p-2 -ml-2 rounded-md hover:bg-black/20 focus:outline-none transition-colors"
                    onClick={toggleMenu}
                    aria-label="Toggle menu"
                >
                    {isOpen ? <XIcon size={24} /> : <ListIcon size={24} />}
                </button>

                <img src={logo} alt="logo" className="h-10 w-10 mx-1" />


                {/* Desktop Menu */}
                <ul className="hidden md:flex flex-row items-center flex-1">
                    {publicLinks.map((link) => (
                        <li key={link.path} className="rounded-md overflow-hidden">
                            <NavLink
                                className={({ isActive }) =>
                                    `px-4 py-2 block transition-colors duration-200 hover:bg-primary/10 dark:hover:bg-black/20 ${isActive ? "text-primary font-bold" : ""}`
                                }
                                to={link.path}
                            >
                                {link.name}
                            </NavLink>
                        </li>
                    ))}
                </ul>

                <div className="flex gap-1">
                    <NavLink to="/changelog">
                        <Button size="icon" type="button">
                            <ShootingStarIcon weight="bold" size={24} />
                        </Button>
                    </NavLink>
                    <NavLink to="/settings" className={({ isActive }) => isActive ? "text-primary" : ""}>
                        <Button variant="outline" size="icon" type="button">
                            <GearIcon size={24} />
                        </Button>
                    </NavLink>
                    {/* Para el desarrollo, luego se puede comentar o borrar */}
                    {/* <LanguageSelector /> */}
                    <ModeToggle />
                </div>
            </nav>

            {/* Mobile Menu Dropdown */}
            {isOpen && (
                <div className="md:hidden absolute top-full left-0 w-full bg-muted animate-in slide-in-from-top-4 duration-500 ease-out shadow-xl border-t border-white/10 flex flex-col">
                    <ul className="flex flex-col">
                        {publicLinks.map((link) => (
                            <li key={link.path} className="px-3">
                                <NavLink
                                    className={({ isActive }) =>
                                        `px-6 py-4 block transition-colors duration-200 hover:bg-black/20  ${isActive ? "text-primary font-bold" : ""}`
                                    }
                                    to={link.path}
                                    onClick={() => setIsOpen(false)}
                                >
                                    {link.name}
                                </NavLink>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </header>
    )
}
