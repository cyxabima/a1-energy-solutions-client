export function formatRs(value: number): string {
  return `Rs.${value.toLocaleString()}`
}

export function formatDailyLabel(date: string): string {
  const [year, month, day] = date.split("-").map(Number)
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
  }).format(new Date(Date.UTC(year, month - 1, day)))
}

export function formatMonthlyLabel(date: string): string {
  const [year, month] = date.split("-").map(Number)
  return new Intl.DateTimeFormat("en", {
    month: "short",
    year: "2-digit",
  }).format(new Date(Date.UTC(year, month - 1, 1)))
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}
