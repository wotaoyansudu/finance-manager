<template>
  <div class="page is-subpage">
    <header class="page-header">
      <div class="sub-head-left">
        <button class="back-btn" type="button" aria-label="返回设置" @click="goBack">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>
        <h1 class="page-title">数据备份与恢复</h1>
      </div>
    </header>

    <div class="content">
      <section class="card summary-card">
        <p class="backup-desc">
          当前共 <b class="num">{{ accountStore.accounts.length }}</b> 个银行账户、<b class="num">{{ productStore.products.length }}</b> 条理财记录。数据纯本地保存，建议换机或重装前定期导出备份。
        </p>
      </section>

      <section class="group">
        <div class="group-title">导出备份</div>
        <div class="card action-card">
          <van-button round block type="primary" @click="handleCopyBackup">复制 JSON 文本</van-button>
          <van-button round block plain type="primary" @click="handleDownloadBackup">下载 .json 文件</van-button>
        </div>
      </section>

      <section class="group">
        <div class="group-title">导入恢复（将覆盖当前数据）</div>
        <div class="card import-card">
          <van-button size="small" plain type="warning" round @click="triggerFilePick">选择 .json 文件</van-button>
          <input
            ref="fileInput"
            type="file"
            accept=".json,application/json"
            class="hidden-file"
            @change="handleFileChange"
          />
          <van-field
            v-model="importText"
            type="textarea"
            rows="5"
            placeholder="或直接粘贴之前复制的备份 JSON 文本"
            class="backup-textarea"
          />
          <van-button
            round
            block
            type="primary"
            :disabled="!importText.trim()"
            @click="handleImportFromText"
          >
            校验并覆盖恢复
          </van-button>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showConfirmDialog, showToast } from 'vant'
import { useAccountStore } from '../../stores/account'
import { useProductStore } from '../../stores/product'
import { getTodayStr } from '../../utils/calculator'
import { exportBackupJson, parseAndValidateBackup, restoreBackupAtomic } from '../../utils/backup'

const router = useRouter()
const accountStore = useAccountStore()
const productStore = useProductStore()

const importText = ref('')
const fileInput = ref(null)

function goBack() {
  if (window.history.length > 1) router.back()
  else router.push('/settings')
}

async function handleCopyBackup() {
  try {
    const json = await exportBackupJson()
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(json)
    } else {
      const ta = document.createElement('textarea')
      ta.value = json
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    showToast('已复制备份 JSON 到剪贴板')
  } catch {
    showToast('复制失败，请重试')
  }
}

async function handleDownloadBackup() {
  try {
    const json = await exportBackupJson()
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `finance-manager-backup-${getTodayStr()}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    showToast('已触发备份文件下载')
  } catch {
    showToast('导出失败，可使用「复制 JSON 文本」')
  }
}

function triggerFilePick() {
  fileInput.value?.click()
}

async function handleFileChange(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  try {
    const text = await file.text()
    await confirmAndRestore(text)
  } catch {
    showToast('读取文件失败')
  }
}

async function handleImportFromText() {
  await confirmAndRestore(importText.value)
}

async function confirmAndRestore(rawText) {
  let parsed
  try {
    parsed = parseAndValidateBackup(rawText)
  } catch (err) {
    showToast(err.message || '备份校验失败')
    return
  }

  try {
    await showConfirmDialog({
      title: '确认覆盖恢复',
      message: `将清空当前全部数据，并恢复备份中的 ${parsed.summary.accountCount} 个账户、${parsed.summary.productCount} 条理财产品，是否继续？`,
    })
  } catch {
    return
  }

  try {
    await restoreBackupAtomic(parsed.accounts, parsed.products)
    await accountStore.loadAccounts()
    await productStore.reloadAndReschedule()
    importText.value = ''
    showToast('数据恢复成功')
  } catch {
    showToast('恢复失败，请重试')
  }
}

onMounted(async () => {
  await accountStore.ensureLoaded()
  await productStore.ensureInitialized()
})
</script>

<style scoped>
.content { padding: 4px 16px 28px; }
.group { margin-top: 18px; }
.group-title {
  font-size: calc(12px * var(--font-scale, 1));
  font-weight: 600;
  color: var(--text-muted);
  margin-bottom: 8px;
  padding-left: 4px;
}
.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  box-shadow: var(--card-shadow);
  padding: 15px 14px;
}
.backup-desc {
  font-size: calc(13px * var(--font-scale, 1));
  color: var(--text-muted);
  line-height: 1.6;
}
.backup-desc b { color: var(--accent); }
.action-card { display: flex; flex-direction: column; gap: 10px; }
.import-card { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; }
.backup-textarea {
  width: 100%;
  background: var(--surface-alt);
  border: 1px solid var(--border);
  border-radius: 10px;
}
.hidden-file { display: none; }
</style>
