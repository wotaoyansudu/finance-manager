<template>
  <div class="page">
    <van-nav-bar title="理财管家" fixed placeholder />
    <div class="content">
      <div class="date-header">{{ todayDate }}</div>
      <div class="asset-card">
        <div class="asset-label">总资产</div>
        <div class="asset-amount">{{ formatMoney(totalAssets) }}</div>
        <div class="asset-sub">
          <span>预期收益 {{ formatMoney(totalEarning) }}</span>
        </div>
      </div>

      <div class="summary-row">
        <div class="summary-item">
          <div class="summary-num">{{ store.holdingProducts.length }}</div>
          <div class="summary-label">持有中</div>
        </div>
        <div class="summary-item">
          <div class="summary-num">{{ store.maturedProducts.length }}</div>
          <div class="summary-label">已到期</div>
        </div>
        <div class="summary-item">
          <div class="summary-num">{{ store.expiringSoon.length }}</div>
          <div class="summary-label">即将到期</div>
        </div>
      </div>

      <div class="section" v-if="store.expiringSoon.length > 0">
        <div class="section-title">即将到期</div>
        <ProductCard
          v-for="p in store.expiringSoon"
          :key="p.id"
          :product="p"
          :account="getAccountName(p.accountId)"
          @click="goDetail"
          @delete="handleDelete(p)"
        />
      </div>

      <div class="section">
        <div class="section-title">最近添加</div>
        <ProductCard
          v-for="p in store.products.slice(0, 5)"
          :key="p.id"
          :product="p"
          :account="getAccountName(p.accountId)"
          @click="goDetail"
          @delete="handleDelete(p)"
        />
        <van-empty v-if="store.products.length === 0" description="暂无理财产品" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showConfirmDialog } from 'vant'
import { useProductStore } from '../stores/product'
import { useAccountStore } from '../stores/account'
import { calcExpectedEarning } from '../utils/calculator'
import ProductCard from '../components/ProductCard.vue'

const router = useRouter()
const store = useProductStore()
const accountStore = useAccountStore()

const todayDate = computed(() => {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  const weekDays = ['日', '一', '二', '三', '四', '五', '六']
  return `${y}年${m}月${d}日 星期${weekDays[now.getDay()]}`
})

const totalAssets = computed(() =>
  store.holdingProducts.reduce((sum, p) => sum + p.principal, 0)
)
const totalEarning = computed(() =>
  store.holdingProducts.reduce(
    (sum, p) => sum + calcExpectedEarning(p.principal, p.annualRate, p.periodValue, p.periodUnit),
    0
  )
)

function formatMoney(n) {
  return n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function getAccountName(id) {
  const a = accountStore.accounts.find(x => x.id === id)
  return a ? a.name : ''
}

function goDetail() {
  router.push('/product')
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
.content { padding: 16px 16px 30px 16px; }
.date-header {
  font-size: 22px;
  font-weight: bold;
  color: #333;
  margin-bottom: 16px;
  text-align: center;
}
.asset-card {
  background: linear-gradient(135deg, #1989fa, #07c160);
  border-radius: 12px;
  padding: 24px;
  color: #fff;
  margin-bottom: 16px;
}
.asset-label { font-size: 14px; opacity: 0.8; }
.asset-amount { font-size: 32px; font-weight: bold; margin: 8px 0; }
.asset-sub { font-size: 13px; opacity: 0.8; }
.summary-row {
  display: flex;
  background: #fff;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 16px;
}
.summary-item { flex: 1; text-align: center; }
.summary-num { font-size: 22px; font-weight: bold; color: #1989fa; }
.summary-label { font-size: 12px; color: #999; margin-top: 4px; }
.section { margin-bottom: 16px; }
.section-title { font-size: 16px; font-weight: bold; margin-bottom: 12px; padding-left: 4px; }
</style>
