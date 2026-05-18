<template>
  <div class="card" :class="{ expired: product.status === 'matured' }" @click="$emit('click')">
    <div class="card-top">
      <div class="card-name">
        <span class="status-dot" :class="product.status"></span>
        {{ product.name }}
      </div>
      <div class="card-top-right">
        <span class="btn-delete" @click.stop="$emit('delete')">
          <van-icon name="delete-o" size="18" />
          删除
        </span>
        <van-tag :type="product.status === 'holding' ? 'primary' : 'default'" size="medium">
          {{ product.status === 'holding' ? '持有中' : '已到期' }}
        </van-tag>
      </div>
    </div>
    <div class="card-body">
      <div class="card-row">
        <span class="label">银行</span>
        <span>{{ account || '未知' }}</span>
      </div>
      <div class="card-row">
        <span class="label">本金</span>
        <span class="money">{{ product.principal.toLocaleString() }} 元</span>
      </div>
      <div class="card-row">
        <span class="label">年化利率</span>
        <span>{{ product.annualRate }}%</span>
      </div>
      <div class="card-row">
        <span class="label">期限</span>
        <span>{{ product.periodValue }} {{ product.periodUnit }}</span>
      </div>
      <div class="card-row">
        <span class="label">到期日</span>
        <span :class="{ 'text-danger': remainingDays <= 30 && remainingDays >= 0 }">
          {{ product.endDate }}
          <template v-if="product.status === 'holding'">
            <span v-if="remainingDays > 0 && remainingDays <= 30" class="expire-warn">({{ remainingDays }}天后到期)</span>
            <span v-else-if="remainingDays === 0" class="expire-warn">(今天到期)</span>
          </template>
        </span>
      </div>
      <div class="card-row">
        <span class="label">到期本息</span>
        <span class="money highlight">{{ product.maturityAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 }) }} 元</span>
      </div>
      <div class="card-row progress-row" v-if="product.status === 'holding'">
        <span class="label">持有进度</span>
        <div class="progress-wrap">
          <van-progress :percentage="progress" :color="progressColor" />
        </div>
      </div>
    </div>
    <div class="card-footer" v-if="product.note">
      <span class="note">{{ product.note }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { calcRemainingDays, calcProgress } from '../utils/calculator'

const props = defineProps({
  product: Object,
  account: String,
})

defineEmits(['click', 'delete'])

const remainingDays = computed(() => calcRemainingDays(props.product.endDate))

const progress = computed(() => {
  if (props.product.status === 'matured') return 100
  return calcProgress(props.product.startDate, props.product.endDate)
})

const progressColor = computed(() => {
  if (remainingDays.value <= 30) return '#ee0a24'
  if (remainingDays.value <= 60) return '#ff976a'
  return '#1989fa'
})
</script>

<style scoped>
.card {
  background: #fff;
  border-radius: 12px;
  padding: 14px 16px;
  margin-bottom: 12px;
  position: relative;
  box-shadow: 0 1px 4px rgba(0,0,0,0.04);
}
.card.expired { opacity: 0.75; }
.card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}
.card-top-right {
  display: flex;
  align-items: center;
  gap: 8px;
}
.card-name {
  font-size: 16px;
  font-weight: bold;
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 1;
  min-width: 0;
}
.status-dot {
  width: 8px; height: 8px; border-radius: 50%;
  flex-shrink: 0;
}
.status-dot.holding { background: #1989fa; }
.status-dot.matured { background: #999; }
.btn-delete {
  display: flex;
  align-items: center;
  gap: 2px;
  font-size: 12px;
  color: #ee0a24;
  cursor: pointer;
  white-space: nowrap;
}
.card-body { display: flex; flex-direction: column; gap: 8px; }
.card-row { display: flex; justify-content: space-between; align-items: center; font-size: 14px; }
.card-row .label { color: #999; flex-shrink: 0; }
.progress-row { gap: 8px; }
.progress-wrap { flex: 1; padding-right: 4px; }
.money { font-weight: 500; }
.money.highlight { color: #1989fa; font-weight: bold; font-size: 15px; }
.text-danger { color: #ee0a24; }
.expire-warn {
  color: #ee0a24;
  font-size: 12px;
  margin-left: 4px;
}
.card-footer { margin-top: 10px; }
.note { font-size: 12px; color: #999; background: #f7f8fa; padding: 4px 8px; border-radius: 4px; }
</style>
