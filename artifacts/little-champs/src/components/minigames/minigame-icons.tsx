import type React from "react";
import {
  Boxes,
  Calculator,
  Compass,
  Eye,
  FlipHorizontal2,
  Grid2x2,
  Grid3x3,
  Layers,
  Search,
  Shapes,
  Sparkles,
  Waypoints,
} from "lucide-react";
import type { MinigameId } from "@/lib/minigames-config";

export const MINIGAME_ICONS: Record<MinigameId, React.ComponentType<{ className?: string }>> = {
  "was-fehlt": Eye,
  "reihe-weiter": Shapes,
  "genau-genug": Calculator,
  "sortier-express": Boxes,
  "leuchtfolge": Sparkles,
  "spiegelbild": FlipHorizontal2,
  "helden-memory": Grid2x2,
  "finde-den-fehler": Search,
  "weg-zum-schatz": Compass,
  "ring-turm": Layers,
  "helden-sudoku": Grid3x3,
  "zahlen-bruecke": Waypoints,
};
