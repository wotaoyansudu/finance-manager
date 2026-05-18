<template>
  <div class="page">
    <van-nav-bar title="计算器" fixed placeholder />
    <div class="content">
      <van-tabs v-model:active="mode">
        <van-tab title="计算收益">
          <div class="calc-card">
            <van-field v-model="f1.principal" label="本金" type="number" placeholder="请输入本金">
              <template #extra>元</template>
            </van-field>
            <van-field v-model="f1.annualRate" label="年化利率" type="number" placeholder="请输入年化利率">
              <template #extra>%</template>
            </van-field>
            <div class="period-row">
              <span class="period-label">期限单位</span>
              <van-radio-group v-model="f1.periodUnit" direction="horizontal">
                <van-radio name="年">年</van-radio>
                <van-radio name="月">月</van-radio>
              </van-radio-group>
            </div>
            <van-field v-model="f1.periodValue" label="期限" type="number" placeholder="请输入期限">
              <template #extra>{{ f1.periodUnit }}</template>
            </van-field>
            <div class="calc-btn">
              <van-button round block type="primary" @click="calcEarning">计算</van-button>
            </div>
            <div class="result" v-if="r1">
              <div class="result-item">
                <span class="result-label">到期本息</span>
                <span class="result-value">{{ r1.maturityAmount }}</span>
              </div>
              <div class="result-item">
                <span class="result-label">预期收益</span>
                <span class="result-value">{{ r1.earning }}</span>
              </div>
              <div class="result-item">
                <span class="result-label">到期日</span>
                <span class="result-value">{{ r1.endDate }}</span>
              </div>
            </div>
          </div>
        </van-tab>

        <van-tab title="计算利率">
          <div class="calc-card">
            <van-field v-model="f2.principal" label="本金" type="number" placeholder="请输入本金">
              <template #extra>元</template>
            </van-field>
            <van-field v-model="f2.earning" label="收益" type="number" placeholder="请输入收益金额">
              <template #extra>元</template>
            </van-field>
            <div class="period-row">
              <span class="period-label">期限单位</span>
              <van-radio-group v-model="f2.periodUnit" direction="horizontal">
                <van-radio name="年">年</van-radio>
                <van-radio name="月">月</van-radio>
              </van-radio-group>
            </div>
            <van-field v-model="f2.periodValue" label="期限" type="number" placeholder="请输入期限">
              <template #extra>{{ f2.periodUnit }}</template>
            </van-field>
            <div class="calc-btn">
              <van-button round block type="primary" @click="calcRate">计算</van-button>
            </div>
            <div class="result" v-if="r2">
              <div class="result-item">
                <span class="result-label">年化利率</span>
                <span class="result-value">{{ r2 }}</span>
              </div>
            </div>
          </div>
        </van-tab>
      </van-tabs>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { Field, Button, RadioGroup, Radio, Tabs, Tab, showToast } from 'vant'
import dayjs from 'dayjs'
import { calcMaturityDate, calcMaturityAmount, calcExpectedEarning } from '../utils/calculator'

const mode = ref(0)

const f1 = reactive({ principal: '', annualRate: '', periodValue: '', periodUnit: '年' })
const f2 = reactive({ principal: '', earning: '', periodValue: '', periodUnit: '年' })
const r1 = ref(null)
const r2 = ref(null)

function formatMoney(n) {
  return n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function calcEarning() {
  if (!f1.principal || !f1.annualRate || !f1.periodValue) {
    showToast('请填写完整信息')
    return
  }
  const p = Number(f1.principal)
  const r = Number(f1.annualRate)
  const v = Number(f1.periodValue)
  const u = f1.periodUnit
  r1.value = {
    maturityAmount: formatMoney(calcMaturityAmount(p, r, v, u)) + ' 元',
    earning: formatMoney(calcExpectedEarning(p, r, v, u)) + ' 元',
    endDate: calcMaturityDate(dayjs().format('YYYY-MM-DD'), v, u),
  }
}

function calcRate() {
  if (!f2.principal || !f2.earning || !f2.periodValue) {
    showToast('请填写完整信息')
    return
  }
  const p = Number(f2.principal)
  const e = Number(f2.earning)
  const v = Number(f2.periodValue)
  const u = f2.periodUnit
  const yearFraction = u === '年' ? v : v / 12
  const rate = (e / p) / yearFraction * 100
  r2.value = rate.toFixed(2) + ' %'
}
</script>

<style scoped>
.content { padding: 0; }
.calc-card {
  background: #fff;
  margin: 16px;
  border-radius: 12px;
  overflow: hidden;
}
.period-row {
  display: flex;
  align-items: center;
  padding: 10px 16px;
  background: #fff;
  border-bottom: 1px solid #f0f0f0;
}
.period-label { font-size: 14px; color: #646566; margin-right: 16px; flex-shrink: 0; }
.calc-btn { padding: 20px 16px; }
.result { padding: 0 16px 24px; }
.result-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-top: 1px solid #f0f0f0;
}
.result-label { font-size: 14px; color: #999; }
.result-value { font-size: 18px; font-weight: bold; color: #1989fa; }
</style>
