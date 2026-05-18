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

const softColors = [
  '#7EC8E3', '#A0D9C0', '#F7C59F', '#C5A3D4',
  '#8FC9D0', '#F5B7B1', '#E8D5B7', '#B5C9E2',
  '#9ED5C5', '#FAD4C0', '#B8C9E8', '#D4E4C5',
]

function initCharts() {
  const outerLabel = {
    show: true,
    position: 'outside',
    fontSize: 13,
    overflow: 'break',
    width: 80,
    lineHeight: 18,
  }
  const innerLabel = {
    show: true,
    position: 'inside',
    formatter: '{d}%',
    fontSize: 15,
    fontWeight: 'bold',
    color: '#5a5a5a',
  }

  const assetInstance = echarts.init(assetChart.value)
  const assetData = buildAssetData()
  assetInstance.setOption({
    color: softColors,
    tooltip: { trigger: 'item', formatter: '{b}: {c} 元 ({d}%)' },
    series: [
      {
        type: 'pie', radius: ['0%', '65%'], center: ['50%', '50%'],
        avoidLabelOverlap: false,
        itemStyle: { borderColor: '#fff', borderWidth: 2 },
        data: assetData,
        label: { ...outerLabel, formatter: '{b}\n{c} 元' },
        labelLayout: { hideOverlap: false },
      },
      {
        type: 'pie', radius: ['0%', '65%'], center: ['50%', '50%'],
        data: assetData,
        itemStyle: { color: 'transparent', borderWidth: 0 },
        label: innerLabel,
        labelLine: { show: false },
        tooltip: { show: false },
        silent: true,
      },
    ],
  })

  const maturityInstance = echarts.init(maturityChart.value)
  const maturityData = buildMaturityData()
  maturityInstance.setOption({
    color: softColors,
    tooltip: { trigger: 'item', formatter: '{b}: {c} 个 ({d}%)' },
    series: [
      {
        type: 'pie', radius: ['0%', '65%'], center: ['50%', '50%'],
        avoidLabelOverlap: false,
        itemStyle: { borderColor: '#fff', borderWidth: 2 },
        data: maturityData,
        label: { ...outerLabel, formatter: '{b}\n{c} 个' },
        labelLayout: { hideOverlap: false },
      },
      {
        type: 'pie', radius: ['0%', '65%'], center: ['50%', '50%'],
        data: maturityData,
        itemStyle: { color: 'transparent', borderWidth: 0 },
        label: innerLabel,
        labelLine: { show: false },
        tooltip: { show: false },
        silent: true,
      },
    ],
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
.chart { width: 100%; height: 240px; }
</style>
