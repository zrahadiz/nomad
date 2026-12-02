import {
  Banknote,
  BriefcaseBusiness,
  Building2,
  Bus,
  CarFront,
  Check,
  CircleDollarSign,
  CircleEllipsis,
  Coffee,
  Coins,
  CreditCard,
  Dumbbell,
  Gift,
  Globe,
  GraduationCap,
  HandCoins,
  HeartPulse,
  House,
  Landmark,
  Laptop,
  MoreHorizontal,
  Music,
  PiggyBank,
  Plane,
  Plus,
  Receipt,
  ShoppingBag,
  Smartphone,
  Tag,
  TrainFront,
  Utensils,
  Vault,
  Wallet,
  X,
} from "lucide-react-native";

// Canonical names use kebab-case because these are also stored in Supabase.
export const categoryIconOptions = [
  "tag",
  "wallet",
  "shopping-bag",
  "utensils",
  "car-front",
  "bus",
  "train-front",
  "coffee",
  "house",
  "plane",
  "briefcase-business",
  "banknote",
  "gift",
  "graduation-cap",
  "heart-pulse",
  "dumbbell",
  "laptop",
  "music",
  "receipt",
  "hand-coins",
  "building-2",
  "smartphone",
  "credit-card",
  "landmark",
  "piggy-bank",
  "coins",
  "circle-dollar-sign",
  "vault",
  "globe",
  "ellipsis",
] as const;

export type CategoryIconName = (typeof categoryIconOptions)[number];

// All supported icon names live in this registry.
// PascalCase aliases are retained for backward compatibility.
export const iconRegistry = {
  // Canonical kebab-case names
  check: Check,
  tag: Tag,
  wallet: Wallet,
  "shopping-bag": ShoppingBag,
  utensils: Utensils,
  "car-front": CarFront,
  bus: Bus,
  "train-front": TrainFront,
  coffee: Coffee,
  house: House,
  plane: Plane,
  "briefcase-business": BriefcaseBusiness,
  banknote: Banknote,
  gift: Gift,
  "graduation-cap": GraduationCap,
  "heart-pulse": HeartPulse,
  dumbbell: Dumbbell,
  laptop: Laptop,
  music: Music,
  receipt: Receipt,
  "hand-coins": HandCoins,
  "building-2": Building2,
  smartphone: Smartphone,
  "credit-card": CreditCard,
  landmark: Landmark,
  "piggy-bank": PiggyBank,
  coins: Coins,
  "circle-dollar-sign": CircleDollarSign,
  vault: Vault,
  globe: Globe,
  ellipsis: CircleEllipsis,
  "more-horizontal": MoreHorizontal,
  plus: Plus,
  x: X,

  // Legacy database names and aliases
  car: CarFront,
  "circle-ellipsis": CircleEllipsis,

  // PascalCase aliases used by older AppIcon and category code
  Tag,
  Wallet,
  ShoppingBag,
  Utensils,
  CarFront,
  Bus,
  TrainFront,
  Coffee,
  House,
  Plane,
  BriefcaseBusiness,
  Banknote,
  Gift,
  GraduationCap,
  HeartPulse,
  Dumbbell,
  Laptop,
  Music,
  Receipt,
} as const;

export type AppIconName = keyof typeof iconRegistry;

export function getIconComponent(name: string | null | undefined) {
  if (name && Object.prototype.hasOwnProperty.call(iconRegistry, name)) {
    return iconRegistry[name as AppIconName];
  }

  return Tag;
}

// Converts legacy names to canonical names when opening the category editor.
export function getCategoryIconName(
  name: string | null | undefined,
): CategoryIconName {
  if (name && categoryIconOptions.includes(name as CategoryIconName)) {
    return name as CategoryIconName;
  }

  const legacyIcon = name ? iconRegistry[name as AppIconName] : undefined;

  if (legacyIcon) {
    const matchingName = categoryIconOptions.find(
      (iconName) => iconRegistry[iconName] === legacyIcon,
    );

    if (matchingName) return matchingName;
  }

  return "tag";
}
