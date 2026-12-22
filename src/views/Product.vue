<template>
  <div class="page">
    <header class="page-header">
      <h1 class="page-title">理财产品</h1>
      <button class="header-btn is-primary" type="button" @click="showAdd = true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <path d="M12 5v14M5 12h14" />
        </svg>
        <span>添加</span>
      </button>
    </header>

    <div class="seg-wrap">
      <div class="seg-control">
        <button class="seg-btn" :class="{ active: tabActive === 0 }" type="button" @click="tabActive = 0">
          持有中 ({{ store.holdingProducts.length }})
        </button>
        <button class="seg-btn" :class="{ active: tabActive === 1 }" type="button" @click="tabActive = 1">
          已到期 ({{ store.maturedProducts.length }})
        </button>
      </div>
    </div>

    <div class="content">
      <template v-if="tabActive === 0">
        <ProductCard
          v-for="p in store.holdingProducts"
          :key="p.id"
          :product="p"
          :account="accountStore.getAccountName(p.accountId)"
          @delete="handleDelete(p)"
        />
        <van-empty v-if="store.holdingProducts.length === 0" description="暂无持有中的产品" />
      </template>
      <template v-else>
        <ProductCard
          v-for="p in store.maturedProducts"
          :key="p.id"
          :product="p"
          :account="accountStore.getAccountName(p.accountId)"
          @delete="handleDelete(p)"
        />
        <van-empty v-if="store.maturedProducts.length === 0" description="暂无已到期产品" />
      </template>
    </div>

    <van-popup v-model:show="showAdd" teleport="body" position="bottom" round safe-area-inset-bottom :style="{ maxHeight: '85%' }">
      <div class="form-wrap">
        <h3>添加理财产品</h3>
        <div class="form-card">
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
              <van-radio name="天">天</van-radio>
              <van-radio name="月">月</van-radio>
              <van-radio name="年">年</van-radio>
            </van-radio-group>
          </div>
          <van-field v-model="form.periodValue" label="期限" type="number" placeholder="0">
            <template #extra>{{ form.periodUnit }}</template>
          </van-field>
          <van-field v-model="form.note" label="备注" placeholder="可选" />
        </div>

        <div class="calc-preview" v-if="preview">
          <div>到期日：<b class="num">{{ preview.endDate }}</b></div>
          <div>到期本息：<b class="num">{{ formatMoney(preview.maturityAmount) }} 元</b></div>
          <div>预期收益：<b class="num">+{{ formatMoney(preview.earning) }} 元</b></div>
        </div>

        <div class="form-btn">
          <van-button round block type="primary" @click="handleSave">保存产品</van-button>
        </div>
      </div>
    </van-popup>

    <van-popup v-model:show="showAccountPicker" teleport="body" position="bottom" round safe-area-inset-bottom>
      <van-picker :columns="accountColumns" @confirm="onAccountConfirm" @cancel="showAccountPicker = false" />
    </van-popup>

    <van-popup v-model:show="showStartPicker" teleport="body" position="bottom" round safe-area-inset-bottom>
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
import {
  calcMaturityDate,
  calcMaturityAmount,
  calcExpectedEarning,
  formatMoney,
  isPositiveNumber,
} from '../utils/calculator'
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

const accountName = computed(() =>
  form.value.accountId ? accountStore.getAccountName(form.value.accountId, '') : ''
)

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
  if (
    !isPositiveNumber(form.value.principal) ||
    form.value.annualRate === '' ||
    !Number.isFinite(Number(form.value.annualRate)) ||
    Number(form.value.annualRate) < 0 ||
    !form.value.startDate ||
    !isPositiveNumber(form.value.periodValue)
  ) {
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
  if (!form.value.accountId || !form.value.startDate) {
    showToast('请填写完整信息')
    return
  }
  const p = Number(form.value.principal)
  const r = Number(form.value.annualRate)
  const v = Number(form.value.periodValue)
  if (!isPositiveNumber(p)) {
    showToast('请输入大于 0 的本金')
    return
  }
  if (form.value.annualRate === '' || !Number.isFinite(r) || r < 0) {
    showToast('请输入合法的年化利率')
    return
  }
  if (!isPositiveNumber(v)) {
    showToast('请输入大于 0 的期限')
    return
  }
  const u = form.value.periodUnit
  const productName = form.value.name.trim() || `${accountStore.getAccountName(form.value.accountId)}·${p.toLocaleString()}元`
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
    note: form.value.note.trim(),
  })
  showAdd.value = false
  form.value = defaultForm()
  showToast('添加成功')
}

async function handleDelete(product) {
  try {
    await showConfirmDialog({ message: `确定删除「${product.name}」？` })
  } catch {
    return
  }
  await store.deleteProduct(product.id)
}

onMounted(async () => {
  await accountStore.ensureLoaded()
  await store.ensureInitialized()
})
</script>

<style scoped>
.content {
  padding: 2px 16px 28px;
}
.form-wrap {
  padding: 20px 16px 26px;
}
.form-wrap h3 {
  font-family: var(--font-display);
  margin-bottom: 14px;
  font-size: calc(18px * var(--font-scale, 1));
  color: var(--text);
}
.form-card {
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  overflow: hidden;
}
.calc-preview {
  margin-top: 12px;
  padding: 12px 14px;
  background: var(--accent-soft);
  border: 1px solid rgba(27, 67, 50, 0.16);
  border-radius: var(--radius-sm);
  font-size: calc(13px * var(--font-scale, 1));
  color: var(--text);
  line-height: 1.8;
}
.calc-preview b {
  color: var(--accent);
}
.form-tip {
  padding: 6px 16px;
  font-size: calc(12px * var(--font-scale, 1));
  color: var(--danger);
  background: var(--surface);
}
.form-tip a {
  color: var(--accent);
  text-decoration: underline;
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
.form-btn {
  padding-top: 18px;
}
</style>
