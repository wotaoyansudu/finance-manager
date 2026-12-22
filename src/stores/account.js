import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import db from '../db'
import { cancelProductReminder } from '../utils/notifications'

export const useAccountStore = defineStore('account', () => {
  const accounts = ref([])
  const loaded = ref(false)

  const accountMap = computed(() => {
    const map = new Map()
    for (const a of accounts.value) {
      map.set(a.id, a)
    }
    return map
  })

  function getAccountName(id, fallback = '未知银行') {
    return accountMap.value.get(id)?.name || fallback
  }

  async function loadAccounts() {
    accounts.value = await db.accounts.orderBy('createdAt').toArray()
    loaded.value = true
  }

  async function ensureLoaded() {
    if (!loaded.value) {
      await loadAccounts()
    }
  }

  async function addAccount(account) {
    const record = {
      name: String(account.name || '').trim(),
      type: String(account.type || '').trim(),
      createdAt: new Date().toISOString(),
    }
    const id = await db.accounts.add(record)
    await loadAccounts()
    return id
  }

  async function updateAccount(id, data) {
    const patch = {
      name: String(data.name || '').trim(),
      type: String(data.type || '').trim(),
    }
    await db.accounts.update(id, patch)
    await loadAccounts()
  }

  async function deleteAccount(id) {
    let deletedProductIds = []
    await db.transaction('rw', db.accounts, db.products, async () => {
      const linked = await db.products.where('accountId').equals(id).toArray()
      deletedProductIds = linked.map(p => p.id)
      if (deletedProductIds.length > 0) {
        await db.products.bulkDelete(deletedProductIds)
      }
      await db.accounts.delete(id)
    })

    if (deletedProductIds.length > 0) {
      await cancelProductReminder(deletedProductIds)
    }
    await loadAccounts()
    return deletedProductIds
  }

  return {
    accounts,
    loaded,
    accountMap,
    getAccountName,
    loadAccounts,
    ensureLoaded,
    addAccount,
    updateAccount,
    deleteAccount,
  }
})
