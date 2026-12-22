<template>
  <div class="page">
    <header class="page-header">
      <h1 class="page-title">理财管家</h1>
      <span class="header-pill num">{{ todayDate }}</span>
    </header>

    <div class="content">
      <section class="hero-card">
        <div class="hero-decor"></div>
        <div class="hero-top">
          <span class="hero-label">持有总资产 (元)</span>
          <span class="hero-badge">{{ store.holdingProducts.length }} 笔在途</span>
        </div>
        <div class="hero-amount num">{{ formatMoney(totalAssets) }}</div>
        <div class="hero-footer">
          <div>
            <span class="hero-sub-label">预期总收益</span>
            <span class="hero-sub-val num">+{{ formatMoney(totalEarning) }}</span>
          </div>
          <div class="hero-divider"></div>
          <div>
            <span class="hero-sub-label">30天内到期</span>
            <span class="hero-sub-val num">{{ store.expiringSoon.length }} 笔</span>
          </div>
        </div>
      </section>

      <section class="stat-strip">
        <div class="stat-cell">
          <div class="stat-num num">{{ store.holdingProducts.length }}</div>
          <div class="stat-label">持有中</div>
        </div>
        <div class="stat-cell">
          <div class="stat-num num">{{ store.maturedProducts.length }}</div>
          <div class="stat-label">已到期</div>
        </div>
        <div class="stat-cell is-alert">
          <div class="stat-num num">{{ store.expiringSoon.length }}</div>
          <div class="stat-label">即将到期</div>
        </div>
      </section>

      <section class="section" v-if="store.expiringSoon.length > 0">
        <div class="section-head">
          <h3 class="section-title">即将到期</h3>
          <span class="section-hint">30 天内提醒</span>
        </div>
        <ProductCard
          v-for="p in store.expiringSoon"
          :key="p.id"
          :product="p"
          :account="accountStore.getAccountName(p.accountId, '')"
          @delete="handleDelete(p)"
        />
      </section>

      <section class="section">
        <div class="section-head">
          <h3 class="section-title">最近添加</h3>
          <button class="section-link" type="button" @click="router.push('/product')">全部产品 ›</button>
        </div>
        <ProductCard
          v-for="p in store.products.slice(0, 5)"
          :key="p.id"
          :product="p"
          :account="accountStore.getAccountName(p.accountId, '')"
          @delete="handleDelete(p)"
        />
        <van-empty v-if="store.products.length === 0" description="暂无理财产品" />
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showConfirmDialog } from 'vant'
import { useProductStore } from '../stores/product'
import { useAccountStore } from '../stores/account'
import { calcExpectedEarning, formatMoney } from '../utils/calculator'
import ProductCard from '../components/ProductCard.vue'

const store = useProductStore()
const accountStore = useAccountStore()
const router = useRouter()

const todayDate = computed(() => {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  const weekDays = ['日', '一', '二', '三', '四', '五', '六']
  return `${y}年${m}月${d}日 · 星期${weekDays[now.getDay()]}`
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
  padding: 4px 16px 28px;
}
.hero-card {
  position: relative;
  overflow: hidden;
  background: linear-gradient(145deg, #163729 0%, #24533F 100%);
  border: 1px solid rgba(201, 164, 92, 0.45);
  border-radius: var(--radius-lg);
  padding: 20px;
  color: #FAF6EE;
  margin-bottom: 14px;
  box-shadow: var(--hero-shadow);
}
.hero-decor {
  position: absolute;
  right: -32px;
  top: -32px;
  width: 144px;
  height: 144px;
  border-radius: 50%;
  border: 1px solid rgba(201, 164, 92, 0.36);
  box-shadow: inset 0 0 0 18px rgba(201, 164, 92, 0.06);
  pointer-events: none;
}
.hero-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.hero-label {
  font-size: calc(12px * var(--font-scale, 1));
  opacity: 0.78;
  letter-spacing: 0.03em;
}
.hero-badge {
  font-size: calc(11px * var(--font-scale, 1));
  padding: 3px 10px;
  border-radius: 999px;
  background: rgba(201, 164, 92, 0.22);
  color: #E9CFA0;
  font-weight: 600;
}
.hero-amount {
  font-family: var(--font-display);
  font-size: calc(34px * var(--font-scale, 1));
  font-weight: 700;
  color: #F5E6C8;
  letter-spacing: -0.01em;
  margin: 10px 0 16px;
  line-height: 1.1;
}
.hero-footer {
  display: flex;
  align-items: center;
  gap: 18px;
  padding-top: 12px;
  border-top: 1px solid rgba(250, 246, 238, 0.16);
}
.hero-sub-label {
  display: block;
  font-size: calc(11px * var(--font-scale, 1));
  opacity: 0.72;
  margin-bottom: 2px;
}
.hero-sub-val {
  font-size: calc(14px * var(--font-scale, 1));
  font-weight: 600;
  color: #FAF6EE;
}
.hero-divider {
  width: 1px;
  height: 26px;
  background: rgba(250, 246, 238, 0.18);
}
.stat-strip {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin-bottom: 18px;
}
.stat-cell {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 13px 10px;
  text-align: center;
  box-shadow: var(--card-shadow);
}
.stat-num {
  font-size: calc(20px * var(--font-scale, 1));
  font-weight: 700;
  color: var(--text);
}
.stat-cell.is-alert .stat-num {
  color: var(--danger);
}
.stat-label {
  font-size: calc(11px * var(--font-scale, 1));
  color: var(--text-muted);
  margin-top: 3px;
}
.section {
  margin-bottom: 18px;
}
.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
  padding: 0 2px;
}
.section-title {
  font-size: calc(15px * var(--font-scale, 1));
  font-weight: 700;
  color: var(--text);
}
.section-hint {
  font-size: calc(11px * var(--font-scale, 1));
  color: var(--danger);
  font-weight: 600;
}
.section-link {
  border: none;
  background: transparent;
  font-size: calc(12px * var(--font-scale, 1));
  font-weight: 600;
  color: var(--accent);
  cursor: pointer;
}
</style>
