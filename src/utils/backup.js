import db from '../db'
import { getTodayStr } from './calculator'

export const BACKUP_APP = 'FinanceManager'
export const BACKUP_VERSION = 1

const VALID_UNITS = new Set(['天', '月', '年'])

export function buildBackupPayload(accounts, products) {
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    accounts: accounts.map(a => ({
      id: a.id,
      name: a.name,
      type: a.type || '',
      createdAt: a.createdAt || new Date().toISOString(),
    })),
    products: products.map(p => ({
      id: p.id,
      name: p.name,
      accountId: p.accountId,
      principal: p.principal,
      annualRate: p.annualRate,
      startDate: p.startDate,
      periodValue: p.periodValue,
      periodUnit: p.periodUnit,
      endDate: p.endDate,
      maturityAmount: p.maturityAmount,
      status: p.status,
      note: p.note || '',
      createdAt: p.createdAt || new Date().toISOString(),
    })),
  }
}

export function parseAndValidateBackup(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    throw new Error('备份内容为空')
  }

  let parsed
  try {
    parsed = JSON.parse(rawText)
  } catch {
    throw new Error('JSON 格式无效，请检查备份文件内容')
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('备份文件结构无效')
  }
  if (!Array.isArray(parsed.accounts) || !Array.isArray(parsed.products)) {
    throw new Error('备份文件缺少 accounts 或 products 数据')
  }

  const accountIds = new Set()
  const accounts = parsed.accounts.map((a, idx) => {
    if (!a || typeof a !== 'object') {
      throw new Error(`第 ${idx + 1} 条账户记录格式无效`)
    }
    const id = Number(a.id)
    const name = typeof a.name === 'string' ? a.name.trim() : ''
    if (!Number.isInteger(id) || id <= 0 || !name) {
      throw new Error(`第 ${idx + 1} 条账户记录缺少有效 id 或名称`)
    }
    if (accountIds.has(id)) {
      throw new Error(`存在重复的账户 ID：${id}`)
    }
    accountIds.add(id)
    return {
      id,
      name,
      type: typeof a.type === 'string' ? a.type.trim() : '',
      createdAt: typeof a.createdAt === 'string' && a.createdAt ? a.createdAt : new Date().toISOString(),
    }
  })

  const today = getTodayStr()
  const productIds = new Set()
  const products = parsed.products.map((p, idx) => {
    if (!p || typeof p !== 'object') {
      throw new Error(`第 ${idx + 1} 条产品记录格式无效`)
    }
    const id = Number(p.id)
    const accountId = Number(p.accountId)
    const principal = Number(p.principal)
    const annualRate = Number(p.annualRate)
    const periodValue = Number(p.periodValue)
    const maturityAmount = Number(p.maturityAmount)
    const name = typeof p.name === 'string' ? p.name.trim() : ''

    if (!Number.isInteger(id) || id <= 0 || !name) {
      throw new Error(`第 ${idx + 1} 条产品记录缺少有效 id 或名称`)
    }
    if (productIds.has(id)) {
      throw new Error(`存在重复的产品 ID：${id}`)
    }
    productIds.add(id)

    if (!accountIds.has(accountId)) {
      throw new Error(`产品「${name}」关联的账户 ID(${accountId}) 不存在`)
    }
    if (!Number.isFinite(principal) || principal <= 0) {
      throw new Error(`产品「${name}」本金无效`)
    }
    if (!Number.isFinite(annualRate) || annualRate < 0) {
      throw new Error(`产品「${name}」年化利率无效`)
    }
    if (!Number.isFinite(periodValue) || periodValue <= 0 || !VALID_UNITS.has(p.periodUnit)) {
      throw new Error(`产品「${name}」期限无效`)
    }
    if (typeof p.startDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(p.startDate)) {
      throw new Error(`产品「${name}」存入日期格式无效`)
    }
    if (typeof p.endDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(p.endDate)) {
      throw new Error(`产品「${name}」到期日期格式无效`)
    }

    const status = p.endDate <= today ? 'matured' : 'holding'
    return {
      id,
      name,
      accountId,
      principal,
      annualRate,
      startDate: p.startDate,
      periodValue,
      periodUnit: p.periodUnit,
      endDate: p.endDate,
      maturityAmount: Number.isFinite(maturityAmount) && maturityAmount > 0 ? maturityAmount : principal,
      status,
      note: typeof p.note === 'string' ? p.note : '',
      createdAt: typeof p.createdAt === 'string' && p.createdAt ? p.createdAt : new Date().toISOString(),
    }
  })

  return {
    accounts,
    products,
    summary: {
      accountCount: accounts.length,
      productCount: products.length,
    },
  }
}

export async function exportBackupJson() {
  const [accounts, products] = await Promise.all([
    db.accounts.orderBy('createdAt').toArray(),
    db.products.orderBy('createdAt').toArray(),
  ])
  const payload = buildBackupPayload(accounts, products)
  return JSON.stringify(payload, null, 2)
}

export async function restoreBackupAtomic(accounts, products) {
  await db.transaction('rw', db.accounts, db.products, async () => {
    await db.products.clear()
    await db.accounts.clear()
    if (accounts.length > 0) {
      await db.accounts.bulkAdd(accounts)
    }
    if (products.length > 0) {
      await db.products.bulkAdd(products)
    }
  })
}
