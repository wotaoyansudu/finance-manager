import { Capacitor, registerPlugin } from '@capacitor/core'

export const GITHUB_OWNER = 'wotaoyansudu'
export const GITHUB_REPO = 'finance-manager'
export const GITHUB_RELEASES_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases`
export const GITHUB_LATEST_API = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`
export const FALLBACK_APP_VERSION = '2.0'

const AppSettings = registerPlugin('AppSettings')

export function normalizeVersion(v) {
  return String(v || '').trim().replace(/^v/i, '')
}

/**
 * 语义化版本号比较：a > b 返回 1，a < b 返回 -1，相等返回 0
 */
export function compareVersions(a, b) {
  const partsA = normalizeVersion(a).split('.').map(n => parseInt(n, 10) || 0)
  const partsB = normalizeVersion(b).split('.').map(n => parseInt(n, 10) || 0)
  const len = Math.max(partsA.length, partsB.length)
  for (let i = 0; i < len; i++) {
    const numA = partsA[i] || 0
    const numB = partsB[i] || 0
    if (numA > numB) return 1
    if (numA < numB) return -1
  }
  return 0
}

export function formatFileSize(bytes) {
  const size = Number(bytes)
  if (!Number.isFinite(size) || size <= 0) return ''
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(0)} KB`
  return `${(size / (1024 * 1024)).toFixed(2)} MB`
}

export function parseReleasePayload(data) {
  if (!data || typeof data !== 'object' || !data.tag_name) {
    throw new Error('GitHub Release 数据格式异常')
  }
  const assets = Array.isArray(data.assets) ? data.assets : []
  const apkAsset = assets.find(a => typeof a?.name === 'string' && a.name.toLowerCase().endsWith('.apk'))
  const version = normalizeVersion(data.tag_name)
  return {
    tagName: data.tag_name,
    version,
    name: data.name || data.tag_name,
    notes: String(data.body || '').trim(),
    publishedAt: data.published_at || '',
    releaseUrl: data.html_url || GITHUB_RELEASES_URL,
    apkUrl: apkAsset?.browser_download_url || '',
    apkName: apkAsset?.name || `FinanceManager-v${version}-release.apk`,
    apkSize: apkAsset?.size || 0,
  }
}

export async function getCurrentAppVersion() {
  if (!Capacitor.isNativePlatform()) {
    return FALLBACK_APP_VERSION
  }
  try {
    const info = await AppSettings.getAppVersion()
    return normalizeVersion(info?.versionName) || FALLBACK_APP_VERSION
  } catch {
    return FALLBACK_APP_VERSION
  }
}

export async function checkLatestRelease(timeoutMs = 12000) {
  const currentVersion = await getCurrentAppVersion()
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const resp = await fetch(GITHUB_LATEST_API, {
      method: 'GET',
      headers: {
        Accept: 'application/vnd.github+json',
      },
      signal: controller.signal,
    })
    if (resp.status === 404) {
      throw new Error('未找到公开发布版本')
    }
    if (resp.status === 403) {
      throw new Error('GitHub 接口访问频繁，请稍后重试')
    }
    if (!resp.ok) {
      throw new Error(`检查更新失败 (HTTP ${resp.status})`)
    }
    const data = await resp.json()
    const latest = parseReleasePayload(data)
    const hasUpdate = compareVersions(latest.version, currentVersion) > 0
    return {
      hasUpdate,
      currentVersion,
      latest,
    }
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error('连接 GitHub 超时，请检查网络后重试')
    }
    throw err
  } finally {
    clearTimeout(timer)
  }
}

export async function downloadAndInstallUpdate(apkUrl, fileName, onProgress) {
  if (!Capacitor.isNativePlatform()) {
    window.open(apkUrl || GITHUB_RELEASES_URL, '_blank', 'noopener')
    return { status: 'browser' }
  }
  let handle = null
  try {
    if (typeof onProgress === 'function') {
      handle = await AppSettings.addListener('updateDownloadProgress', (event) => {
        onProgress(event)
      })
    }
    return await AppSettings.downloadAndInstallApk({
      url: apkUrl,
      fileName: fileName || 'FinanceManager-update.apk',
    })
  } finally {
    if (handle && typeof handle.remove === 'function') {
      await handle.remove()
    }
  }
}

export async function openReleasePage(url = GITHUB_RELEASES_URL) {
  if (!Capacitor.isNativePlatform()) {
    window.open(url, '_blank', 'noopener')
    return
  }
  await AppSettings.openExternalUrl({ url })
}
