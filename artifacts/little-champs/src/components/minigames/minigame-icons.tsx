import type React from "react";
import {
  Boxes,
  Calculator,
  Compass,
  Eye,
  FlipHorizontal2,
  Scale,
  Search,
  Shapes,
  Sparkles,
  SunMoon,
} from "lucide-react";
import type { MinigameId } from "@/lib/minigames-config";

export const MINIGAME_ICONS: Record<MinigameId, React.ComponentType<{ className?: string }>> = {
  "was-fehlt": Eye,
  "reihe-weiter": Shapes,
  "genau-genug": Calculator,
  "sortier-express": Boxes,
  "leuchtfolge": Sparkles,
  "spiegelbild": FlipHorizontal2,
  "schatten-detektiv": SunMoon,
  "finde-den-fehler": Search,
  "weg-zum-schatz": Compass,
  "helden-waage": Scale,
};
