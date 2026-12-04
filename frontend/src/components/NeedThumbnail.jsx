import { useState } from "react";
import CategoryIcon from "./CategoryIcon";

export default function NeedThumbnail({ need, size = 20, className = "h-10 w-10 rounded-full", iconClassName = "bg-gradient-to-br from-sky-100 to-sky-200 text-brand-800" }) {
  const [failed, setFailed] = useState(false);

  if (need.image_url && !failed) {
    return (
      <img
        src={need.image_url}
        alt={need.item_name}
        onError={() => setFailed(true)}
        className={`${className} object-cover`}
      />
    );
  }

  return (
    <span className={`flex items-center justify-center ${className} ${iconClassName}`}>
      <CategoryIcon slug={need.category_slug} size={size} />
    </span>
  );
}
