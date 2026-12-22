<template>
  <div class="page is-subpage">
    <header class="page-header">
      <div class="calc-head-left">
        <button class="back-btn" type="button" aria-label="返回设置" @click="goBack">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>
        <h1 class="page-title">收益计算器</h1>
      </div>
    </header>

    <div class="seg-wrap">
      <div class="seg-control">
        <button class="seg-btn" :class="{ active: mode === 0 }" type="button" @click="mode = 0">计算收益</button>
        <button class="seg-btn" :class="{ active: mode === 1 }" type="button" @click="mode = 1">反算年化</button>
      </div>
    </div>

    <div class="content">
      <div class="calc-card" v-if="mode === 0">
        <van-field v-model="f1.principal" label="本金" type="number" placeholder="请输入本金">
          <template #extra>元</template>
        </van-field>
        <van-field v-model="f1.annualRate" label="年化利率" type="number" placeholder="请输入年化利率">
          <template #extra>%</template>
        </van-field>
        <div class="period-row">
          <span class="period-label">期限单位</span>
          <van-radio-group v-model="f1.periodUnit" direction="horizontal">
            <van-radio name="天">天</van-radio>
            <van-radio name="月">月</van-radio>
            <van-radio name="年">年</van-radio>
          </van-radio-group>
        </div>
        <van-field v-model="f1.periodValue" label="期限" type="number" placeholder="请输入期限">
          <template #extra>{{ f1.periodUnit }}</template>
        </van-field>
        <div class="calc-btn">
          <van-button round block type="primary" @click="calcEarning">计算预期收益</van-button>
        </div>
        <div class="result" v-if="r1">
          <div class="result-item">
            <span class="result-label">到期本息</span>
            <span class="result-value num">{{ r1.maturityAmount }}</span>
          </div>
          <div class="result-item">
            <span class="result-label">预期收益</span>
            <span class="result-value is-positive num">+{{ r1.earning }}</span>
          </div>
          <div class="result-item">
            <span class="result-label">预计到期日</span>
            <span class="result-value num">{{ r1.endDate }}</span>
          </div>
        </div>
      </div>

      <div class="calc-card" v-else>
        <van-field v-model="f2.principal" label="本金" type="number" placeholder="请输入本金">
          <template #extra>元</template>
        </van-field>
        <van-field v-model="f2.earning" label="实际收益" type="number" placeholder="请输入收益金额">
          <template #extra>元</template>
        </van-field>
        <div class="period-row">
          <span class="period-label">期限单位</span>
          <van-radio-group v-model="f2.periodUnit" direction="horizontal">
            <van-radio name="天">天</van-radio>
            <van-radio name="月">月</van-radio>
            <van-radio name="年">年</van-radio>
          </van-radio-group>
        </div>
        <van-field v-model="f2.periodValue" label="期限" type="number" placeholder="请输入期限">
          <template #extra>{{ f2.periodUnit }}</template>
        </van-field>
        <div class="calc-btn">
          <van-button round block type="primary" @click="calcRate">反算年化利率</van-button>
        </div>
        <div class="result" v-if="r2">
          <div class="result-item">
            <span class="result-label">折合年化利率</span>
            <span class="result-value is-positive num">{{ r2 }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import {
  calcMaturityDate,
  calcMaturityAmount,
  calcExpectedEarning,
  calcAnnualRate,
  formatMoney,
  getTodayStr,
  isPositiveNumber,
} from '../utils/calculator'

const router = useRouter()
const mode = ref(0)

function goBack() {
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push('/settings')
  }
}

const f1 = reactive({ principal: '', annualRate: '', periodValue: '', periodUnit: '年' })
const f2 = reactive({ principal: '', earning: '', periodValue: '', periodUnit: '年' })
const r1 = ref(null)
const r2 = ref(null)

function calcEarning() {
  const p = Number(f1.principal)
  const r = Number(f1.annualRate)
  const v = Number(f1.periodValue)
  if (!isPositiveNumber(p)) {
    showToast('请输入大于 0 的本金')
    return
  }
  if (f1.annualRate === '' || !Number.isFinite(r) || r < 0) {
    showToast('请输入合法的年化利率')
    return
  }
  if (!isPositiveNumber(v)) {
    showToast('请输入大于 0 的期限')
    return
  }
  const u = f1.periodUnit
  const today = getTodayStr()
  r1.value = {
    maturityAmount: formatMoney(calcMaturityAmount(p, r, v, u)) + ' 元',
    earning: formatMoney(calcExpectedEarning(p, r, v, u)) + ' 元',
    endDate: calcMaturityDate(today, v, u),
  }
}

function calcRate() {
  const p = Number(f2.principal)
  const e = Number(f2.earning)
  const v = Number(f2.periodValue)
  if (!isPositiveNumber(p)) {
    showToast('请输入大于 0 的本金')
    return
  }
  if (f2.earning === '' || !Number.isFinite(e) || e < 0) {
    showToast('请输入合法的收益金额')
    return
  }
  if (!isPositiveNumber(v)) {
    showToast('请输入大于 0 的期限')
    return
  }
  const rate = calcAnnualRate(p, e, v, f2.periodUnit)
  if (rate === null) {
    showToast('输入参数无效，无法计算')
    return
  }
  r2.value = rate.toFixed(2) + ' %'
}
</script>

<style scoped>
.calc-head-left {
  display: flex;
  align-items: center;
  gap: 8px;
}
.back-btn {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: var(--card-shadow);
}
.back-btn svg {
  width: 18px;
  height: 18px;
}
.content {
  padding: 2px 16px 28px;
}
.calc-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  overflow: hidden;
  box-shadow: var(--card-shadow);
}
.period-row {
  display: flex;
  align-items: center;
  padding: 10px 16px;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
}
.period-label {
  width: var(--van-field-label-width, 6.2em);
  margin-right: var(--van-field-label-margin-right, 12px);
  font-size: calc(14px * var(--font-scale, 1));
  color: var(--van-field-label-color, #646566);
  flex-shrink: 0;
}
.calc-btn {
  padding: 18px 16px;
}
.result {
  margin: 0 16px 18px;
  padding: 12px 14px;
  background: var(--surface-alt);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
}
.result-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
}
.result-item + .result-item {
  border-top: 1px dashed var(--border);
}
.result-label {
  font-size: calc(13px * var(--font-scale, 1));
  color: var(--text-muted);
}
.result-value {
  font-size: calc(17px * var(--font-scale, 1));
  font-weight: 700;
  color: var(--text);
}
.result-value.is-positive {
  color: var(--positive);
}
</style>
