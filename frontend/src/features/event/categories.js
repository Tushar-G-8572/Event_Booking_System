export const EVENT_CATEGORIES = [
  { value: "concert", label: "Concert" },
  { value: "conference", label: "Conference" },
  { value: "sports", label: "Sports" },
  { value: "theatre", label: "Theatre" },
];

const CATEGORY_STYLE_MAP = {
  concert: "bg-concert-soft text-concert",
  conference: "bg-conference-soft text-conference",
  sports: "bg-sports-soft text-sports",
  theatre: "bg-theatre-soft text-theatre",
};

export function getCategoryChip(category) {
  const normalized = typeof category === "string" ? category.toLowerCase() : "";
  const match = EVENT_CATEGORIES.find((item) => item.value === normalized);
  return {
    label: match ? match.label : category || "Other",
    className: CATEGORY_STYLE_MAP[normalized] || "bg-page text-muted",
  };
}
