import { Capacitor, registerPlugin } from '@capacitor/core'

const MAX_RULES = 10
const ENABLED_KEY = 'finance_manager_notif_enabled'
const PROMPTED_KEY = 'finance_manager_notif_prompted'
const RULES_KEY = 'finance_manager_notif_rules'

export const DEFAULT_REMINDER_RULES = [
  { id: '0-09:00', daysBefore: 0, time: '09:00' },
]

const CalendarReminder = registerPlugin('CalendarReminder')

let bootedSyncDone = false

export function isNativePlatform() {
  return Capacitor.isNativePlatform()
}

export function isNotificationEnabled() {
  try {
    const raw = localStorage.getItem(ENABLED_KEY)
    return raw === null ? true : raw === 'true'
  } catch {
    return true
  }
}

export function setNotificationEnabled(enabled) {
  const val = Boolean(enabled)
  try {
    localStorage.setItem(ENABLED_KEY, String(val))
  } catch {}
  return val
}

export function hasPromptedNotification() {
  try {
    return localStorage.getItem(PROMPTED_KEY) === 'true'
  } catch {
    return false
  }
}

export function markNotificationPrompted() {
  try {
    localStorage.setItem(PROMPTED_KEY, 'true')
  } catch {}
}

export function parseTimeStr(timeStr) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(timeStr || '').trim())
  if (!match) return null
  const hour = Number(match[1])
  const minute = Number(match[2])
  if (!Number.isInteger(hour) || !Number.isInteger(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return null
  }
  return {
    hour,
    minute,
    formatted: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
  }
}

export function normalizeReminderRules(rawRules) {
  if (!Array.isArray(rawRules)) return DEFAULT_REMINDER_RULES.map(r => ({ ...r }))
  const seen = new Set()
  const cleaned = []
  for (const item of rawRules) {
    if (!item || typeof item !== 'object') continue
    const daysBefore = Number(item.daysBefore)
    const parsedTime = parseTimeStr(item.time)
    if (!Number.isInteger(daysBefore) || daysBefore < 0 || daysBefore > 365 || !parsedTime) continue
    const id = `${daysBefore}-${parsedTime.formatted}`
    if (seen.has(id)) continue
    seen.add(id)
    cleaned.push({ id, daysBefore, time: parsedTime.formatted })
    if (cleaned.length >= MAX_RULES) break
  }
  cleaned.sort((a, b) => {
    if (b.daysBefore !== a.daysBefore) return b.daysBefore - a.daysBefore
    return a.time.localeCompare(b.time)
  })
  return cleaned
}

export function getReminderRules() {
  try {
    const raw = localStorage.getItem(RULES_KEY)
    if (!raw) return DEFAULT_REMINDER_RULES.map(r => ({ ...r }))
    const parsed = JSON.parse(raw)
    return normalizeReminderRules(parsed)
  } catch {
    return DEFAULT_REMINDER_RULES.map(r => ({ ...r }))
  }
}

export function saveReminderRules(rules) {
  const normalized = normalizeReminderRules(rules)
  try {
    localStorage.setItem(RULES_KEY, JSON.stringify(normalized))
  } catch {}
  return normalized
}

export function formatRuleLabel(rule) {
  const dayText = rule.daysBefore === 0 ? '到期当天' : `到期前 ${rule.daysBefore} 天`
  return `${dayText} ${rule.time}`
}

/**
 * 按本地日期 + 提前天数 + 时分构造精确触发时间（自动处理跨月/跨年借位）
 */
export function computeReminderTriggerDate(endDate, daysBefore, timeStr) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(endDate || ''))
  const parsedTime = parseTimeStr(timeStr)
  const offset = Number(daysBefore)
  if (!match || !parsedTime || !Number.isInteger(offset) || offset < 0) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  return new Date(year, month - 1, day - offset, parsedTime.hour, parsedTime.minute, 0, 0)
}

export async function ensureNotificationChannel() {
  // 系统日历提醒无需自建通知频道
}

/**
 * 实时检查系统日历权限
 * 返回 'granted' | 'denied' | 'prompt' | 'web'
 */
export async function checkNotificationPermission() {
  if (!isNativePlatform()) return 'web'
  try {
    const res = await CalendarReminder.checkCalendarPermission()
    return res?.status || 'prompt'
  } catch {
    return 'denied'
  }
}

/**
 * 主动向系统发起日历权限请求
 */
export async function requestNotificationPermission() {
  if (!isNativePlatform()) return false
  try {
    const res = await CalendarReminder.requestCalendarPermission()
    return res?.status === 'granted'
  } catch {
    return false
  }
}

/**
 * 打开本应用的系统权限设置页
 */
export async function openSystemNotificationSettings() {
  if (!isNativePlatform()) return false
  try {
    await CalendarReminder.openAppSettings()
    return true
  } catch {
    return false
  }
}

async function canScheduleNow() {
  if (!isNativePlatform()) return false
  if (!isNotificationEnabled()) return false
  const perm = await checkNotificationPermission()
  return perm === 'granted'
}

/**
 * 按用户自定义的提醒规则，将单个产品的到期通知同步写入手机系统日历
 */
export async function scheduleProductReminder(product) {
  if (!product?.id) return
  if (!isNativePlatform()) return

  if (product.status !== 'holding' || !(await canScheduleNow())) {
    await cancelProductReminder(product.id)
    return
  }

  const rules = getReminderRules()
  const now = Date.now()
  const events = []

  rules.forEach((rule) => {
    const trigger = computeReminderTriggerDate(product.endDate, rule.daysBefore, rule.time)
    if (!trigger || trigger.getTime() <= now) return

    const desc = rule.daysBefore === 0
      ? `「${product.name}」今日到期（到期日 ${product.endDate}），请及时查看处理。`
      : `「${product.name}」还有 ${rule.daysBefore} 天到期（到期日 ${product.endDate}）。`

    events.push({
      title: `理财到期提醒：${product.name}`,
      description: desc,
      startTimeMs: trigger.getTime(),
    })
  })

  try {
    await CalendarReminder.syncProductReminders({
      productId: product.id,
      events,
    })
  } catch {}
}

/**
 * 删除单个或多个产品已同步到系统日历的提醒日程
 */
export async function cancelProductReminder(productIds) {
  if (!isNativePlatform()) return
  const ids = Array.isArray(productIds) ? productIds : [productIds]
  const valid = ids.filter(id => Number.isInteger(id))
  if (valid.length === 0) return

  try {
    await CalendarReminder.deleteProductReminders({ productIds: valid })
  } catch {}
}

/**
 * 清除本应用写入系统日历的全部提醒日程（不影响用户个人其他日程）
 */
export async function cancelAllReminders() {
  if (!isNativePlatform()) return
  try {
    await CalendarReminder.clearAllReminders()
  } catch {}
}

/**
 * App 冷启动时同步一次持有中产品的系统日历提醒
 */
export async function syncRemindersOnBoot(products) {
  if (bootedSyncDone) return
  bootedSyncDone = true
  await rescheduleAllReminders(products)
}

/**
 * 全量重排所有持有中产品的系统日历提醒
 */
export async function rescheduleAllReminders(products) {
  if (!isNativePlatform()) return
  await cancelAllReminders()
  if (!(await canScheduleNow())) return

  for (const p of products) {
    if (p.status === 'holding') {
      await scheduleProductReminder(p)
    }
  }
}

/**
 * 在手机系统日历中写入一条 1 分钟后的测试通知日程
 */
export async function sendTestNotification(delayMinutes = 1) {
  if (!isNativePlatform()) {
    return { ok: false, reason: 'web' }
  }
  if (!isNotificationEnabled()) {
    return { ok: false, reason: 'disabled' }
  }
  const perm = await checkNotificationPermission()
  if (perm !== 'granted') {
    return { ok: false, reason: 'no_permission' }
  }

  try {
    const res = await CalendarReminder.scheduleTestReminder({ delayMinutes })
    return {
      ok: true,
      triggerTimeText: res?.triggerTimeText || '',
    }
  } catch (err) {
    return { ok: false, reason: err?.message || 'schedule_failed' }
  }
}
