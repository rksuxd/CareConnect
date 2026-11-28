import { BookOpen, Package, Shirt, Sparkles, Utensils, Heart } from "lucide-react";

const ICONS = {
  food: Utensils,
  clothing: Shirt,
  hygiene: Sparkles,
  "school-supplies": BookOpen,
  household: Package,
};

export default function CategoryIcon({ slug, size = 22 }) {
  const Icon = ICONS[slug] || Heart;
  return <Icon size={size} aria-hidden="true" />;
}
