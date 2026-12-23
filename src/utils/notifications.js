import { Capacitor, registerPlugin } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'

const CHANNEL_ID = 'maturity'
const LEGACY_NOTIF_ID_BASE = 1000
const PRODUCT_ID_STRIDE = 100
const MAX_RULES = 10
const TEST_NOTIF_ID = 999999
const ENABLED_KEY = 'finance_manager_notif_enabled'
const PROMPTED_KEY = 'finance_manager_notif_prompted'
const RULES_KEY = 'finance_manager_notif_rules'

export const DEFAULT_REMINDER_RULES = [
  { id: '0-09:00', daysBefore: 0, time: '09:00' },
]

const AppSettings = registerPlugin('AppSettings')

let channelCreated = false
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

export function buildProductNotificationId(productId, ruleIndex) {
  return productId * PRODUCT_ID_STRIDE + ruleIndex
}

export async function ensureNotificationChannel() {
  if (!isNativePlatform() || channelCreated) return
  try {
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: '到期提醒',
      description: '理财产品到期通知',
      importance: 4,
      visibility: 1,
      vibration: true,
      lights: true,
    })
    channelCreated = true
  } catch {}
}

/**
 * 实时检查系统通知权限，不缓存拒绝结果
 * 返回 'granted' | 'denied' | 'prompt' | 'web'
 */
export async function checkNotificationPermission() {
  if (!isNativePlatform()) return 'web'
  try {
    const res = await LocalNotifications.checkPermissions()
    return res?.display || 'prompt'
  } catch {
    return 'denied'
  }
}

/**
 * 主动向系统发起通知权限请求
 */
export async function requestNotificationPermission() {
  if (!isNativePlatform()) return false
  try {
    const res = await LocalNotifications.requestPermissions()
    const granted = res?.display === 'granted'
    if (granted) {
      await ensureNotificationChannel()
    }
    return granted
  } catch {
    return false
  }
}

/**
 * 打开 Android 系统本应用的通知设置页
 */
export async function openSystemNotificationSettings() {
  if (!isNativePlatform()) return false
  try {
    await AppSettings.openNotificationSettings()
    return true
  } catch {
    return false
  }
}

/**
 * 打开 Android 系统精确闹钟（闹钟和提醒）设置页
 */
export async function openExactAlarmSettings() {
  if (!isNativePlatform()) return false
  try {
    await AppSettings.openExactAlarmSettings()
    return true
  } catch {
    return false
  }
}

/**
 * 打开「到期提醒」通知频道设置页（用于检查横幅/声音/静音）
 */
export async function openChannelSettings() {
  if (!isNativePlatform()) return false
  try {
    await AppSettings.openChannelSettings({ channelId: CHANNEL_ID })
    return true
  } catch {
    return openSystemNotificationSettings()
  }
}

/**
 * 获取 Android 原生通知与精确闹钟诊断信息
 */
export async function getNotificationDiagnostics() {
  if (!isNativePlatform()) {
    return {
      sdkInt: 0,
      notificationsEnabled: false,
      canScheduleExactAlarms: true,
      channelImportance: 4,
    }
  }
  await ensureNotificationChannel()
  try {
    return await AppSettings.getNotificationDiagnostics()
  } catch {
    return {
      sdkInt: 0,
      notificationsEnabled: true,
      canScheduleExactAlarms: true,
      channelImportance: -1,
    }
  }
}

async function canScheduleNow() {
  if (!isNativePlatform()) return false
  if (!isNotificationEnabled()) return false
  const perm = await checkNotificationPermission()
  if (perm !== 'granted') return false
  await ensureNotificationChannel()
  return true
}

/**
 * 按用户自定义的提醒规则为单个产品排程多条到期通知
 */
export async function scheduleProductReminder(product) {
  if (!product?.id) return
  await cancelProductReminder(product.id)

  if (product.status !== 'holding') return
  if (!(await canScheduleNow())) return

  const rules = getReminderRules()
  if (rules.length === 0) return

  const now = Date.now()
  const notifications = []

  rules.forEach((rule, index) => {
    const trigger = computeReminderTriggerDate(product.endDate, rule.daysBefore, rule.time)
    if (!trigger || trigger.getTime() <= now) return

    const body = rule.daysBefore === 0
      ? `「${product.name}」今日到期`
      : `「${product.name}」还有 ${rule.daysBefore} 天到期（到期日 ${product.endDate}）`

    notifications.push({
      id: buildProductNotificationId(product.id, index),
      channelId: CHANNEL_ID,
      title: '理财到期提醒',
      body,
      schedule: { at: trigger, allowWhileIdle: true },
      smallIcon: 'ic_stat_notify',
      ongoing: false,
      autoCancel: true,
    })
  })

  if (notifications.length === 0) return

  try {
    await LocalNotifications.schedule({ notifications })
  } catch {}
}

/**
 * 取消单个或多个产品的全部到期通知（含旧版 ID 兼容清理）
 */
export async function cancelProductReminder(productIds) {
  if (!isNativePlatform()) return
  const ids = Array.isArray(productIds) ? productIds : [productIds]
  const valid = ids.filter(id => Number.isInteger(id))
  if (valid.length === 0) return

  const toCancel = []
  for (const pid of valid) {
    toCancel.push({ id: LEGACY_NOTIF_ID_BASE + pid })
    for (let i = 0; i < MAX_RULES; i++) {
      toCancel.push({ id: buildProductNotificationId(pid, i) })
    }
  }

  try {
    await LocalNotifications.cancel({ notifications: toCancel })
  } catch {}
}

/**
 * 取消所有已排程的本地通知
 */
export async function cancelAllReminders() {
  if (!isNativePlatform()) return
  try {
    const pending = await LocalNotifications.getPending()
    if (pending?.notifications?.length) {
      await LocalNotifications.cancel({
        notifications: pending.notifications.map(n => ({ id: n.id })),
      })
    }
  } catch {}
}

/**
 * 仅在 App 本次冷启动时恢复一次持有中产品的到期通知
 */
export async function syncRemindersOnBoot(products) {
  if (bootedSyncDone) return
  bootedSyncDone = true
  await rescheduleAllReminders(products)
}

/**
 * 全量重排所有持有中产品的到期通知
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
 * 立即发送一条测试通知（不经过闹钟），快速验证系统通知通道与横幅是否正常
 */
export async function sendImmediateTestNotification() {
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
  await ensureNotificationChannel()
  const diag = await getNotificationDiagnostics()
  if (diag.channelImportance === 0) {
    return { ok: false, reason: 'channel_blocked' }
  }

  try {
    await LocalNotifications.schedule({
      notifications: [{
        id: TEST_NOTIF_ID - 1,
        channelId: CHANNEL_ID,
        title: '理财管家 · 通知通道正常',
        body: '您已成功收到立即测试通知，系统通知与横幅权限工作正常。',
        smallIcon: 'ic_stat_notify',
        ongoing: false,
        autoCancel: true,
      }],
    })
    return { ok: true }
  } catch (err) {
    return { ok: false, reason: err?.message || 'schedule_failed' }
  }
}

/**
 * 发送一条延迟测试通知，完整验证 AlarmManager 精确闹钟 + 通知频道链路
 */
export async function sendTestNotification(delaySeconds = 5) {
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
  await ensureNotificationChannel()

  const diag = await getNotificationDiagnostics()
  if (diag.channelImportance === 0) {
    return { ok: false, reason: 'channel_blocked' }
  }
  if (diag.canScheduleExactAlarms === false) {
    return { ok: false, reason: 'no_exact_alarm' }
  }

  const trigger = new Date(Date.now() + Math.max(1, delaySeconds) * 1000)
  try {
    await LocalNotifications.cancel({ notifications: [{ id: TEST_NOTIF_ID }] })
  } catch {}

  try {
    await LocalNotifications.schedule({
      notifications: [{
        id: TEST_NOTIF_ID,
        channelId: CHANNEL_ID,
        title: '理财管家 · 5 秒闹钟测试成功',
        body: '后台精确闹钟工作正常，将按您设置的提醒时间准时通知。',
        schedule: { at: trigger, allowWhileIdle: true },
        smallIcon: 'ic_stat_notify',
        ongoing: false,
        autoCancel: true,
      }],
    })
    return { ok: true }
  } catch (err) {
    return { ok: false, reason: err?.message || 'schedule_failed' }
  }
}
