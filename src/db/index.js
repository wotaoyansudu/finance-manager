import Dexie from 'dexie'

export const db = new Dexie('FinanceApp')

db.version(1).stores({
  accounts: '++id, createdAt',
  products: '++id, accountId, status, endDate, createdAt',
})

export default db
