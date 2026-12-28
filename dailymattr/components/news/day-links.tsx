import Link from "next/link"

import { getNewsDays, newsDayPath, type NewsDay } from "@/lib/news"
import { cn } from "@/lib/utils"

// Links between the day pages (/news/day/YYYY-MM-DD): the last few days under the news lists,
// and the whole archive on each day page. They keep every story a few links from /news, so
// readers and search engines can reach the old ones.

const pill =
  "flex h-[2.0625rem] min-w-[2.0625rem] items-center justify-center rounded-full px-3 text-[0.84375rem] leading-none font-semibold whitespace-nowrap tabular-nums transition-colors"
const idle = "bg-[#f3f3f6] text-[#141417] hover:bg-[#e9e9ee]"
const heading = "text-xl leading-7 font-bold tracking-[-0.02em] text-[#141417] sm:text-2xl"

// The dates are plain calendar days, so they are formatted as UTC midnights.
const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options })
  return (date: string) => formatter.format(new Date(`${date}T00:00:00Z`))
}
/** "27 December 2026" */
export const longDay = format({ day: "numeric", month: "long", year: "numeric" })
/** "Sunday" */
export const weekday = format({ weekday: "long" })
const shortDay = format({ weekday: "short", day: "numeric", month: "short" })
const monthName = format({ month: "long", year: "numeric" })

/** The days with stories; none when they can't be read, which only costs these links. */
export const newsDaysOrNone = (): Promise<NewsDay[]> =>
  getNewsDays().catch((error) => {
    console.warn("[news] Couldn't read the days with stories:", error)
    return []
  })

/** "News by day" under the news lists: the last seven days. */
export async function RecentDays() {
  const days = (await newsDaysOrNone()).slice(0, 7)
  if (!days.length) return null
  return (
    <nav aria-labelledby="news-by-day" className="mt-14 border-t border-[#ececf0] pt-10">
      <h2 id="news-by-day" className={heading}>
        News by day
      </h2>
      <ul className="mt-5 flex flex-wrap gap-2">
        {days.map(({ date }) => (
          <li key={date}>
            <Link href={newsDayPath(date)} className={cn(pill, idle)}>
              {shortDay(date)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** The archive on a day page: every day of its month, then the other months. */
export function DayArchive({ date, days }: { date: string; days: NewsDay[] }) {
  const month = date.slice(0, 7)
  const inMonth = days.filter((d) => d.date.startsWith(month)).reverse()
  // Each other month links to its newest day, whose own archive lists the rest of that month.
  const months = [...new Map(days.map((d) => [d.date.slice(0, 7), d.date]).reverse() as [string, string][])]
    .filter(([key]) => key !== month)
    .reverse()
  if (!inMonth.length) return null
  return (
    <nav aria-labelledby="day-archive" className="mt-14 border-t border-[#ececf0] pt-10">
      <h2 id="day-archive" className={heading}>
        {monthName(date)}
      </h2>
      <ul className="mt-5 flex flex-wrap gap-2">
        {inMonth.map((d) => (
          <li key={d.date}>
            <Link
              href={newsDayPath(d.date)}
              aria-label={longDay(d.date)}
              aria-current={d.date === date ? "page" : undefined}
              className={cn(pill, d.date === date ? "bg-brand-blue-deep text-white" : idle)}
            >
              {Number(d.date.slice(8))}
            </Link>
          </li>
        ))}
      </ul>
      {months.length > 0 && (
        <>
          <h3 className="mt-8 text-xs leading-4 font-semibold tracking-[0.08em] text-[#6b6b73] uppercase">Other months</h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {months.map(([key, newest]) => (
              <li key={key}>
                <Link href={newsDayPath(newest)} className={cn(pill, idle)}>
                  {monthName(newest)}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </nav>
  )
}
