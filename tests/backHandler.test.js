import { describe, it, expect, vi } from 'vitest'
import { createBackHandler } from '../src/utils/backHandler'

describe('backHandler', () => {
  it('dismisses open overlay before navigating', () => {
    const router = { back: vi.fn(), replace: vi.fn() }
    const notify = vi.fn()
    const exitApp = vi.fn()
    const handler = createBackHandler({
      getRoute: () => ({ path: '/product', meta: {} }),
      router,
      notify,
      exitApp,
      dismissOverlay: () => true,
    })

    expect(handler(1000)).toBe('dismissed_overlay')
    expect(router.back).not.toHaveBeenCalled()
    expect(router.replace).not.toHaveBeenCalled()
    expect(exitApp).not.toHaveBeenCalled()
  })

  it('navigates back from subpages without exiting', () => {
    const router = { back: vi.fn(), replace: vi.fn() }
    const handler = createBackHandler({
      getRoute: () => ({ path: '/settings/notifications', meta: { hideTabbar: true } }),
      router,
      notify: vi.fn(),
      exitApp: vi.fn(),
      dismissOverlay: () => false,
    })

    expect(handler(1000)).toBe('subpage_back')
    expect(router.replace).toHaveBeenCalledWith('/settings')
  })

  it('returns to home tab from non-home top-level tabs', () => {
    const router = { back: vi.fn(), replace: vi.fn() }
    const handler = createBackHandler({
      getRoute: () => ({ path: '/settings', meta: {} }),
      router,
      notify: vi.fn(),
      exitApp: vi.fn(),
      dismissOverlay: () => false,
    })

    expect(handler(1000)).toBe('tab_home')
    expect(router.replace).toHaveBeenCalledWith('/')
  })

  it('requires double back press within 2 seconds on home tab to exit', () => {
    const notify = vi.fn()
    const exitApp = vi.fn()
    const handler = createBackHandler({
      getRoute: () => ({ path: '/', meta: {} }),
      router: { back: vi.fn(), replace: vi.fn() },
      notify,
      exitApp,
      dismissOverlay: () => false,
    })

    expect(handler(1000)).toBe('exit_prompt')
    expect(notify).toHaveBeenCalledWith('再按一次退出应用')
    expect(exitApp).not.toHaveBeenCalled()

    // 超过 2 秒后再次提示，不退出
    expect(handler(3500)).toBe('exit_prompt')
    expect(exitApp).not.toHaveBeenCalled()

    // 2 秒内连按第二次才退出
    expect(handler(4800)).toBe('exit_app')
    expect(exitApp).toHaveBeenCalledTimes(1)
  })
})
