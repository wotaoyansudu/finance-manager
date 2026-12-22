import dayjs from 'dayjs'

export function getTodayStr() {
  return dayjs().format('YYYY-MM-DD')
}

export function isPositiveNumber(val) {
  const n = Number(val)
  return Number.isFinite(n) && n > 0
}

export function calcYearFraction(periodValue, periodUnit) {
  const v = Number(periodValue)
  if (!Number.isFinite(v) || v <= 0) return 0
  if (periodUnit === '天') return v / 365
  if (periodUnit === '年') return v
  return v / 12
}

/**
 * 按自然日历推算到期日：
 * - 整年/整月使用 dayjs.add(v, 'year' | 'month')，符合银行定期习惯
 * - 小数年/月按 365/30 天折算
 * - 天直接按天数相加
 */
export function calcMaturityDate(startDate, periodValue, periodUnit) {
  const start = dayjs(startDate)
  const v = Number(periodValue)
  if (!start.isValid() || !Number.isFinite(v) || v <= 0) return ''

  if (periodUnit === '天') {
    return start.add(Math.round(v), 'day').format('YYYY-MM-DD')
  }
  if (periodUnit === '年') {
    if (Number.isInteger(v)) {
      return start.add(v, 'year').format('YYYY-MM-DD')
    }
    return start.add(Math.round(v * 365), 'day').format('YYYY-MM-DD')
  }
  if (Number.isInteger(v)) {
    return start.add(v, 'month').format('YYYY-MM-DD')
  }
  return start.add(Math.round(v * 30), 'day').format('YYYY-MM-DD')
}

export function calcExpectedEarning(principal, annualRate, periodValue, periodUnit) {
  const p = Number(principal)
  const r = Number(annualRate)
  const yearFraction = calcYearFraction(periodValue, periodUnit)
  if (!Number.isFinite(p) || !Number.isFinite(r) || p <= 0 || r < 0 || yearFraction <= 0) {
    return 0
  }
  return Math.round(p * (r / 100) * yearFraction * 100) / 100
}

export function calcMaturityAmount(principal, annualRate, periodValue, periodUnit) {
  const p = Number(principal)
  if (!Number.isFinite(p) || p <= 0) return 0
  const earning = calcExpectedEarning(p, annualRate, periodValue, periodUnit)
  return Math.round((p + earning) * 100) / 100
}

export function calcAnnualRate(principal, earning, periodValue, periodUnit) {
  const p = Number(principal)
  const e = Number(earning)
  const yearFraction = calcYearFraction(periodValue, periodUnit)
  if (!Number.isFinite(p) || !Number.isFinite(e) || p <= 0 || e < 0 || yearFraction <= 0) {
    return null
  }
  return Math.round(((e / p) / yearFraction) * 100 * 100) / 100
}

export function calcRemainingDays(endDate) {
  const end = dayjs(endDate).startOf('day')
  if (!end.isValid()) return 0
  return end.diff(dayjs().startOf('day'), 'day')
}

export function formatMoney(n) {
  const num = Number(n)
  if (!Number.isFinite(num)) return '0.00'
  return num.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function calcProgress(startDate, endDate) {
  const start = dayjs(startDate).startOf('day')
  const end = dayjs(endDate).startOf('day')
  const total = end.diff(start, 'day')
  const elapsed = dayjs().startOf('day').diff(start, 'day')
  if (!Number.isFinite(total) || total <= 0) return 100
  return Math.min(100, Math.max(0, Math.round((elapsed / total) * 100)))
}
