import { describe, it, expect, beforeEach } from 'vitest'
import {
  FONT_SIZE_OPTIONS,
  getFontOption,
  loadFontSizeKey,
  saveAndApplyFontSize,
} from '../src/utils/settings'
import {
  isNotificationEnabled,
  setNotificationEnabled,
  hasPromptedNotification,
  markNotificationPrompted,
  getReminderRules,
  saveReminderRules,
  computeReminderTriggerDate,
  formatRuleLabel,
  buildProductNotificationId,
} from '../src/utils/notifications'

describe('settings font size', () => {
  const store = new Map()

  beforeEach(() => {
    store.clear()
    globalThis.localStorage = {
      getItem: k => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: k => store.delete(k),
    }
  })

  it('defaults to normal and falls back safely on invalid keys', () => {
    expect(loadFontSizeKey()).toBe('normal')
    expect(getFontOption('unknown').key).toBe('normal')
    expect(getFontOption('unknown').scale).toBe(1)
  })

  it('persists selected font size option', () => {
    expect(FONT_SIZE_OPTIONS.map(o => o.key)).toEqual(['small', 'normal', 'large', 'xlarge'])
    const saved = saveAndApplyFontSize('large')
    expect(saved.scale).toBe(1.12)
    expect(loadFontSizeKey()).toBe('large')
  })

  it('persists notification switch and first-launch prompt state', () => {
    expect(isNotificationEnabled()).toBe(true)
    setNotificationEnabled(false)
    expect(isNotificationEnabled()).toBe(false)
    setNotificationEnabled(true)
    expect(isNotificationEnabled()).toBe(true)

    expect(hasPromptedNotification()).toBe(false)
    markNotificationPrompted()
    expect(hasPromptedNotification()).toBe(true)
  })

  it('normalizes, sorts, deduplicates and persists custom reminder rules', () => {
    expect(getReminderRules()).toEqual([{ id: '0-09:00', daysBefore: 0, time: '09:00' }])

    const saved = saveReminderRules([
      { daysBefore: 0, time: '11:00' },
      { daysBefore: 5, time: '10:00' },
      { daysBefore: 5, time: '10:00' },
      { daysBefore: 5, time: '08:30' },
      { daysBefore: -1, time: '09:00' },
    ])
    expect(saved).toEqual([
      { id: '5-08:30', daysBefore: 5, time: '08:30' },
      { id: '5-10:00', daysBefore: 5, time: '10:00' },
      { id: '0-11:00', daysBefore: 0, time: '11:00' },
    ])
    expect(getReminderRules()).toEqual(saved)
    expect(formatRuleLabel(saved[1])).toBe('到期前 5 天 10:00')
    expect(formatRuleLabel(saved[2])).toBe('到期当天 11:00')
  })

  it('computes exact local trigger dates across month boundaries and unique IDs', () => {
    const dt = computeReminderTriggerDate('2026-03-02', 5, '10:15')
    expect(dt.getFullYear()).toBe(2026)
    expect(dt.getMonth()).toBe(1) // February (0-indexed)
    expect(dt.getDate()).toBe(25)
    expect(dt.getHours()).toBe(10)
    expect(dt.getMinutes()).toBe(15)

    expect(buildProductNotificationId(1, 0)).toBe(100)
    expect(buildProductNotificationId(1, 1)).toBe(101)
    expect(buildProductNotificationId(2, 0)).toBe(200)
  })
})
