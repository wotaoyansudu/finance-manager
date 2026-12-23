<template>
  <article
    class="p-card"
    :class="{ 'is-matured': product.status === 'matured', 'is-urgent': isUrgent }"
    @click="$emit('click')"
  >
    <div class="p-head">
      <div class="p-title-group">
        <span class="p-bank-pill">{{ account || '未知银行' }}</span>
        <h4 class="p-name">{{ product.name }}</h4>
      </div>
      <div class="p-head-right">
        <span class="p-rate num">{{ Number(product.annualRate).toFixed(2) }}%</span>
        <button class="btn-delete" type="button" aria-label="删除" @click.stop="$emit('delete')">
          <van-icon name="delete-o" size="16" />
        </button>
      </div>
    </div>

    <div class="p-metrics">
      <div class="p-metric">
        <span class="p-metric-label">本金 (元)</span>
        <span class="p-metric-val num">{{ formatMoney(product.principal) }}</span>
      </div>
      <div class="p-metric">
        <span class="p-metric-label">预期收益 (元)</span>
        <span class="p-metric-val is-positive num">+{{ formatMoney(expectedEarning) }}</span>
      </div>
      <div class="p-metric is-right">
        <span class="p-metric-label">{{ product.status === 'matured' ? '状态' : '剩余天数' }}</span>
        <span class="p-metric-val num" :class="{ 'is-danger': isUrgent }">
          {{ countdownText }}
        </span>
      </div>
    </div>

    <div class="p-progress-wrap" v-if="product.status === 'holding'">
      <div class="p-progress-track">
        <div
          class="p-progress-fill"
          :class="{ 'is-danger': isUrgent }"
          :style="{ width: progress + '%' }"
        ></div>
      </div>
      <div class="p-meta">
        <span>{{ product.periodValue }} {{ product.periodUnit }} · 到期 {{ product.endDate }}</span>
        <span class="num">本息 {{ formatMoney(product.maturityAmount) }}</span>
      </div>
    </div>
    <div class="p-meta is-matured-meta" v-else>
      <span>{{ product.periodValue }} {{ product.periodUnit }} · 已于 {{ product.endDate }} 到期</span>
      <span class="num">实收 {{ formatMoney(product.maturityAmount) }}</span>
    </div>

    <div class="p-note" v-if="product.note">{{ product.note }}</div>
  </article>
</template>

<script setup>
import { computed } from 'vue'
import { calcRemainingDays, calcProgress, calcExpectedEarning, formatMoney } from '../utils/calculator'

const props = defineProps({
  product: Object,
  account: String,
})

defineEmits(['click', 'delete'])

const remainingDays = computed(() => calcRemainingDays(props.product.endDate))

const isUrgent = computed(() =>
  props.product.status === 'holding' && remainingDays.value >= 0 && remainingDays.value <= 30
)

const expectedEarning = computed(() =>
  calcExpectedEarning(
    props.product.principal,
    props.product.annualRate,
    props.product.periodValue,
    props.product.periodUnit
  )
)

const countdownText = computed(() => {
  if (props.product.status === 'matured') return '已到期'
  if (remainingDays.value <= 0) return '今日到期'
  return `${remainingDays.value} 天`
})

const progress = computed(() => {
  if (props.product.status === 'matured') return 100
  return calcProgress(props.product.startDate, props.product.endDate)
})
</script>

<style scoped>
.p-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 14px 15px;
  margin-bottom: 12px;
  box-shadow: var(--card-shadow);
}
.p-card.is-matured {
  opacity: 0.74;
}
.p-card.is-urgent {
  border-color: var(--danger-border);
}
.p-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 12px;
}
.p-title-group {
  min-width: 0;
  flex: 1;
}
.p-bank-pill {
  display: inline-block;
  font-size: calc(11px * var(--font-scale, 1));
  font-weight: 600;
  color: var(--gold-text);
  background: var(--gold-soft);
  padding: 2px 8px;
  border-radius: 6px;
  margin-bottom: 5px;
}
.p-name {
  font-size: calc(15px * var(--font-scale, 1));
  font-weight: 700;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.p-head-right {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}
.p-rate {
  font-size: calc(13px * var(--font-scale, 1));
  font-weight: 700;
  color: var(--accent);
  background: var(--accent-soft);
  padding: 4px 8px;
  border-radius: 8px;
}
.btn-delete {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: var(--text-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.btn-delete:active {
  color: var(--danger);
  background: rgba(184, 66, 51, 0.08);
}
.p-metrics {
  display: grid;
  grid-template-columns: 1.15fr 1.1fr 0.85fr;
  gap: 8px;
  padding: 10px 0;
  border-top: 1px dashed var(--border);
  border-bottom: 1px dashed var(--border);
}
.p-metric.is-right {
  text-align: right;
}
.p-metric-label {
  display: block;
  font-size: calc(11px * var(--font-scale, 1));
  color: var(--text-muted);
  margin-bottom: 3px;
}
.p-metric-val {
  display: block;
  font-size: calc(15px * var(--font-scale, 1));
  font-weight: 700;
  color: var(--text);
}
.p-metric-val.is-positive {
  color: var(--positive);
}
.p-metric-val.is-danger {
  color: var(--danger);
}
.p-progress-wrap {
  margin-top: 10px;
}
.p-progress-track {
  height: 5px;
  border-radius: 999px;
  background: var(--progress-track);
  overflow: hidden;
  margin-bottom: 7px;
}
.p-progress-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #2D6A4F, #C9A45C);
}
.p-progress-fill.is-danger {
  background: var(--danger);
}
.p-meta {
  display: flex;
  justify-content: space-between;
  font-size: calc(11px * var(--font-scale, 1));
  color: var(--text-muted);
}
.p-meta.is-matured-meta {
  margin-top: 10px;
}
.p-note {
  margin-top: 8px;
  font-size: calc(12px * var(--font-scale, 1));
  color: var(--text-muted);
  background: var(--surface-alt);
  padding: 5px 9px;
  border-radius: 7px;
}
</style>
