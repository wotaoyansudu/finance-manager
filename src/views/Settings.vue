<template>
  <div class="page">
    <header class="page-header">
      <h1 class="page-title">设置</h1>
    </header>

    <div class="content">
      <section class="group">
        <div class="group-title">实用工具</div>
        <div class="menu-card">
          <button class="menu-row" type="button" @click="router.push('/calculator')">
            <span class="menu-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <rect x="4" y="3" width="16" height="18" rx="2.5" />
                <path d="M8 7h8" />
                <path d="M8 12h2M14 12h2M8 16h2M14 16h2" />
              </svg>
            </span>
            <span class="menu-body">
              <span class="menu-name">收益计算器</span>
              <span class="menu-desc">预期收益试算、反算年化利率</span>
            </span>
            <span class="menu-arrow">›</span>
          </button>

          <button class="menu-row" type="button" @click="router.push('/settings/backup')">
            <span class="menu-icon is-gold">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 3v12" />
                <path d="m7 10 5 5 5-5" />
                <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
              </svg>
            </span>
            <span class="menu-body">
              <span class="menu-name">数据备份与恢复</span>
              <span class="menu-desc">{{ accountStore.accounts.length }} 个账户 · {{ productStore.products.length }} 条记录</span>
            </span>
            <span class="menu-arrow">›</span>
          </button>
        </div>
      </section>

      <section class="group">
        <div class="group-title">偏好设置</div>
        <div class="menu-card">
          <button class="menu-row" type="button" @click="router.push('/settings/notifications')">
            <span class="menu-icon is-jade">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
            </span>
            <span class="menu-body">
              <span class="menu-name">到期提醒设置</span>
              <span class="menu-desc">通知开关、自定义多次提醒时间</span>
            </span>
            <span class="menu-status num">{{ notifSummary }}</span>
            <span class="menu-arrow">›</span>
          </button>

          <button class="menu-row" type="button" @click="router.push('/settings/font')">
            <span class="menu-icon is-warm">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 20 10 4h4l6 16" />
                <path d="M6.5 14h11" />
              </svg>
            </span>
            <span class="menu-body">
              <span class="menu-name">字体大小</span>
              <span class="menu-desc">调整软件整体文字缩放比例</span>
            </span>
            <span class="menu-status num">{{ fontOption.label }} {{ Math.round(fontOption.scale * 100) }}%</span>
            <span class="menu-arrow">›</span>
          </button>
        </div>
      </section>

      <section class="group">
        <div class="group-title">关于</div>
        <div class="menu-card about-card">
          <div class="about-row">
            <span>应用版本</span>
            <span class="num about-val">v1.8</span>
          </div>
          <div class="about-row">
            <span>数据存储</span>
            <span class="about-val">纯本地离线存储</span>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAccountStore } from '../stores/account'
import { useProductStore } from '../stores/product'
import { getFontOption, loadFontSizeKey } from '../utils/settings'
import { isNotificationEnabled, getReminderRules } from '../utils/notifications'

const router = useRouter()
const accountStore = useAccountStore()
const productStore = useProductStore()

const fontOption = ref(getFontOption(loadFontSizeKey()))
const notifEnabled = ref(isNotificationEnabled())
const ruleCount = ref(getReminderRules().length)

const notifSummary = computed(() => {
  if (!notifEnabled.value) return '已关闭'
  return `${ruleCount.value} 个时间`
})

onMounted(async () => {
  fontOption.value = getFontOption(loadFontSizeKey())
  notifEnabled.value = isNotificationEnabled()
  ruleCount.value = getReminderRules().length
  await accountStore.ensureLoaded()
  await productStore.ensureInitialized()
})
</script>

<style scoped>
.content {
  padding: 4px 16px 28px;
}
.group {
  margin-bottom: 18px;
}
.group-title {
  font-size: calc(12px * var(--font-scale, 1));
  font-weight: 600;
  color: var(--text-muted);
  margin-bottom: 8px;
  padding-left: 4px;
  letter-spacing: 0.03em;
}
.menu-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  box-shadow: var(--card-shadow);
  overflow: hidden;
}
.menu-row {
  width: 100%;
  border: none;
  background: transparent;
  padding: 15px 14px;
  display: flex;
  align-items: center;
  gap: 12px;
  text-align: left;
  cursor: pointer;
}
.menu-row + .menu-row {
  border-top: 1px solid var(--border);
}
.menu-row:active {
  background: var(--surface-alt);
}
.menu-icon {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background: var(--accent-soft);
  color: var(--accent);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.menu-icon.is-gold {
  background: var(--gold-soft);
  color: var(--gold-text);
}
.menu-icon.is-jade {
  background: rgba(45, 106, 79, 0.12);
  color: var(--positive);
}
.menu-icon.is-warm {
  background: #EFE8DC;
  color: #5E503F;
}
.menu-icon svg {
  width: 19px;
  height: 19px;
}
.menu-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.menu-name {
  font-size: calc(15px * var(--font-scale, 1));
  font-weight: 700;
  color: var(--text);
}
.menu-desc {
  font-size: calc(12px * var(--font-scale, 1));
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.menu-status {
  font-size: calc(12px * var(--font-scale, 1));
  color: var(--text-muted);
  flex-shrink: 0;
}
.menu-arrow {
  font-size: calc(20px * var(--font-scale, 1));
  color: var(--text-muted);
  line-height: 1;
  flex-shrink: 0;
}
.about-card {
  padding: 4px 14px;
}
.about-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  font-size: calc(14px * var(--font-scale, 1));
  color: var(--text);
}
.about-row + .about-row {
  border-top: 1px solid var(--border);
}
.about-val {
  color: var(--text-muted);
  font-size: calc(13px * var(--font-scale, 1));
}
</style>
