import { describe, it, expect } from 'vitest'
import { buildBackupPayload, parseAndValidateBackup, BACKUP_APP, BACKUP_VERSION } from '../src/utils/backup'

describe('backup', () => {
  const sampleAccounts = [
    { id: 1, name: '工商银行', type: '储蓄卡', createdAt: '2026-01-01T00:00:00.000Z' },
  ]
  const sampleProducts = [
    {
      id: 10,
      name: '工行稳健1号',
      accountId: 1,
      principal: 50000,
      annualRate: 2.6,
      startDate: '2025-01-01',
      periodValue: 1,
      periodUnit: '年',
      endDate: '2026-01-01',
      maturityAmount: 51300,
      status: 'holding',
      note: '测试',
      createdAt: '2025-01-01T00:00:00.000Z',
    },
    {
      id: 11,
      name: '工行长期2号',
      accountId: 1,
      principal: 100000,
      annualRate: 3.0,
      startDate: '2026-06-01',
      periodValue: 5,
      periodUnit: '年',
      endDate: '2031-06-01',
      maturityAmount: 115000,
      status: 'holding',
      note: '',
      createdAt: '2026-06-01T00:00:00.000Z',
    },
  ]

  it('builds and validates backup payload with automatic status recalculation', () => {
    const payload = buildBackupPayload(sampleAccounts, sampleProducts)
    expect(payload.app).toBe(BACKUP_APP)
    expect(payload.version).toBe(BACKUP_VERSION)

    const parsed = parseAndValidateBackup(JSON.stringify(payload))
    expect(parsed.summary).toEqual({ accountCount: 1, productCount: 2 })
    expect(parsed.products[0].status).toBe('matured')
    expect(parsed.products[1].status).toBe('holding')
  })

  it('rejects malformed JSON or broken foreign keys', () => {
    expect(() => parseAndValidateBackup('')).toThrow('备份内容为空')
    expect(() => parseAndValidateBackup('{bad json')).toThrow('JSON 格式无效')
    expect(() => parseAndValidateBackup(JSON.stringify({ accounts: [] }))).toThrow('缺少')

    const brokenRef = buildBackupPayload(sampleAccounts, [
      { ...sampleProducts[0], accountId: 999 },
    ])
    expect(() => parseAndValidateBackup(JSON.stringify(brokenRef))).toThrow('不存在')

    const badPrincipal = buildBackupPayload(sampleAccounts, [
      { ...sampleProducts[0], principal: -100 },
    ])
    expect(() => parseAndValidateBackup(JSON.stringify(badPrincipal))).toThrow('本金无效')
  })
})
