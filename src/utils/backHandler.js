import { Capacitor, registerPlugin } from '@capacitor/core'

const AppSettings = registerPlugin('AppSettings')

const EXIT_DOUBLE_PRESS_MS = 2000

function isElementVisible(el) {
  if (!el || typeof window === 'undefined') return false
  const style = window.getComputedStyle(el)
  if (!style || style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
    return false
  }
  return el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0
}

/**
 * 若当前存在打开的 Vant Dialog 或 Popup，优先关闭最顶层弹窗并返回 true
 */
export function dismissTopOverlay() {
  if (typeof document === 'undefined') return false

  const dialogs = Array.from(document.querySelectorAll('.van-dialog')).filter(isElementVisible)
  if (dialogs.length > 0) {
    const topDialog = dialogs[dialogs.length - 1]
    const cancelBtn = topDialog.querySelector('.van-dialog__cancel')
    if (cancelBtn) {
      cancelBtn.click()
      return true
    }
    const confirmBtn = topDialog.querySelector('.van-dialog__confirm')
    if (confirmBtn) {
      confirmBtn.click()
      return true
    }
  }

  const overlays = Array.from(document.querySelectorAll('.van-overlay')).filter(isElementVisible)
  if (overlays.length > 0) {
    overlays.sort((a, b) => {
      const za = parseInt(window.getComputedStyle(a).zIndex, 10) || 0
      const zb = parseInt(window.getComputedStyle(b).zIndex, 10) || 0
      return zb - za
    })
    overlays[0].click()
    return true
  }

  return false
}

export async function exitNativeApp() {
  if (!Capacitor.isNativePlatform()) return
  try {
    await AppSettings.exitApp()
  } catch {}
}

/**
 * 创建分层返回处理器：
 * 1. 关闭最顶层弹窗/对话框
 * 2. 二级页面返回上一页（或设置页）
 * 3. 非首页 Tab 返回「概览」首页
 * 4. 首页 2 秒内连按两次退出应用
 */
export function createBackHandler({ getRoute, router, notify, exitApp = exitNativeApp, dismissOverlay = dismissTopOverlay }) {
  let lastHomeBackAt = 0

  return function handleBack(now = Date.now()) {
    if (dismissOverlay()) {
      return 'dismissed_overlay'
    }

    const route = getRoute()
    if (route?.meta?.hideTabbar) {
      if (typeof window !== 'undefined' && window.history.length > 1) {
        router.back()
      } else {
        router.replace('/settings')
      }
      return 'subpage_back'
    }

    if (route?.path && route.path !== '/') {
      router.replace('/')
      return 'tab_home'
    }

    if (lastHomeBackAt > 0 && now - lastHomeBackAt < EXIT_DOUBLE_PRESS_MS) {
      lastHomeBackAt = 0
      exitApp()
      return 'exit_app'
    }

    lastHomeBackAt = now
    notify('再按一次退出应用')
    return 'exit_prompt'
  }
}
