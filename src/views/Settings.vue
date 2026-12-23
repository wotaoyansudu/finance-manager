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
        <div class="menu-card">
          <button class="menu-row" type="button" :disabled="checkingUpdate" @click="handleCheckUpdate">
            <span class="menu-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                <path d="M3 3v5h5" />
                <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
                <path d="M16 16h5v5" />
              </svg>
            </span>
            <span class="menu-body">
              <span class="menu-name">检查更新</span>
              <span class="menu-desc">从 GitHub 获取最新正式版本</span>
            </span>
            <span class="menu-status num" :class="{ 'is-new': updateInfo?.hasUpdate }">
              {{ checkingUpdate ? '检查中...' : updateInfo?.hasUpdate ? `发现 v${updateInfo.latest.version}` : `v${currentVersion}` }}
            </span>
            <span class="menu-arrow">›</span>
          </button>

          <div class="about-row-pad">
            <span>数据存储</span>
            <span class="about-val">纯本地离线存储（仅检查更新时联网）</span>
          </div>
        </div>
      </section>
    </div>

    <van-popup v-model:show="showUpdateModal" teleport="body" position="bottom" round safe-area-inset-bottom :style="{ maxHeight: '82%' }">
      <div class="update-popup" v-if="updateInfo?.latest">
        <div class="update-head">
          <div>
            <h3>发现新版本 v{{ updateInfo.latest.version }}</h3>
            <p class="update-meta num">
              当前 v{{ updateInfo.currentVersion }}
              <span v-if="updateInfo.latest.apkSize"> · 安装包 {{ formatFileSize(updateInfo.latest.apkSize) }}</span>
            </p>
          </div>
        </div>

        <div class="update-notes" v-if="updateInfo.latest.notes">
          {{ updateInfo.latest.notes }}
        </div>

        <div class="download-progress" v-if="downloading">
          <div class="progress-bar-bg">
            <div class="progress-bar-fill" :style="{ width: `${downloadPercent}%` }"></div>
          </div>
          <span class="progress-text num">正在下载安装包 {{ downloadPercent }}%</span>
        </div>

        <div class="update-actions">
          <van-button
            v-if="updateInfo.latest.apkUrl"
            round
            block
            type="primary"
            :loading="downloading"
            loading-text="正在下载..."
            @click="handleDownloadUpdate"
          >
            立即下载并安装
          </van-button>
          <van-button round block plain type="primary" :disabled="downloading" @click="handleOpenReleasePage">
            在浏览器中打开下载页
          </van-button>
        </div>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import { useAccountStore } from '../stores/account'
import { useProductStore } from '../stores/product'
import { getFontOption, loadFontSizeKey } from '../utils/settings'
import { isNotificationEnabled, getReminderRules } from '../utils/notifications'
import {
  FALLBACK_APP_VERSION,
  getCurrentAppVersion,
  checkLatestRelease,
  downloadAndInstallUpdate,
  openReleasePage,
  formatFileSize,
} from '../utils/updater'

const router = useRouter()
const accountStore = useAccountStore()
const productStore = useProductStore()

const fontOption = ref(getFontOption(loadFontSizeKey()))
const notifEnabled = ref(isNotificationEnabled())
const ruleCount = ref(getReminderRules().length)
const currentVersion = ref(FALLBACK_APP_VERSION)
const checkingUpdate = ref(false)
const updateInfo = ref(null)
const showUpdateModal = ref(false)
const downloading = ref(false)
const downloadPercent = ref(0)

const notifSummary = computed(() => {
  if (!notifEnabled.value) return '已关闭'
  return `${ruleCount.value} 个时间`
})

async function handleCheckUpdate() {
  if (checkingUpdate.value) return
  checkingUpdate.value = true
  try {
    const res = await checkLatestRelease()
    currentVersion.value = res.currentVersion
    updateInfo.value = res
    if (res.hasUpdate) {
      showUpdateModal.value = true
    } else {
      showToast(`当前已是最新版本 (v${res.currentVersion})`)
    }
  } catch (err) {
    showToast(err?.message || '检查更新失败，请稍后重试')
  } finally {
    checkingUpdate.value = false
  }
}

async function handleDownloadUpdate() {
  const latest = updateInfo.value?.latest
  if (!latest?.apkUrl || downloading.value) return
  downloading.value = true
  downloadPercent.value = 0
  try {
    const res = await downloadAndInstallUpdate(latest.apkUrl, latest.apkName, (ev) => {
      if (typeof ev?.progress === 'number') {
        downloadPercent.value = ev.progress
      }
    })
    if (res?.status === 'need_install_permission') {
      showToast('请先允许「安装未知应用」权限，返回后再点下载')
    } else if (res?.status === 'installing') {
      showToast('下载完成，正在调起系统安装')
      showUpdateModal.value = false
    }
  } catch (err) {
    showToast(err?.message || '下载失败，可尝试使用浏览器下载')
  } finally {
    downloading.value = false
  }
}

async function handleOpenReleasePage() {
  try {
    await openReleasePage(updateInfo.value?.latest?.releaseUrl)
  } catch {
    showToast('无法打开浏览器')
  }
}

onMounted(async () => {
  fontOption.value = getFontOption(loadFontSizeKey())
  notifEnabled.value = isNotificationEnabled()
  ruleCount.value = getReminderRules().length
  currentVersion.value = await getCurrentAppVersion()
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
.menu-status.is-new {
  color: var(--danger);
  font-weight: 700;
}
.menu-arrow {
  font-size: calc(20px * var(--font-scale, 1));
  color: var(--text-muted);
  line-height: 1;
  flex-shrink: 0;
}
.about-row-pad {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 13px 14px;
  border-top: 1px solid var(--border);
  font-size: calc(14px * var(--font-scale, 1));
  color: var(--text);
}
.about-val {
  color: var(--text-muted);
  font-size: calc(12px * var(--font-scale, 1));
  text-align: right;
}
.update-popup {
  padding: 20px 18px 28px;
}
.update-head h3 {
  font-family: var(--font-display);
  font-size: calc(18px * var(--font-scale, 1));
  color: var(--text);
  margin-bottom: 4px;
}
.update-meta {
  font-size: calc(12px * var(--font-scale, 1));
  color: var(--text-muted);
  margin-bottom: 14px;
}
.update-notes {
  background: var(--surface-alt);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 12px;
  font-size: calc(13px * var(--font-scale, 1));
  color: var(--text);
  line-height: 1.6;
  white-space: pre-wrap;
  max-height: 220px;
  overflow-y: auto;
  margin-bottom: 16px;
}
.download-progress {
  margin-bottom: 14px;
}
.progress-bar-bg {
  height: 8px;
  border-radius: 999px;
  background: var(--surface-alt);
  overflow: hidden;
  margin-bottom: 6px;
}
.progress-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--accent), var(--gold));
  border-radius: 999px;
  transition: width 0.15s ease;
}
.progress-text {
  font-size: calc(12px * var(--font-scale, 1));
  color: var(--accent);
  font-weight: 600;
}
.update-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
</style>
