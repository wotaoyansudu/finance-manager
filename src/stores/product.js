import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import db from '../db'
import { calcRemainingDays } from '../utils/calculator'

export const useProductStore = defineStore('product', () => {
  const products = ref([])

  const holdingProducts = computed(() =>
    products.value.filter(p => p.status === 'holding').sort((a, b) => a.endDate.localeCompare(b.endDate))
  )
  const maturedProducts = computed(() =>
    products.value.filter(p => p.status === 'matured').sort((a, b) => b.endDate.localeCompare(a.endDate))
  )
  const expiringSoon = computed(() =>
    holdingProducts.value.filter(p => {
      const days = calcRemainingDays(p.endDate)
      return days >= 0 && days <= 30
    })
  )

  async function loadProducts() {
    products.value = await db.products.orderBy('createdAt').reverse().toArray()
  }

  async function addProduct(product) {
    product.createdAt = new Date().toISOString()
    const today = new Date().toISOString().split('T')[0]
    product.status = product.endDate <= today ? 'matured' : 'holding'
    const id = await db.products.add(product)
    await loadProducts()
    return id
  }

  async function updateProduct(id, data) {
    await db.products.update(id, data)
    await loadProducts()
  }

  async function deleteProduct(id) {
    await db.products.delete(id)
    await loadProducts()
  }

  async function checkMatured() {
    const today = new Date().toISOString().split('T')[0]
    const holding = await db.products.where('status').equals('holding').toArray()
    for (const p of holding) {
      if (p.endDate <= today) {
        await db.products.update(p.id, { status: 'matured' })
      }
    }
    await loadProducts()
  }

  return {
    products, holdingProducts, maturedProducts, expiringSoon,
    loadProducts, addProduct, updateProduct, deleteProduct, checkMatured,
  }
})
