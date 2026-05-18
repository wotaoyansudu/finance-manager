<template>
  <div class="card" @click="$emit('click', account)">
    <div class="card-left">
      <div class="bank-icon" :style="{ background: iconColor }">{{ account.name.charAt(0) }}</div>
    </div>
    <div class="card-body">
      <div class="bank-name">{{ account.name }}</div>
      <div class="bank-info">
        <span>{{ account.type || '银行账户' }}</span>
        <span> · </span>
        <span>{{ productCount }} 个产品</span>
        <span> · </span>
        <span class="amount">{{ totalPrincipal.toLocaleString() }} 元</span>
      </div>
    </div>
    <div class="card-actions">
      <van-icon name="edit" @click.stop="$emit('edit', account)" />
      <van-icon name="delete-o" @click.stop="$emit('delete', account)" />
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  account: Object,
  productCount: Number,
  totalPrincipal: Number,
})

defineEmits(['edit', 'delete', 'click'])

const colors = ['#1989fa', '#07c160', '#ff976a', '#ee0a24', '#9b59b6', '#3498db', '#1abc9c']
const iconColor = computed(() =>
  colors[props.account.id % colors.length]
)
</script>

<style scoped>
.card {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  gap: 12px;
  box-shadow: 0 1px 4px rgba(0,0,0,0.04);
  cursor: pointer;
}
.bank-icon {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  font-weight: bold;
  flex-shrink: 0;
}
.card-body { flex: 1; }
.bank-name { font-size: 16px; font-weight: bold; margin-bottom: 4px; }
.bank-info { font-size: 13px; color: #999; }
.amount { color: #1989fa; font-weight: 500; }
.card-actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
  color: #999;
  font-size: 18px;
}
.card-actions i { cursor: pointer; }
.card-actions i:last-child { color: #ee0a24; }
</style>
