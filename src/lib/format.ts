export function formatMoney(value: number): string {
  return `Rs.${value.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}
