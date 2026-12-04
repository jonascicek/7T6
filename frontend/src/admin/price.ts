export function parsePrice(value: string): number | null | undefined {
  const text = value.trim()
  if (!text) return null
  const match = /^(\d{1,7})(?:[,.](\d{1,2}))?$/.exec(text)
  if (!match) return undefined
  return Number(match[1]) * 100 + Number((match[2] || '').padEnd(2, '0'))
}

export function priceForInput(cents: number | null): string {
  return cents == null ? '' : `${Math.floor(cents / 100)},${String(cents % 100).padStart(2, '0')}`
}
