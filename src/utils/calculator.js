import dayjs from 'dayjs'

export function calcMaturityDate(startDate, periodValue, periodUnit) {
  const days = periodUnit === '年' ? Math.round(periodValue * 365) : Math.round(periodValue * 30)
  return dayjs(startDate).add(days, 'day').format('YYYY-MM-DD')
}

export function calcMaturityAmount(principal, annualRate, periodValue, periodUnit) {
  const yearFraction = periodUnit === '年' ? periodValue : periodValue / 12
  const earning = principal * (annualRate / 100) * yearFraction
  return Math.round((principal + earning) * 100) / 100
}

export function calcExpectedEarning(principal, annualRate, periodValue, periodUnit) {
  const yearFraction = periodUnit === '年' ? periodValue : periodValue / 12
  return Math.round(principal * (annualRate / 100) * yearFraction * 100) / 100
}

export function calcRemainingDays(endDate) {
  return dayjs(endDate).diff(dayjs().startOf('day'), 'day')
}

export function calcProgress(startDate, endDate) {
  const total = dayjs(endDate).diff(dayjs(startDate), 'day')
  const elapsed = dayjs().diff(dayjs(startDate), 'day')
  if (total <= 0) return 100
  return Math.min(100, Math.max(0, Math.round((elapsed / total) * 100)))
}
