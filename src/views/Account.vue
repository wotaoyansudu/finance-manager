<template>
  <div class="page">
    <header class="page-header">
      <h1 class="page-title">银行账户</h1>
      <button class="header-btn is-primary" type="button" @click="openAdd">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <path d="M12 5v14M5 12h14" />
        </svg>
        <span>添加</span>
      </button>
    </header>

    <div class="content">
      <AccountCard
        v-for="a in accountStore.accounts"
        :key="a.id"
        :account="a"
        :product-count="getProductCount(a.id)"
        :total-principal="getTotalPrincipal(a.id)"
        @click="openProducts"
        @edit="openEdit"
        @delete="handleDelete"
      />
      <van-empty v-if="accountStore.accounts.length === 0" description="暂无银行账户" />
    </div>

    <van-popup v-model:show="showAdd" teleport="body" position="bottom" round safe-area-inset-bottom :style="{ maxHeight: '70%' }" @closed="resetForm">
      <div class="form-wrap">
        <h3>{{ editingAccount ? '编辑账户' : '添加账户' }}</h3>
        <div class="form-card">
          <van-field v-model="form.name" label="银行名称" placeholder="如：工商银行" />
          <van-field v-model="form.type" label="卡类型" placeholder="如：储蓄卡" />
        </div>
        <div class="form-btn">
          <van-button round block type="primary" @click="handleSave">保存账户</van-button>
        </div>
      </div>
    </van-popup>

    <van-popup v-model:show="showProducts" teleport="body" position="bottom" round safe-area-inset-bottom :style="{ height: '74%' }">
      <div class="products-popup">
        <h3 class="popup-title">{{ selectedAccount?.name }} · 理财产品</h3>
        <div class="seg-control popup-seg">
          <button class="seg-btn" :class="{ active: productTabActive === 0 }" type="button" @click="productTabActive = 0">
            持有中 ({{ filteredHolding.length }})
          </button>
          <button class="seg-btn" :class="{ active: productTabActive === 1 }" type="button" @click="productTabActive = 1">
            已到期 ({{ filteredMatured.length }})
          </button>
        </div>
        <div class="popup-product-list">
          <template v-if="productTabActive === 0">
            <ProductCard
              v-for="p in filteredHolding"
              :key="p.id"
              :product="p"
              :account="selectedAccount?.name"
              @delete="handleProductDelete(p)"
            />
            <van-empty v-if="filteredHolding.length === 0" description="暂无持有中的产品" />
          </template>
          <template v-else>
            <ProductCard
              v-for="p in filteredMatured"
              :key="p.id"
              :product="p"
              :account="selectedAccount?.name"
              @delete="handleProductDelete(p)"
            />
            <van-empty v-if="filteredMatured.length === 0" description="暂无已到期产品" />
          </template>
        </div>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { showConfirmDialog, showToast } from 'vant'
import { useAccountStore } from '../stores/account'
import { useProductStore } from '../stores/product'
import AccountCard from '../components/AccountCard.vue'
import ProductCard from '../components/ProductCard.vue'

const accountStore = useAccountStore()
const productStore = useProductStore()

const showAdd = ref(false)
const editingAccount = ref(null)
const showProducts = ref(false)
const selectedAccount = ref(null)
const productTabActive = ref(0)

const defaultForm = () => ({ name: '', type: '' })
const form = ref(defaultForm())

const filteredHolding = computed(() =>
  selectedAccount.value
    ? productStore.holdingProducts.filter(p => p.accountId === selectedAccount.value.id)
    : []
)

const filteredMatured = computed(() =>
  selectedAccount.value
    ? productStore.maturedProducts.filter(p => p.accountId === selectedAccount.value.id)
    : []
)

function getProductCount(accountId) {
  return productStore.products.filter(p => p.accountId === accountId && p.status === 'holding').length
}

function getAllProductCount(accountId) {
  return productStore.products.filter(p => p.accountId === accountId).length
}

function getTotalPrincipal(accountId) {
  return productStore.products
    .filter(p => p.accountId === accountId && p.status === 'holding')
    .reduce((s, p) => s + p.principal, 0)
}

function resetForm() {
  editingAccount.value = null
  form.value = defaultForm()
}

function openAdd() {
  resetForm()
  showAdd.value = true
}

function openProducts(account) {
  selectedAccount.value = account
  productTabActive.value = 0
  showProducts.value = true
}

function openEdit(acc) {
  editingAccount.value = acc
  form.value = { name: acc.name, type: acc.type || '' }
  showAdd.value = true
}

async function handleSave() {
  const trimmedName = form.value.name.trim()
  if (!trimmedName) {
    showToast('请输入银行名称')
    return
  }
  const payload = { name: trimmedName, type: form.value.type.trim() }
  if (editingAccount.value) {
    await accountStore.updateAccount(editingAccount.value.id, payload)
    showToast('保存成功')
  } else {
    await accountStore.addAccount(payload)
    showToast('添加成功')
  }
  showAdd.value = false
  resetForm()
}

async function handleProductDelete(product) {
  try {
    await showConfirmDialog({ message: `确定删除「${product.name}」？` })
  } catch {
    return
  }
  await productStore.deleteProduct(product.id)
}

async function handleDelete(acc) {
  const linkedCount = getAllProductCount(acc.id)
  const message = linkedCount > 0
    ? `「${acc.name}」名下关联了 ${linkedCount} 个理财产品，删除账户将同时删除全部关联产品且无法撤销，确定继续？`
    : `确定删除「${acc.name}」？`

  try {
    await showConfirmDialog({ title: '删除账户', message })
  } catch {
    return
  }

  await accountStore.deleteAccount(acc.id)
  await productStore.loadProducts()
  if (selectedAccount.value?.id === acc.id) {
    showProducts.value = false
    selectedAccount.value = null
  }
  showToast('已删除')
}

onMounted(async () => {
  await accountStore.ensureLoaded()
  await productStore.ensureInitialized()
})
</script>

<style scoped>
.content {
  padding: 4px 16px 28px;
}
.form-wrap {
  padding: 22px 16px 28px;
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
.form-btn {
  padding-top: 20px;
}
.products-popup {
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 18px 16px 0;
  background: var(--bg);
}
.popup-title {
  font-family: var(--font-display);
  flex-shrink: 0;
  margin-bottom: 12px;
  font-size: calc(18px * var(--font-scale, 1));
  color: var(--text);
}
.popup-seg {
  flex-shrink: 0;
  margin-bottom: 12px;
}
.popup-product-list {
  flex: 1;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  padding-bottom: 24px;
}
</style>
