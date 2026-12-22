const FONT_SIZE_STORAGE_KEY = 'finance_manager_font_size'

export const FONT_SIZE_OPTIONS = [
  { key: 'small', label: '小', scale: 0.9, desc: '更紧凑，同屏展示更多信息' },
  { key: 'normal', label: '标准', scale: 1, desc: '默认推荐字号' },
  { key: 'large', label: '大', scale: 1.12, desc: '阅读更轻松' },
  { key: 'xlarge', label: '超大', scale: 1.24, desc: '长辈友好，清晰醒目' },
]

export function getFontOption(key) {
  return FONT_SIZE_OPTIONS.find(o => o.key === key) || FONT_SIZE_OPTIONS[1]
}

export function loadFontSizeKey() {
  try {
    const saved = localStorage.getItem(FONT_SIZE_STORAGE_KEY)
    return getFontOption(saved).key
  } catch {
    return 'normal'
  }
}

export function saveAndApplyFontSize(key) {
  const option = getFontOption(key)
  try {
    localStorage.setItem(FONT_SIZE_STORAGE_KEY, option.key)
  } catch {}
  applyFontScale(option.scale)
  return option
}

export function applyFontScale(scale) {
  const safeScale = Number.isFinite(Number(scale)) && Number(scale) > 0 ? Number(scale) : 1
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.style.setProperty('--font-scale', String(safeScale))
  }
}

export function initFontSize() {
  const key = loadFontSizeKey()
  const option = getFontOption(key)
  applyFontScale(option.scale)
  return option
}
