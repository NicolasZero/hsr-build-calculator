import { useState } from "react"
import {
    ArrowLeftIcon,
    DiamondsFourIcon,
    FolderUserIcon,
    FolderStarIcon,
    UsersThreeIcon,
} from "@phosphor-icons/react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import SavedCharactersPage from "@/components/dataBank/savedCharacters"
import SavedLightCone from "@/components/dataBank/savedLightCone"
import SavedRelicsPage from "@/components/dataBank/savedRelics"
import SavedTeamsPage from "@/components/dataBank/savedTeams"

const dataSections = [
    { key: "characters", icon: FolderUserIcon, available: true },
    { key: "teams", icon: UsersThreeIcon, available: true },
    { key: "lightCones", icon: FolderStarIcon, available: true },
    { key: "relics", icon: DiamondsFourIcon, available: true },
] as const

type ActiveDataSection = "characters" | "teams" | "lightCones" | "relics"

export default function DataBankPage() {
    const { t } = useTranslation("dataBank")
    const [activeSection, setActiveSection] = useState<ActiveDataSection | null>(null)

    if (activeSection) {
        return (
            <>
                <div className="text-primary mx-auto w-full max-w-7xl px-4 pt-4 md:px-8">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setActiveSection(null)}
                    >
                        <ArrowLeftIcon aria-hidden="true" />
                        {t("dataBank.back")}
                    </Button>
                </div>
                {activeSection === "characters" ? (
                    <SavedCharactersPage />
                ) : activeSection === "teams" ? (
                    <SavedTeamsPage />
                ) : activeSection === "lightCones" ? (
                    <SavedLightCone />
                ) : (
                    <SavedRelicsPage />
                )}
            </>
        )
    }

    return (
        <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 md:px-8">
            <header className="border bg-muted/40 p-6">
                <h1 className="text-2xl font-semibold">{t("dataBank.title")}</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    {t("dataBank.description")}
                </p>
            </header>

            <section
                aria-label={t("dataBank.title")}
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
            >
                {dataSections.map(({ key, icon: Icon, available }) => (
                    <Button
                        key={key}
                        type="button"
                        variant="outline"
                        disabled={!available}
                        onClick={() => {
                            if (key === "characters" || key === "teams" || key === "lightCones" || key === "relics") {
                                setActiveSection(key)
                            }
                        }}
                        className="h-full flex-col items-start justify-start hover:shadow-lg hover:shadow-primary gap-4 whitespace-normal p-5 text-left"
                    >
                        <Icon weight="duotone" className="text-primary size-40 self-center" aria-hidden="true" />
                        <span className="flex flex-col items-start gap-1">
                            <span className="text-base font-semibold">
                                {t(`dataBank.${key}`)}
                            </span>
                            <span className="text-sm font-normal text-muted-foreground">
                                {t(`dataBank.${key}Description`)}
                            </span>
                            {!available && (
                                <span className="mt-2 text-xs font-medium text-primary">
                                    {t("dataBank.comingSoon")}
                                </span>
                            )}
                        </span>
                    </Button>
                ))}
            </section>
        </main>
    )
}