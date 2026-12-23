import { Capacitor } from '@capacitor/core'
import { StatusBar, Style } from '@capacitor/status-bar'

const LIGHT_BG = '#F6F2EA'
const DARK_BG = '#121815'

const listeners = new Set()
let currentDark = false

export function isDarkMode() {
  return currentDark
}

export function onThemeChange(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function applyTheme(isDark) {
  currentDark = Boolean(isDark)

  if (typeof document !== 'undefined') {
    const root = document.documentElement
    root.classList.toggle('dark', currentDark)
    root.classList.toggle('van-theme-dark', currentDark)
    root.style.colorScheme = currentDark ? 'dark' : 'light'

    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) {
      meta.setAttribute('content', currentDark ? DARK_BG : LIGHT_BG)
    }
  }

  if (Capacitor.isNativePlatform()) {
    Promise.allSettled([
      StatusBar.setOverlaysWebView({ overlay: false }),
      StatusBar.setBackgroundColor({ color: currentDark ? DARK_BG : LIGHT_BG }),
      StatusBar.setStyle({ style: currentDark ? Style.Dark : Style.Light }),
    ])
  }

  listeners.forEach(fn => {
    try {
      fn(currentDark)
    } catch {}
  })
}

export function initSystemTheme() {
  if (typeof window === 'undefined') return
  const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null
  applyTheme(Boolean(mq?.matches))

  if (mq) {
    const onMediaChange = (e) => applyTheme(Boolean(e.matches))
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onMediaChange)
    } else if (typeof mq.addListener === 'function') {
      mq.addListener(onMediaChange)
    }
  }

  window.addEventListener('systemThemeChange', (e) => {
    if (typeof e?.detail?.dark === 'boolean') {
      applyTheme(e.detail.dark)
    } else if (mq) {
      applyTheme(Boolean(mq.matches))
    }
  })
}
