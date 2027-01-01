// The calendar's days by keyboard, on web, as in the WAI-ARIA date picker: the
// arrows move a day or a week, Home and End to the week's ends, Page Up and Page
// Down a month, with Shift a year.

export interface CalendarDay {
  year: number
  /** from 0 */
  month: number
  day: number
}

interface PressedKey {
  key: string
  shiftKey?: boolean
  altKey?: boolean
  ctrlKey?: boolean
  metaKey?: boolean
}

interface MoveOptions {
  /** the day's place in its week's row */
  column: number
  min?: CalendarDay
  max?: CalendarDay
}

const toTime = ({ year, month, day }: CalendarDay) => Date.UTC(year, month, day)

export const isSameDay = (a: CalendarDay | null, b: CalendarDay) => !!a && toTime(a) === toTime(b)

function addDays ({ year, month, day }: CalendarDay, days: number): CalendarDay {
  const date = new Date(Date.UTC(year, month, day + days))
  return { year: date.getUTCFullYear(), month: date.getUTCMonth(), day: date.getUTCDate() }
}

// the same day of another month, or that month's last one
function addMonths ({ year, month, day }: CalendarDay, months: number): CalendarDay {
  const first = addDays({ year, month: month + months, day: 1 }, 0)
  const last = addDays({ ...first, month: first.month + 1 }, -1)
  return { ...first, day: Math.min(day, last.day) }
}

const MOVES: Record<string, (day: CalendarDay, column: number, months: number) => CalendarDay> = {
  ArrowLeft: day => addDays(day, -1),
  ArrowRight: day => addDays(day, 1),
  ArrowUp: day => addDays(day, -7),
  ArrowDown: day => addDays(day, 7),
  Home: (day, column) => addDays(day, -column),
  End: (day, column) => addDays(day, 6 - column),
  PageUp: (day, column, months) => addMonths(day, -months),
  PageDown: (day, column, months) => addMonths(day, months)
}

// The day a key leads to from `day`, null for a key the calendar doesn't take.
// Days before `min` and after `max` can't be picked: a key stops at them
export function moveDay (day: CalendarDay, event: PressedKey, { column, min, max }: MoveOptions): CalendarDay | null {
  // the browser's own (Alt and the left arrow go a page back)
  if (event.altKey || event.ctrlKey || event.metaKey) return null
  const move = Object.prototype.hasOwnProperty.call(MOVES, event.key) ? MOVES[event.key] : undefined
  if (!move) return null
  const next = move(day, column, event.shiftKey ? 12 : 1)
  if (min && toTime(next) < toTime(min)) return min
  if (max && toTime(next) > toTime(max)) return max
  return next
}

// How many months a page is from the one shown
export const countMonths = (shown: CalendarDay, day: CalendarDay) => (day.year - shown.year) * 12 + day.month - shown.month

// The page's one Tab stop: the day the keys stand on, else the picked one, else
// the shown month's first
export function getTabStop<T extends CalendarDay> (
  days: T[],
  { current, picked, month }: { current: CalendarDay | null, picked: CalendarDay, month: number }
): T | undefined {
  return days.find(item => isSameDay(current, item)) ??
    days.find(item => isSameDay(picked, item)) ??
    days.find(item => item.month === month)
}
