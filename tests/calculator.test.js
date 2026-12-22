import { describe, it, expect } from 'vitest'
import {
  calcMaturityDate,
  calcExpectedEarning,
  calcMaturityAmount,
  calcAnnualRate,
  formatMoney,
  getTodayStr,
  isPositiveNumber,
} from '../src/utils/calculator'

describe('calculator', () => {
  it('calculates maturity dates by calendar year/month and exact days', () => {
    expect(calcMaturityDate('2026-01-15', 1, '年')).toBe('2027-01-15')
    expect(calcMaturityDate('2024-02-29', 1, '年')).toBe('2025-02-28')
    expect(calcMaturityDate('2026-01-15', 6, '月')).toBe('2026-07-15')
    expect(calcMaturityDate('2026-01-31', 1, '月')).toBe('2026-02-28')
    expect(calcMaturityDate('2026-01-01', 90, '天')).toBe('2026-04-01')
    expect(calcMaturityDate('2026-01-01', 1.5, '年')).toBe('2027-07-03')
    expect(calcMaturityDate('2026-01-01', 0, '年')).toBe('')
  })

  it('calculates expected earning and maturity amount accurately', () => {
    expect(calcExpectedEarning(100000, 2.5, 1, '年')).toBe(2500)
    expect(calcMaturityAmount(100000, 2.5, 1, '年')).toBe(102500)
    expect(calcExpectedEarning(100000, 3, 6, '月')).toBe(1500)
    expect(calcExpectedEarning(36500, 3, 100, '天')).toBe(300)
    expect(calcExpectedEarning(0, 3, 1, '年')).toBe(0)
    expect(calcExpectedEarning(-1000, 3, 1, '年')).toBe(0)
  })

  it('reverse-calculates annual rate and guards against division by zero', () => {
    expect(calcAnnualRate(100000, 2500, 1, '年')).toBe(2.5)
    expect(calcAnnualRate(100000, 1500, 6, '月')).toBe(3)
    expect(calcAnnualRate(36500, 300, 100, '天')).toBe(3)
    expect(calcAnnualRate(0, 100, 1, '年')).toBeNull()
    expect(calcAnnualRate(10000, 100, 0, '年')).toBeNull()
    expect(calcAnnualRate(10000, -10, 1, '年')).toBeNull()
  })

  it('formats money safely and returns local YYYY-MM-DD date', () => {
    expect(formatMoney(12345.6)).toBe('12,345.60')
    expect(formatMoney(NaN)).toBe('0.00')
    expect(formatMoney(undefined)).toBe('0.00')
    expect(getTodayStr()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(isPositiveNumber('100')).toBe(true)
    expect(isPositiveNumber('0')).toBe(false)
    expect(isPositiveNumber('-5')).toBe(false)
  })
})
