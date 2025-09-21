/**
 * 数值与单位格式化工具
 */

export type NumberFormatOptions = {
  decimals?: number
  trimZeros?: boolean
  thousand?: boolean
}

export function formatNumber(value: number | null | undefined, opts: NumberFormatOptions = {}): string {
  if (value === null || value === undefined || Number.isNaN(value as number)) return '-'
  const { decimals = 2, trimZeros = false, thousand = true } = opts
  const fixed = (value as number).toFixed(decimals)
  const trimmed = trimZeros ? fixed.replace(/\.0+$/,'').replace(/(\.\d*[1-9])0+$/,'$1') : fixed
  if (!thousand) return trimmed
  const [intPart, fracPart] = trimmed.split('.')
  const intWithComma = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return fracPart ? `${intWithComma}.${fracPart}` : intWithComma
}

export function formatCurrency(value: number | null | undefined, currency = '¥', opts: NumberFormatOptions = {}): string {
  return `${currency}${formatNumber(value, opts)}`
}

export function formatPower(value: number | null | undefined, unit: 'kW' | 'MW' | 'GW' = 'MW', opts: NumberFormatOptions = {}): string {
  return `${formatNumber(value, { decimals: 1, ...opts })} ${unit}`
}

export function formatPricePerMWh(value: number | null | undefined, currency = '¥', opts: NumberFormatOptions = {}): string {
  return `${formatCurrency(value, currency, { decimals: 2, ...opts })}/MWh`
}

export function formatPercent(value: number | null | undefined, opts: NumberFormatOptions = {}): string {
  if (value === null || value === undefined || Number.isNaN(value as number)) return '-'
  const { decimals = 1, trimZeros = true } = opts
  const n = value as number
  const s = formatNumber(n, { decimals, trimZeros, thousand: false })
  return `${s}%`
}

/**
 * ECharts tooltip 辅助
 */
export function tooltipLine(label: string, value: string, color?: string, marker?: string) {
  const colored = color ? ` style=\"color: ${color};\"` : ''
  const m = marker || ''
  return `<div${colored}>${m} ${label}: ${value}</div>`
}

