import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import db from '../db'
import { calcRemainingDays, getTodayStr } from '../utils/calculator'
import {
  syncRemindersOnBoot,
  scheduleProductReminder,
  cancelProductReminder,
  rescheduleAllReminders,
} from '../utils/notifications'

export const useProductStore = defineStore('product', () => {
  const products = ref([])
  const loaded = ref(false)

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
    loaded.value = true
  }

  async function ensureInitialized() {
    await checkMatured()
    await syncRemindersOnBoot(products.value)
  }

  async function addProduct(product) {
    const today = getTodayStr()
    const record = {
      ...product,
      createdAt: new Date().toISOString(),
      status: product.endDate <= today ? 'matured' : 'holding',
    }
    const id = await db.products.add(record)
    await loadProducts()
    if (record.status === 'holding') {
      await scheduleProductReminder({ ...record, id })
    }
    return id
  }

  async function updateProduct(id, data) {
    const today = getTodayStr()
    const patch = { ...data }
    if (patch.endDate) {
      patch.status = patch.endDate <= today ? 'matured' : 'holding'
    }
    await db.products.update(id, patch)
    await loadProducts()
    const updated = products.value.find(p => p.id === id)
    if (updated) {
      await scheduleProductReminder(updated)
    }
  }

  async function deleteProduct(id) {
    await db.products.delete(id)
    await cancelProductReminder(id)
    await loadProducts()
  }

  async function checkMatured() {
    const today = getTodayStr()
    const holding = await db.products.where('status').equals('holding').toArray()
    const expiredIds = []
    for (const p of holding) {
      if (p.endDate <= today) {
        expiredIds.push(p.id)
      }
    }
    if (expiredIds.length > 0) {
      await db.transaction('rw', db.products, async () => {
        for (const id of expiredIds) {
          await db.products.update(id, { status: 'matured' })
        }
      })
      await cancelProductReminder(expiredIds)
    }
    await loadProducts()
  }

  async function reloadAndReschedule() {
    await checkMatured()
    await rescheduleAllReminders(products.value)
  }

  return {
    products,
    loaded,
    holdingProducts,
    maturedProducts,
    expiringSoon,
    loadProducts,
    ensureInitialized,
    addProduct,
    updateProduct,
    deleteProduct,
    checkMatured,
    reloadAndReschedule,
  }
})
