<template>
  <div class="page">
    <van-nav-bar title="理财产品" fixed placeholder
      right-text="添加" @click-right="showAdd = true" />
    <div class="content">
      <van-tabs v-model:active="tabActive" sticky :offset-top="46">
        <van-tab title="持有中">
          <ProductCard
            v-for="p in store.holdingProducts"
            :key="p.id"
            :product="p"
            :account="getAccountName(p.accountId)"
            @delete="handleDelete(p)"
          />
          <van-empty v-if="store.holdingProducts.length === 0" description="暂无持有中的产品" />
        </van-tab>
        <van-tab title="已到期">
          <ProductCard
            v-for="p in store.maturedProducts"
            :key="p.id"
            :product="p"
            :account="getAccountName(p.accountId)"
            @delete="handleDelete(p)"
          />
          <van-empty v-if="store.maturedProducts.length === 0" description="暂无已到期产品" />
        </van-tab>
      </van-tabs>
    </div>

    <van-popup v-model:show="showAdd" position="bottom" round :style="{ height: '75%' }">
      <div class="form-wrap">
        <h3>添加理财产品</h3>
        <van-field v-model="form.name" label="产品名称" placeholder="可选，默认 银行+本金" />
        <van-field v-model="accountName" is-link readonly label="银行账户"
          placeholder="请先添加银行账户" @click-input="openAccountPicker" />
        <div class="form-tip" v-if="accountStore.accounts.length === 0">
          还没有银行账户，<a @click="goAddAccount">去添加</a>
        </div>
        <van-field v-model="form.principal" label="本金" type="number" placeholder="0.00">
          <template #extra>元</template>
        </van-field>
        <van-field v-model="form.annualRate" label="年化利率" type="number" placeholder="0.00">
          <template #extra>%</template>
        </van-field>
        <van-field v-model="form.startDate" is-link readonly label="存入日期"
          placeholder="选择日期" @click-input="showStartPicker = true" />
        <div class="period-row">
          <span class="period-label">期限单位</span>
          <van-radio-group v-model="form.periodUnit" direction="horizontal">
            <van-radio name="年">年</van-radio>
            <van-radio name="月">月</van-radio>
          </van-radio-group>
        </div>
        <van-field v-model="form.periodValue" label="期限" type="number" placeholder="0">
          <template #extra>{{ form.periodUnit }}</template>
        </van-field>
        <van-field v-model="form.note" label="备注" placeholder="可选" />

        <div class="calc-preview" v-if="preview">
          <div>到期日：<b>{{ preview.endDate }}</b></div>
          <div>到期本息：<b>{{ formatMoney(preview.maturityAmount) }} 元</b></div>
          <div>预期收益：<b>{{ formatMoney(preview.earning) }} 元</b></div>
        </div>

        <div class="form-btn">
          <van-button round block type="primary" @click="handleSave">保存</van-button>
        </div>
      </div>
    </van-popup>

    <van-popup v-model:show="showAccountPicker" position="bottom" round>
      <van-picker :columns="accountColumns" @confirm="onAccountConfirm" @cancel="showAccountPicker = false" />
    </van-popup>

    <van-popup v-model:show="showStartPicker" position="bottom" round>
      <van-date-picker :max-date="new Date()" @confirm="onStartConfirm" @cancel="showStartPicker = false" />
    </van-popup>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showConfirmDialog, showToast } from 'vant'
import { useProductStore } from '../stores/product'
import { useAccountStore } from '../stores/account'
import { calcMaturityDate, calcMaturityAmount, calcExpectedEarning } from '../utils/calculator'
import ProductCard from '../components/ProductCard.vue'

const store = useProductStore()
const accountStore = useAccountStore()
const router = useRouter()
const tabActive = ref(0)
const showAdd = ref(false)
const showAccountPicker = ref(false)
const showStartPicker = ref(false)

const defaultForm = () => ({
  name: '', accountId: '', principal: '', annualRate: '',
  startDate: '', periodValue: '', periodUnit: '年', note: '',
})
const form = ref(defaultForm())

const accountName = computed(() => {
  if (!form.value.accountId) return ''
  const a = accountStore.accounts.find(x => x.id === form.value.accountId)
  return a ? a.name : ''
})

const accountColumns = computed(() =>
  accountStore.accounts.map(a => ({ text: a.name, value: a.id }))
)

function openAccountPicker() {
  if (accountStore.accounts.length === 0) {
    showToast('请先在「账户」页面添加银行账户')
    return
  }
  showAccountPicker.value = true
}

function goAddAccount() {
  showAdd.value = false
  router.push('/account')
}

const preview = computed(() => {
  if (!form.value.principal || !form.value.annualRate || !form.value.startDate || !form.value.periodValue) {
    return null
  }
  const p = Number(form.value.principal)
  const r = Number(form.value.annualRate)
  const v = Number(form.value.periodValue)
  const u = form.value.periodUnit
  const endDate = calcMaturityDate(form.value.startDate, v, u)
  const maturityAmount = calcMaturityAmount(p, r, v, u)
  const earning = calcExpectedEarning(p, r, v, u)
  return { endDate, maturityAmount, earning }
})

function formatMoney(n) {
  return n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function getAccountName(id) {
  const a = accountStore.accounts.find(x => x.id === id)
  return a ? a.name : '未知银行'
}

function onAccountConfirm({ selectedOptions }) {
  form.value.accountId = selectedOptions[0]?.value || ''
  showAccountPicker.value = false
}

function onStartConfirm({ selectedValues }) {
  const [y, m, d] = selectedValues
  form.value.startDate = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  showStartPicker.value = false
}

async function handleSave() {
  if (!form.value.accountId || !form.value.principal || !form.value.annualRate || !form.value.startDate || !form.value.periodValue) {
    showToast('请填写完整信息')
    return
  }
  const p = Number(form.value.principal)
  const r = Number(form.value.annualRate)
  const v = Number(form.value.periodValue)
  const u = form.value.periodUnit
  const productName = form.value.name || `${getAccountName(form.value.accountId)}·${p.toLocaleString()}元`
  await store.addProduct({
    name: productName,
    accountId: form.value.accountId,
    principal: p,
    annualRate: r,
    startDate: form.value.startDate,
    periodValue: v,
    periodUnit: u,
    endDate: calcMaturityDate(form.value.startDate, v, u),
    maturityAmount: calcMaturityAmount(p, r, v, u),
    note: form.value.note,
  })
  showAdd.value = false
  form.value = defaultForm()
  showToast('添加成功')
}

async function handleDelete(product) {
  await showConfirmDialog({ message: `确定删除「${product.name}」？` })
  await store.deleteProduct(product.id)
}

onMounted(async () => {
  await accountStore.loadAccounts()
  await store.checkMatured()
  await store.loadProducts()
})
</script>

<style scoped>
.content { padding: 0; }
.form-wrap { padding: 16px; }
.form-wrap h3 { margin-bottom: 12px; font-size: 18px; }
.calc-preview {
  margin: 12px 16px 0;
  padding: 12px;
  background: #f0f9ff;
  border-radius: 8px;
  font-size: 14px;
  line-height: 1.8;
}
.calc-preview b { color: #1989fa; }
.form-tip { padding: 4px 16px; font-size: 12px; color: #ee0a24; }
.form-tip a { color: #1989fa; text-decoration: underline; }
.period-row {
  display: flex;
  align-items: center;
  padding: 10px 16px;
  background: #fff;
  border-bottom: 1px solid #f0f0f0;
}
.period-label { font-size: 14px; color: #646566; margin-right: 16px; flex-shrink: 0; }
.form-btn { padding: 20px 16px; }
</style>
