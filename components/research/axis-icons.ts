import { Coins, Globe2, Laptop, Newspaper, Pickaxe, Sprout, type LucideIcon } from "lucide-react"
import type { ResearchAxisKey } from "@/lib/research-catalog"

/** Icône d'un axe de recherche, partagée par l'explorateur et les pages /research. */
export const AXIS_ICONS: Record<ResearchAxisKey, LucideIcon> = {
  entrepreneuriat: Sprout,
  mines: Pickaxe,
  finance: Coins,
  numerique: Laptop,
  international: Globe2,
  medias: Newspaper,
}
