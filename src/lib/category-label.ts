import type { Category } from "@/services/category"

export const CATEGORY_SEPARATOR = " › "

type CategoryLike = Pick<Category, "_id" | "name" | "slug" | "path">

/** Build human-readable breadcrumb labels from category slug paths (e.g. "Solar › Inverter"). */
export function buildCategoryLabels<T extends CategoryLike>(
  categories: T[],
): Map<string, string> {
  const bySlug = new Map(categories.map((c) => [c.slug, c.name]))
  return new Map(
    categories.map((c) => [
      c._id,
      (c.path ?? "")
        .split(",")
        .filter(Boolean)
        .map((slug) => bySlug.get(slug) ?? slug)
        .join(CATEGORY_SEPARATOR) || c.name,
    ]),
  )
}
