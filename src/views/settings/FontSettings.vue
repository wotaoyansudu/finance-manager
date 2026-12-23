<template>
  <div class="page is-subpage">
    <header class="page-header">
      <div class="sub-head-left">
        <button class="back-btn" type="button" aria-label="返回设置" @click="goBack">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>
        <h1 class="page-title">字体大小</h1>
      </div>
    </header>

    <div class="content">
      <section class="card">
        <div class="font-head">
          <div>
            <div class="font-label">整体字体大小</div>
            <div class="font-hint">{{ currentOption.desc }}</div>
          </div>
          <span class="font-badge num">{{ Math.round(currentOption.scale * 100) }}%</span>
        </div>

        <div class="font-seg">
          <button
            v-for="opt in FONT_SIZE_OPTIONS"
            :key="opt.key"
            type="button"
            class="font-seg-btn"
            :class="{ active: currentKey === opt.key }"
            @click="selectFontSize(opt.key)"
          >
            {{ opt.label }}
          </button>
        </div>

        <div class="font-preview">
          <div class="preview-title">字号实时预览 · 理财管家</div>
          <div class="preview-row">
            <span>持有本金</span>
            <strong class="num">100,000.00 元</strong>
          </div>
          <div class="preview-row">
            <span>预期收益</span>
            <strong class="is-positive num">+2,850.00 元</strong>
          </div>
          <div class="preview-row">
            <span>到期提醒</span>
            <strong class="num">剩余 15 天</strong>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import {
  FONT_SIZE_OPTIONS,
  getFontOption,
  loadFontSizeKey,
  saveAndApplyFontSize,
} from '../../utils/settings'

const router = useRouter()
const currentKey = ref(loadFontSizeKey())
const currentOption = computed(() => getFontOption(currentKey.value))

function goBack() {
  if (window.history.length > 1) router.back()
  else router.push('/settings')
}

function selectFontSize(key) {
  if (currentKey.value === key) return
  currentKey.value = key
  const opt = saveAndApplyFontSize(key)
  showToast(`已切换为「${opt.label}」字号`)
}
</script>

<style scoped>
.content { padding: 4px 16px 28px; }
.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  box-shadow: var(--card-shadow);
  padding: 16px 14px;
}
.font-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 14px;
}
.font-label { font-size: calc(15px * var(--font-scale, 1)); font-weight: 700; color: var(--text); }
.font-hint { font-size: calc(12px * var(--font-scale, 1)); color: var(--text-muted); margin-top: 2px; }
.font-badge {
  font-size: calc(12px * var(--font-scale, 1));
  font-weight: 700;
  color: var(--accent);
  background: var(--accent-soft);
  padding: 3px 9px;
  border-radius: 999px;
  flex-shrink: 0;
}
.font-seg {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
  background: var(--seg-bg);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 3px;
  margin-bottom: 14px;
}
.font-seg-btn {
  border: none;
  background: transparent;
  padding: 9px 4px;
  border-radius: 8px;
  font-size: calc(13px * var(--font-scale, 1));
  font-weight: 600;
  color: var(--text-muted);
  cursor: pointer;
}
.font-seg-btn.active {
  background: var(--surface);
  color: var(--accent);
  box-shadow: 0 1px 4px rgba(68, 56, 36, 0.08);
}
.font-preview {
  background: var(--surface-alt);
  border: 1px dashed var(--border);
  border-radius: var(--radius-sm);
  padding: 13px 14px;
}
.preview-title {
  font-family: var(--font-display);
  font-size: calc(14px * var(--font-scale, 1));
  font-weight: 700;
  color: var(--text);
  margin-bottom: 10px;
}
.preview-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: calc(13px * var(--font-scale, 1));
  color: var(--text-muted);
  padding: 4px 0;
}
.preview-row strong { color: var(--text); font-size: calc(14px * var(--font-scale, 1)); }
.preview-row strong.is-positive { color: var(--positive); }
</style>
