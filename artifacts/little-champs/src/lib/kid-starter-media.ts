import { isNativePlatform } from "@/lib/platform";
import { isLegacySkin, isStandardSkin } from "@shared/skin-config";
import { getChildStartArtworkUrl } from "@/lib/start-artwork";

// Dedicated artwork, never a replacement for the regular avatar/background pair.
const mediaBase = isNativePlatform()
  ? "https://littlechamps.net/api/kid-starter-media/v1/"
  : `${import.meta.env.BASE_URL}api/kid-starter-media/v1/`;
// Skins whose transparent WebP cutouts were refined in v2; cache-busted so browsers/iOS bypass 1y immutable cache.
const CUTOUT_V2_SKIN_IDS = new Set([
  "anhanguera",
  "bat-boy",
  "brachiosaurus",
  "brave-knight",
  "cat-girl",
  "crystal-mage",
  "dimorphodon",
  "fire-hero",
  "galaxy-scout",
  "ice-hero",
  "junior-champion",
  "kitchen-hero",
  "level-boss",
  "magical-girl",
  "mint-ballerina",
  "nature-guardian",
  "nature-scout",
  "peach-ballerina",
  "pirate-captain",
  "plasma-bot",
  "princess-tiara",
  "purple-ballerina",
  "raccoon-girl",
  "robot-astronaut",
  "rock-star",
  "shadow-ninja",
  "shield-hero",
  "space-cadet-blue",
  "spinosaurus",
  "swan-ballerina",
  "t-rex",
  "titan-mech",
  "triceratops",
]);

export function getKidStarterHeroUrl(id: string): string {
  if (!isStandardSkin(id)) throw new Error("Only standard heroes belong in the starter selection");
  const versionSuffix = CUTOUT_V2_SKIN_IDS.has(id) ? "?v=2" : "";
  return `${mediaBase}${encodeURIComponent(id)}.webp${versionSuffix}`;
}

export const LEGACY_GOLD_VERSION = "legacy-gold-1";

export function getKidHubV2HeroUrl(id: string): string | null {
  if (isStandardSkin(id)) {
    return getKidStarterHeroUrl(id);
  }
  if (isLegacySkin(id)) {
    return `${mediaBase}${encodeURIComponent(id)}.webp?v=${LEGACY_GOLD_VERSION}`;
  }
  return null;
}

export const KID_STARTER_CARD_BACKGROUND_URL = `${mediaBase}card-background.webp`;
export function getKidStarterBannerUrl(language: string): string {
  return getChildStartArtworkUrl(language);
}
