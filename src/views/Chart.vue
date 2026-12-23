<template>
  <div class="page">
    <header class="page-header">
      <h1 class="page-title">图表统计</h1>
      <span class="header-pill">仅统计持有中</span>
    </header>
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
    <van-empty v-else description="暂无持有中的产品数据" />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts/core'
import { PieChart } from 'echarts/charts'
import { TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { useProductStore } from '../stores/product'
import { useAccountStore } from '../stores/account'
import { calcRemainingDays } from '../utils/calculator'
import { isDarkMode, onThemeChange } from '../utils/theme'

echarts.use([PieChart, TooltipComponent, CanvasRenderer])

const store = useProductStore()
const accountStore = useAccountStore()
const assetChart = ref(null)
const maturityChart = ref(null)

let assetInstance = null
let maturityInstance = null
let unsubscribeTheme = null

const hasData = computed(() => store.holdingProducts.length > 0)

function buildAssetData() {
  const groups = {}
  store.holdingProducts.forEach(p => {
    const name = accountStore.getAccountName(p.accountId, '未知')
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

/* 东方暖玉杂志风专属配色板 */
const jadeColors = [
  '#1B4332', '#C9A45C', '#52796F', '#B84233',
  '#8C7A5B', '#3D6B59', '#D4B475', '#6B8E78',
]

function disposeCharts() {
  if (assetInstance) {
    assetInstance.dispose()
    assetInstance = null
  }
  if (maturityInstance) {
    maturityInstance.dispose()
    maturityInstance = null
  }
}

function renderCharts() {
  if (!hasData.value || !assetChart.value || !maturityChart.value) {
    disposeCharts()
    return
  }

  const dark = isDarkMode()
  const palette = dark
    ? ['#4E9F77', '#D6B46C', '#69B39A', '#E06C60', '#B39C72', '#3F8466', '#E5C687', '#7EA88E']
    : jadeColors
  const surfaceBg = dark ? '#1A231E' : '#FFFDF8'
  const labelColor = dark ? '#ECE7DC' : '#1F2A24'
  const lineColor = dark ? '#4E5E55' : '#C8BFA9'
  const tooltipOpt = dark
    ? { backgroundColor: '#222E28', borderColor: '#2C3A32', textStyle: { color: '#ECE7DC' } }
    : { backgroundColor: '#FFFDF8', borderColor: '#E5DEC9', textStyle: { color: '#1F2A24' } }

  const outerLabel = {
    show: true,
    position: 'outside',
    fontSize: 12,
    color: labelColor,
    overflow: 'break',
    width: 82,
    lineHeight: 17,
  }
  const innerLabel = {
    show: true,
    position: 'inside',
    formatter: '{d}%',
    fontSize: 12,
    fontWeight: 'bold',
    color: dark ? '#0D1611' : '#FFFDF8',
  }

  if (!assetInstance) {
    assetInstance = echarts.init(assetChart.value)
  }
  const assetData = buildAssetData()
  assetInstance.setOption({
    color: palette,
    tooltip: { trigger: 'item', formatter: '{b}: {c} 元 ({d}%)', confine: true, ...tooltipOpt },
    series: [
      {
        type: 'pie', radius: ['38%', '68%'], center: ['50%', '50%'],
        avoidLabelOverlap: true,
        itemStyle: { borderColor: surfaceBg, borderWidth: 2, borderRadius: 4 },
        data: assetData,
        label: { ...outerLabel, formatter: '{b}\n{c} 元' },
        labelLine: { lineStyle: { color: lineColor } },
      },
      {
        type: 'pie', radius: ['38%', '68%'], center: ['50%', '50%'],
        data: assetData,
        itemStyle: { color: 'transparent', borderWidth: 0 },
        label: innerLabel,
        labelLine: { show: false },
        tooltip: { show: false },
        silent: true,
      },
    ],
  }, true)

  if (!maturityInstance) {
    maturityInstance = echarts.init(maturityChart.value)
  }
  const maturityData = buildMaturityData()
  maturityInstance.setOption({
    color: palette.slice(1).concat(palette[0]),
    tooltip: { trigger: 'item', formatter: '{b}: {c} 个 ({d}%)', confine: true, ...tooltipOpt },
    series: [
      {
        type: 'pie', radius: ['38%', '68%'], center: ['50%', '50%'],
        avoidLabelOverlap: true,
        itemStyle: { borderColor: surfaceBg, borderWidth: 2, borderRadius: 4 },
        data: maturityData,
        label: { ...outerLabel, formatter: '{b}\n{c} 笔' },
        labelLine: { lineStyle: { color: lineColor } },
      },
      {
        type: 'pie', radius: ['38%', '68%'], center: ['50%', '50%'],
        data: maturityData,
        itemStyle: { color: 'transparent', borderWidth: 0 },
        label: innerLabel,
        labelLine: { show: false },
        tooltip: { show: false },
        silent: true,
      },
    ],
  }, true)
}

function handleResize() {
  assetInstance?.resize()
  maturityInstance?.resize()
}

watch(
  [() => store.holdingProducts, () => accountStore.accounts],
  async () => {
    await nextTick()
    renderCharts()
  }
)

onMounted(async () => {
  await accountStore.ensureLoaded()
  await store.ensureInitialized()
  await nextTick()
  renderCharts()
  window.addEventListener('resize', handleResize)
  unsubscribeTheme = onThemeChange(() => renderCharts())
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  if (unsubscribeTheme) {
    unsubscribeTheme()
    unsubscribeTheme = null
  }
  disposeCharts()
})
</script>

<style scoped>
.content {
  padding: 4px 16px 28px;
}
.chart-box {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 16px;
  margin-bottom: 14px;
  box-shadow: var(--card-shadow);
}
.chart-title {
  font-size: calc(15px * var(--font-scale, 1));
  font-weight: 700;
  color: var(--text);
  margin-bottom: 8px;
}
.chart {
  width: 100%;
  height: 248px;
}
</style>
