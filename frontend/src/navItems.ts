import type { IconName } from "./icons";

export type NavItem = { to: string; label: string; icon: IconName };

export const NAV_ITEMS: NavItem[] = [
  { to: "/", label: "Home", icon: "home" },
  { to: "/sammlung", label: "Sammlung", icon: "collection" },
  { to: "/tagebuch", label: "Tagebuch", icon: "diary" },
  { to: "/wunschliste", label: "Wunschliste", icon: "wishlist" },
  { to: "/zufall", label: "Zufall", icon: "random" },
  { to: "/statistiken", label: "Statistiken", icon: "stats" },
  { to: "/optionen", label: "Optionen", icon: "options" },
];

// the bottom bar shows the first four, the rest is in the more menu
export const BAR_ITEMS = NAV_ITEMS.slice(0, 4);
export const MORE_ITEMS = NAV_ITEMS.slice(4);
