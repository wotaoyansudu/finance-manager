import { defineStore } from 'pinia'
import { ref } from 'vue'
import db from '../db'

export const useAccountStore = defineStore('account', () => {
  const accounts = ref([])

  async function loadAccounts() {
    accounts.value = await db.accounts.orderBy('createdAt').toArray()
  }

  async function addAccount(account) {
    account.createdAt = new Date().toISOString()
    const id = await db.accounts.add(account)
    await loadAccounts()
    return id
  }

  async function updateAccount(id, data) {
    await db.accounts.update(id, data)
    await loadAccounts()
  }

  async function deleteAccount(id) {
    await db.accounts.delete(id)
    await loadAccounts()
  }

  return { accounts, loadAccounts, addAccount, updateAccount, deleteAccount }
})
