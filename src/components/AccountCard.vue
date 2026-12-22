<template>
  <article class="acc-card" @click="$emit('click', account)">
    <div class="bank-icon" :style="{ background: iconColor }">{{ account.name.charAt(0) }}</div>
    <div class="card-body">
      <div class="bank-name">{{ account.name }}</div>
      <div class="bank-info">
        <span>{{ account.type || '银行账户' }}</span>
        <span> · </span>
        <span>{{ productCount }} 个在途</span>
      </div>
    </div>
    <div class="card-right">
      <div class="amount num">{{ formatMoney(totalPrincipal) }}</div>
      <div class="amount-unit">本金 (元)</div>
    </div>
    <div class="card-actions">
      <button class="act-btn" type="button" aria-label="编辑" @click.stop="$emit('edit', account)">
        <van-icon name="edit" size="16" />
      </button>
      <button class="act-btn is-del" type="button" aria-label="删除" @click.stop="$emit('delete', account)">
        <van-icon name="delete-o" size="16" />
      </button>
    </div>
  </article>
</template>

<script setup>
import { computed } from 'vue'
import { formatMoney } from '../utils/calculator'

const props = defineProps({
  account: Object,
  productCount: Number,
  totalPrincipal: Number,
})

defineEmits(['edit', 'delete', 'click'])

const colors = ['#1B4332', '#9B4D3E', '#2C5E7A', '#8C6D3F', '#4A6B5D', '#7A4E68', '#3B6E5C']
const iconColor = computed(() =>
  colors[props.account.id % colors.length]
)
</script>

<style scoped>
.acc-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 15px 14px;
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  gap: 12px;
  box-shadow: var(--card-shadow);
  cursor: pointer;
}
.bank-icon {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  color: #FAF6EE;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-display);
  font-size: calc(19px * var(--font-scale, 1));
  font-weight: 700;
  flex-shrink: 0;
}
.card-body {
  flex: 1;
  min-width: 0;
}
.bank-name {
  font-size: calc(15px * var(--font-scale, 1));
  font-weight: 700;
  color: var(--text);
  margin-bottom: 3px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bank-info {
  font-size: calc(12px * var(--font-scale, 1));
  color: var(--text-muted);
}
.card-right {
  text-align: right;
  flex-shrink: 0;
}
.amount {
  font-size: calc(15px * var(--font-scale, 1));
  font-weight: 700;
  color: var(--accent);
}
.amount-unit {
  font-size: calc(10px * var(--font-scale, 1));
  color: var(--text-muted);
  margin-top: 2px;
}
.card-actions {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-left: 6px;
  border-left: 1px solid var(--border);
}
.act-btn {
  width: 26px;
  height: 26px;
  border-radius: 7px;
  border: none;
  background: transparent;
  color: var(--text-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.act-btn.is-del {
  color: var(--danger);
}
</style>
