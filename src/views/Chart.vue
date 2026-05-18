<template>
  <div class="page">
    <van-nav-bar title="图表统计" fixed placeholder />
    <div class="content" v-if="hasData">
      <div class="chart-box">
        <div class="chart-title">银行资产分布</div>
        <div ref="assetChart" class="chart"></div>
      </div>
      <div class="chart-box">
        <div class="chart-title">到期时间分布</div>
        <div ref="maturityChart" class="chart"></div>
      </div>
    </div>
    <van-empty v-else description="暂无数据" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import { useProductStore } from '../stores/product'
import { useAccountStore } from '../stores/account'
import { calcRemainingDays } from '../utils/calculator'

const store = useProductStore()
const accountStore = useAccountStore()
const assetChart = ref(null)
const maturityChart = ref(null)

const hasData = computed(() => store.products.length > 0)

function buildAssetData() {
  const groups = {}
  store.holdingProducts.forEach(p => {
    const name = accountStore.accounts.find(a => a.id === p.accountId)?.name || '未知'
    groups[name] = (groups[name] || 0) + p.principal
  })
  return Object.entries(groups).map(([name, value]) => ({ name, value }))
}

function buildMaturityData() {
  const categories = ['1个月内', '1-3个月', '4-6个月', '7-12个月', '1年以上']
  const counts = [0, 0, 0, 0, 0]
  store.holdingProducts.forEach(p => {
    const d = calcRemainingDays(p.endDate)
    if (d <= 30) counts[0]++
    else if (d <= 90) counts[1]++
    else if (d <= 180) counts[2]++
    else if (d <= 365) counts[3]++
    else counts[4]++
  })
  return categories.map((name, i) => ({ name, value: counts[i] })).filter(d => d.value > 0)
}

function initCharts() {
  const assetInstance = echarts.init(assetChart.value)
  assetInstance.setOption({
    tooltip: { trigger: 'item', formatter: '{b}: {c} 元' },
    series: [{
      type: 'pie', radius: ['45%', '70%'], center: ['50%', '55%'],
      data: buildAssetData(),
      label: { formatter: '{b}\n{c} 元' },
    }],
  })

  const maturityInstance = echarts.init(maturityChart.value)
  maturityInstance.setOption({
    tooltip: { trigger: 'item', formatter: '{b}: {c} 个' },
    series: [{
      type: 'pie', radius: ['45%', '70%'], center: ['50%', '55%'],
      data: buildMaturityData(),
      label: { formatter: '{b}\n{c} 个' },
    }],
  })
}

onMounted(async () => {
  await accountStore.loadAccounts()
  await store.checkMatured()
  await store.loadProducts()
  await nextTick()
  if (hasData.value) initCharts()
})
</script>

<style scoped>
.content { padding: 16px; }
.chart-box {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 16px;
}
.chart-title { font-size: 15px; font-weight: bold; margin-bottom: 8px; }
.chart { width: 100%; height: 260px; }
</style>
