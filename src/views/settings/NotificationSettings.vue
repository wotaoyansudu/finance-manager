<template>
  <div class="page is-subpage">
    <header class="page-header">
      <div class="sub-head-left">
        <button class="back-btn" type="button" aria-label="返回设置" @click="goBack">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>
        <h1 class="page-title">到期提醒设置</h1>
      </div>
    </header>

    <div class="content">
      <section class="group">
        <div class="card">
          <div class="switch-row">
            <div class="row-info">
              <div class="row-label">开启到期提醒</div>
              <div class="row-hint">
                {{ reminderRules.length > 0 ? `已设置 ${reminderRules.length} 个提醒时间，自动为持有中产品排程` : '请添加至少一个提醒时间' }}
              </div>
            </div>
            <van-switch
              :model-value="notifEnabled"
              size="22px"
              active-color="#1B4332"
              inactive-color="#D8D0BE"
              @update:model-value="handleToggleNotif"
            />
          </div>

          <div class="status-row">
            <span class="status-label">系统通知权限</span>
            <span class="status-pill" :class="permBadgeClass">{{ permStatusText }}</span>
          </div>

          <div class="status-row" v-if="isNativePlatform()">
            <span class="status-label">精确闹钟权限（后台准时提醒）</span>
            <button
              v-if="!canExactAlarm"
              type="button"
              class="status-pill is-denied is-clickable"
              @click="handleOpenExactAlarm"
            >
              未开启 · 去开启 ›
            </button>
            <span v-else class="status-pill is-granted">已开启</span>
          </div>
        </div>
      </section>

      <section class="group">
        <div class="group-head">
          <span class="group-title">提醒时间规则（可添加多个）</span>
          <button class="add-chip-btn" type="button" @click="openRuleModal">+ 添加提醒</button>
        </div>
        <div class="card rules-card">
          <div class="rules-list" v-if="reminderRules.length > 0">
            <div class="rule-item" v-for="rule in reminderRules" :key="rule.id">
              <span class="rule-text num">{{ formatRuleLabel(rule) }}</span>
              <button class="rule-del-btn" type="button" aria-label="删除规则" @click="handleDeleteRule(rule.id)">
                <van-icon name="cross" size="14" />
              </button>
            </div>
          </div>
          <div class="rules-empty" v-else>暂未设置提醒时间，点击右上角「+ 添加提醒」</div>
        </div>
      </section>

      <section class="group">
        <div class="group-title">权限与测试</div>
        <div class="card action-card">
          <van-button round block plain type="primary" @click="handleRequestPermission">
            重新请求系统通知权限
          </van-button>
          <van-button
            round
            block
            plain
            type="primary"
            :disabled="!notifEnabled || permStatus !== 'granted'"
            @click="handleSendImmediateTest"
          >
            立即发送测试通知
          </van-button>
          <van-button
            round
            block
            type="primary"
            :disabled="!notifEnabled || permStatus !== 'granted'"
            @click="handleSendTestNotif"
          >
            发送 5 秒后台测试通知
          </van-button>
          <p class="action-tip">
            先点「立即发送」确认通知栏/横幅可见；再点「5 秒后台测试」并可将应用划掉，5 秒后闹钟通知仍会准时弹出。
          </p>
        </div>
      </section>
    </div>

    <van-popup v-model:show="showRuleModal" teleport="body" position="bottom" round safe-area-inset-bottom :style="{ maxHeight: '85%' }">
      <div class="rule-popup">
        <h3>添加提醒时间</h3>
        <div class="rule-field-label">选择提醒日期</div>
        <div class="preset-days">
          <button
            v-for="item in PRESET_DAYS"
            :key="item.days"
            type="button"
            class="preset-chip"
            :class="{ active: !isCustomDays && Number(ruleForm.daysBefore) === item.days }"
            @click="selectPresetDay(item.days)"
          >
            {{ item.label }}
          </button>
          <button
            type="button"
            class="preset-chip"
            :class="{ active: isCustomDays }"
            @click="selectCustomDay"
          >
            自定义
          </button>
        </div>
        <div class="rule-input-card">
          <van-field
            v-if="isCustomDays"
            v-model="ruleForm.daysBefore"
            type="digit"
            label="提前天数"
            placeholder="输入 0 - 365 的整数"
          >
            <template #extra>天前</template>
          </van-field>
          <van-field
            :model-value="ruleForm.time"
            is-link
            readonly
            label="通知时间"
            placeholder="默认 09:00，点击修改"
            @click="showTimePicker = true"
          />
        </div>
        <div class="rule-preview">
          将在 <b class="num">{{ previewRuleText }}</b> 发送到期提醒
        </div>
        <van-button round block type="primary" @click="handleAddRule">保存提醒时间</van-button>
      </div>
    </van-popup>

    <van-popup v-model:show="showTimePicker" teleport="body" position="bottom" round safe-area-inset-bottom>
      <van-time-picker
        v-model="timePickerVal"
        title="选择提醒时间"
        @confirm="onTimeConfirm"
        @cancel="showTimePicker = false"
      />
    </van-popup>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { showConfirmDialog, showToast } from 'vant'
import { useProductStore } from '../../stores/product'
import {
  isNativePlatform,
  isNotificationEnabled,
  setNotificationEnabled,
  checkNotificationPermission,
  requestNotificationPermission,
  openSystemNotificationSettings,
  openExactAlarmSettings,
  openChannelSettings,
  getNotificationDiagnostics,
  rescheduleAllReminders,
  cancelAllReminders,
  sendImmediateTestNotification,
  sendTestNotification,
  getReminderRules,
  saveReminderRules,
  formatRuleLabel,
} from '../../utils/notifications'

const router = useRouter()
const productStore = useProductStore()

const PRESET_DAYS = [
  { days: 0, label: '到期当天' },
  { days: 1, label: '前 1 天' },
  { days: 3, label: '前 3 天' },
  { days: 5, label: '前 5 天' },
  { days: 7, label: '前 7 天' },
  { days: 15, label: '前 15 天' },
  { days: 30, label: '前 1 个月' },
]

const notifEnabled = ref(isNotificationEnabled())
const permStatus = ref(isNativePlatform() ? 'prompt' : 'web')
const canExactAlarm = ref(true)
const reminderRules = ref(getReminderRules())

const showRuleModal = ref(false)
const showTimePicker = ref(false)
const isCustomDays = ref(false)
const ruleForm = ref({ daysBefore: '0', time: '09:00' })
const timePickerVal = ref(['09', '00'])

const permStatusText = computed(() => {
  if (permStatus.value === 'granted') return '已开启'
  if (permStatus.value === 'web') return '仅手机端生效'
  return '未授权'
})

const permBadgeClass = computed(() => ({
  'is-granted': permStatus.value === 'granted',
  'is-denied': permStatus.value !== 'granted' && permStatus.value !== 'web',
}))

const previewRuleText = computed(() => {
  const d = Number(ruleForm.value.daysBefore)
  const validDays = Number.isInteger(d) && d >= 0 ? d : 0
  return formatRuleLabel({ daysBefore: validDays, time: ruleForm.value.time })
})

function goBack() {
  if (window.history.length > 1) router.back()
  else router.push('/settings')
}

async function refreshNotifPermission() {
  permStatus.value = await checkNotificationPermission()
  if (isNativePlatform()) {
    const diag = await getNotificationDiagnostics()
    canExactAlarm.value = diag.canScheduleExactAlarms !== false
  }
}

async function handleOpenExactAlarm() {
  const ok = await openExactAlarmSettings()
  if (!ok) {
    showToast('请在手机设置 → 应用管理 → 理财管家 → 闹钟和提醒中开启')
  }
}

async function promptOpenExactAlarmSettings() {
  try {
    await showConfirmDialog({
      title: '需要开启「闹钟和提醒」权限',
      message: '当前系统限制了精确闹钟权限，5 秒及到期定时提醒会被系统延迟或拦截。请前往开启「闹钟和提醒」后重试。',
      confirmButtonText: '前往开启',
      cancelButtonText: '稍后再说',
    })
  } catch {
    return
  }
  await handleOpenExactAlarm()
}

async function promptOpenChannelSettings() {
  try {
    await showConfirmDialog({
      title: '「到期提醒」通知频道已被关闭',
      message: '系统的应用通知总开关已开，但「到期提醒」子频道被关闭或静音了，请前往系统通知频道开启。',
      confirmButtonText: '前往频道设置',
      cancelButtonText: '稍后再说',
    })
  } catch {
    return
  }
  await openChannelSettings()
}

async function promptOpenSystemSettings() {
  try {
    await showConfirmDialog({
      title: '需要系统通知权限',
      message: 'Android 系统已拦截重复弹窗，请前往系统「通知设置」手动开启「理财管家」的通知权限。',
      confirmButtonText: '前往系统设置',
      cancelButtonText: '稍后再说',
    })
  } catch {
    return
  }
  const ok = await openSystemNotificationSettings()
  if (!ok) {
    showToast('请手动在手机设置 → 应用管理 → 理财管家 → 通知中开启')
  }
}

async function handleToggleNotif(nextVal) {
  if (!nextVal) {
    notifEnabled.value = false
    setNotificationEnabled(false)
    await cancelAllReminders()
    showToast('已关闭到期提醒')
    return
  }

  if (!isNativePlatform()) {
    notifEnabled.value = true
    setNotificationEnabled(true)
    showToast('已开启（通知仅在手机端生效）')
    return
  }

  let granted = (await checkNotificationPermission()) === 'granted'
  if (!granted) {
    granted = await requestNotificationPermission()
  }
  await refreshNotifPermission()

  if (granted) {
    notifEnabled.value = true
    setNotificationEnabled(true)
    await productStore.ensureInitialized()
    await rescheduleAllReminders(productStore.products)
    showToast('已开启到期提醒')
  } else {
    notifEnabled.value = false
    setNotificationEnabled(false)
    await promptOpenSystemSettings()
  }
}

async function handleRequestPermission() {
  if (!isNativePlatform()) {
    showToast('请在 Android 手机端请求系统通知权限')
    return
  }
  const granted = await requestNotificationPermission()
  await refreshNotifPermission()
  if (granted) {
    notifEnabled.value = true
    setNotificationEnabled(true)
    await productStore.ensureInitialized()
    await rescheduleAllReminders(productStore.products)
    showToast('通知权限已开启')
  } else {
    await promptOpenSystemSettings()
  }
}

async function handleSendImmediateTest() {
  const res = await sendImmediateTestNotification()
  if (res.ok) {
    showToast('已立即发送测试通知，请查看顶部通知栏')
  } else if (res.reason === 'no_permission') {
    await handleRequestPermission()
  } else if (res.reason === 'channel_blocked') {
    await promptOpenChannelSettings()
  } else if (res.reason === 'disabled') {
    showToast('请先开启到期提醒开关')
  } else if (res.reason === 'web') {
    showToast('请在手机端测试本地通知')
  } else {
    showToast(`发送失败：${res.reason}`)
  }
}

async function handleSendTestNotif() {
  const res = await sendTestNotification(5)
  if (res.ok) {
    showToast('已安排 5 秒后台闹钟通知，请留意顶部通知栏')
  } else if (res.reason === 'no_permission') {
    await handleRequestPermission()
  } else if (res.reason === 'no_exact_alarm') {
    canExactAlarm.value = false
    await promptOpenExactAlarmSettings()
  } else if (res.reason === 'channel_blocked') {
    await promptOpenChannelSettings()
  } else if (res.reason === 'disabled') {
    showToast('请先开启到期提醒开关')
  } else if (res.reason === 'web') {
    showToast('请在手机端测试本地通知')
  } else {
    showToast(`发送测试通知失败：${res.reason}`)
  }
}

function openRuleModal() {
  if (reminderRules.value.length >= 10) {
    showToast('最多可添加 10 个提醒时间')
    return
  }
  isCustomDays.value = false
  ruleForm.value = { daysBefore: '0', time: '09:00' }
  timePickerVal.value = ['09', '00']
  showRuleModal.value = true
}

function selectPresetDay(days) {
  isCustomDays.value = false
  ruleForm.value.daysBefore = String(days)
}

function selectCustomDay() {
  isCustomDays.value = true
  if (PRESET_DAYS.some(item => String(item.days) === String(ruleForm.value.daysBefore))) {
    ruleForm.value.daysBefore = ''
  }
}

function onTimeConfirm({ selectedValues }) {
  const [hh, mm] = selectedValues
  ruleForm.value.time = `${hh}:${mm}`
  showTimePicker.value = false
}

async function handleAddRule() {
  const d = Number(ruleForm.value.daysBefore)
  if (ruleForm.value.daysBefore === '' || !Number.isInteger(d) || d < 0 || d > 365) {
    showToast('请输入 0 到 365 之间的整数天数')
    return
  }
  const newId = `${d}-${ruleForm.value.time}`
  if (reminderRules.value.some(r => r.id === newId)) {
    showToast('该提醒时间已存在')
    return
  }
  reminderRules.value = saveReminderRules([
    ...reminderRules.value,
    { daysBefore: d, time: ruleForm.value.time },
  ])
  showRuleModal.value = false
  await productStore.ensureInitialized()
  await rescheduleAllReminders(productStore.products)
  showToast('已添加提醒时间并同步闹钟')
}

async function handleDeleteRule(ruleId) {
  reminderRules.value = saveReminderRules(reminderRules.value.filter(r => r.id !== ruleId))
  await productStore.ensureInitialized()
  await rescheduleAllReminders(productStore.products)
  showToast('已移除该提醒时间')
}

function handleVisibilityChange() {
  if (document.visibilityState === 'visible') {
    refreshNotifPermission()
  }
}

onMounted(async () => {
  await productStore.ensureInitialized()
  await refreshNotifPermission()
  document.addEventListener('visibilitychange', handleVisibilityChange)
})

onUnmounted(() => {
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})
</script>

<style scoped>
.content { padding: 4px 16px 28px; }
.group { margin-bottom: 18px; }
.group-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  padding: 0 4px;
}
.group-title {
  font-size: calc(12px * var(--font-scale, 1));
  font-weight: 600;
  color: var(--text-muted);
  margin-bottom: 8px;
  padding-left: 4px;
}
.group-head .group-title { margin-bottom: 0; padding-left: 0; }
.add-chip-btn {
  border: none;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: calc(12px * var(--font-scale, 1));
  font-weight: 700;
  padding: 4px 11px;
  border-radius: 999px;
  cursor: pointer;
}
.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  box-shadow: var(--card-shadow);
  padding: 15px 14px;
}
.switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border);
}
.row-info { flex: 1; min-width: 0; }
.row-label { font-size: calc(15px * var(--font-scale, 1)); font-weight: 700; color: var(--text); }
.row-hint { font-size: calc(12px * var(--font-scale, 1)); color: var(--text-muted); margin-top: 2px; }
.status-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 12px;
}
.status-label { font-size: calc(13px * var(--font-scale, 1)); color: var(--text-muted); }
.status-pill {
  font-size: calc(12px * var(--font-scale, 1));
  font-weight: 600;
  padding: 2px 10px;
  border-radius: 999px;
  background: var(--surface-alt);
  color: var(--text-muted);
}
.status-pill.is-granted { background: var(--accent-soft); color: var(--accent); }
.status-pill.is-denied { background: rgba(184, 66, 51, 0.12); color: var(--danger); }
.status-pill.is-clickable { border: none; cursor: pointer; }
.rules-list { display: flex; flex-wrap: wrap; gap: 8px; }
.rule-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: var(--surface-alt);
  border: 1px solid var(--border);
  border-radius: 999px;
  padding: 6px 8px 6px 12px;
}
.rule-text { font-size: calc(13px * var(--font-scale, 1)); font-weight: 600; color: var(--text); }
.rule-del-btn {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: none;
  background: var(--surface);
  color: var(--text-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.rules-empty { font-size: calc(13px * var(--font-scale, 1)); color: var(--text-muted); }
.action-card { display: flex; flex-direction: column; gap: 10px; }
.action-tip { font-size: calc(12px * var(--font-scale, 1)); color: var(--text-muted); line-height: 1.5; margin-top: 2px; }
.rule-popup { padding: 20px 18px 28px; }
.rule-popup h3 {
  font-family: var(--font-display);
  font-size: calc(18px * var(--font-scale, 1));
  margin-bottom: 14px;
  color: var(--text);
}
.rule-field-label { font-size: calc(12px * var(--font-scale, 1)); color: var(--text-muted); margin-bottom: 8px; }
.preset-days { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
.preset-chip {
  border: 1px solid var(--border);
  background: var(--surface-alt);
  color: var(--text);
  font-size: calc(12px * var(--font-scale, 1));
  font-weight: 600;
  padding: 6px 12px;
  border-radius: 999px;
  cursor: pointer;
}
.preset-chip.active { background: var(--accent); color: var(--accent-fg); border-color: var(--accent); }
.rule-input-card {
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  overflow: hidden;
  margin-bottom: 12px;
}
.rule-preview {
  font-size: calc(13px * var(--font-scale, 1));
  color: var(--text-muted);
  background: var(--accent-soft);
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  margin-bottom: 16px;
}
.rule-preview b { color: var(--accent); }
</style>
