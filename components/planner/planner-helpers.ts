import {
  BookOpen,
  Briefcase,
  Cake,
  ClipboardList,
  Dumbbell,
  ScrollText,
  type LucideIcon,
} from "lucide-react"
import { format } from "date-fns"
import type { CalendarCategoryIconName } from "@/types/pdf"

/**
 * Central `icon-name → LucideIcon` map. Keeps the enum narrow so
 * TypeScript will yell if a new category id is added without a
 * matching icon, and lets the UI layer own the heavy imports
 * instead of dragging them through the store types.
 */
export const CATEGORY_ICONS: Record<CalendarCategoryIconName, LucideIcon> = {
  ScrollText,
  Briefcase,
  Cake,
  ClipboardList,
  BookOpen,
  Dumbbell,
}

/**
 * Timezone-safe calendar-day key.
 *
 * Using `format(date, "yyyy-MM-dd")` (local time) instead of
 * `toISOString()` avoids the "one-day-earlier-in-Brazil" bug that
 * happens when the naive UTC slice shifts a midnight-local date
 * into the previous day.
 */
export function toDateKey(date: Date): string {
  return format(date, "yyyy-MM-dd")
}
