import { describe, it, expect } from 'vitest'
import { compareVersions, formatFileSize, parseReleasePayload } from '../src/utils/updater'

describe('updater', () => {
  it('compares semantic versions with or without v prefix', () => {
    expect(compareVersions('v1.9', '1.8')).toBe(1)
    expect(compareVersions('1.10', '1.9')).toBe(1)
    expect(compareVersions('v1.8.1', '1.8')).toBe(1)
    expect(compareVersions('v1.9.0', '1.9')).toBe(0)
    expect(compareVersions('1.8', 'v1.9')).toBe(-1)
  })

  it('parses GitHub release payload and extracts APK asset', () => {
    const parsed = parseReleasePayload({
      tag_name: 'v1.9',
      name: 'v1.9',
      body: '更新说明内容',
      html_url: 'https://github.com/wotaoyansudu/finance-manager/releases/tag/v1.9',
      assets: [
        { name: 'notes.txt', browser_download_url: 'https://example.com/notes.txt', size: 100 },
        {
          name: 'FinanceManager-v1.9-release.apk',
          browser_download_url: 'https://example.com/FinanceManager-v1.9-release.apk',
          size: 3600000,
        },
      ],
    })
    expect(parsed.version).toBe('1.9')
    expect(parsed.apkName).toBe('FinanceManager-v1.9-release.apk')
    expect(parsed.apkUrl).toBe('https://example.com/FinanceManager-v1.9-release.apk')
    expect(parsed.apkSize).toBe(3600000)
  })

  it('formats file sizes cleanly', () => {
    expect(formatFileSize(3670016)).toBe('3.50 MB')
    expect(formatFileSize(512000)).toBe('500 KB')
    expect(formatFileSize(0)).toBe('')
  })
})
