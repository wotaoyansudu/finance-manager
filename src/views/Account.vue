<template>
  <div class="page">
    <van-nav-bar title="银行账户" fixed placeholder
      right-text="添加" @click-right="showAdd = true" />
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

    <van-popup v-model:show="showAdd" position="bottom" round :style="{ height: '60%' }">
      <div class="form-wrap">
        <h3>{{ editingAccount ? '编辑账户' : '添加账户' }}</h3>
        <van-field v-model="form.name" label="银行名称" placeholder="如：工商银行" />
        <van-field v-model="form.type" label="卡类型" placeholder="如：储蓄卡" />
        <div class="form-btn">
          <van-button round block type="primary" @click="handleSave">保存</van-button>
        </div>
      </div>
    </van-popup>

    <van-popup v-model:show="showProducts" position="bottom" round :style="{ height: '70%' }">
      <div class="products-popup">
        <h3 class="popup-title">{{ selectedAccount?.name }} 的理财产品</h3>
        <van-tabs v-model:active="productTabActive" class="popup-tabs">
          <van-tab title="持有中">
            <div class="popup-product-list">
              <ProductCard
                v-for="p in filteredHolding"
                :key="p.id"
                :product="p"
                :account="selectedAccount?.name"
                @delete="handleProductDelete(p)"
              />
              <van-empty v-if="filteredHolding.length === 0" description="暂无持有中的产品" />
            </div>
          </van-tab>
          <van-tab title="已到期">
            <div class="popup-product-list">
              <ProductCard
                v-for="p in filteredMatured"
                :key="p.id"
                :product="p"
                :account="selectedAccount?.name"
                @delete="handleProductDelete(p)"
              />
              <van-empty v-if="filteredMatured.length === 0" description="暂无已到期产品" />
            </div>
          </van-tab>
        </van-tabs>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { showConfirmDialog } from 'vant'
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

function getTotalPrincipal(accountId) {
  return productStore.products
    .filter(p => p.accountId === accountId && p.status === 'holding')
    .reduce((s, p) => s + p.principal, 0)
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

function handleSave() {
  if (!form.value.name) return
  if (editingAccount.value) {
    accountStore.updateAccount(editingAccount.value.id, { ...form.value })
  } else {
    accountStore.addAccount({ ...form.value })
  }
  showAdd.value = false
  editingAccount.value = null
  form.value = defaultForm()
}

async function handleProductDelete(product) {
  await showConfirmDialog({ message: `确定删除「${product.name}」？` })
  await productStore.deleteProduct(product.id)
}

async function handleDelete(acc) {
  await showConfirmDialog({ message: `确定删除「${acc.name}」？` })
  await accountStore.deleteAccount(acc.id)
  await productStore.loadProducts()
}

onMounted(async () => {
  await accountStore.loadAccounts()
  await productStore.loadProducts()
})
</script>

<style scoped>
.content { padding: 16px; }
.form-wrap { padding: 24px 16px; }
.form-wrap h3 { margin-bottom: 16px; font-size: 18px; }
.form-btn { padding: 24px 16px; }
.products-popup {
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 16px;
}
.popup-title { flex-shrink: 0; margin-bottom: 12px; font-size: 18px; }
.popup-tabs {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.popup-tabs :deep(.van-tabs__content) {
  flex: 1;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}
.popup-tabs :deep(.van-tabs__nav) {
  flex-shrink: 0;
}
.popup-product-list { padding-top: 8px; padding-bottom: 24px; }
</style>
