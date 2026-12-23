<template>
  <div id="app">
    <router-view />
    <van-tabbar v-if="!route.meta.hideTabbar" v-model="active" route :fixed="true" :border="true" safe-area-inset-bottom>
      <van-tabbar-item to="/">
        <template #icon>
          <svg class="tab-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 10.5 12 3l9 7.5" />
            <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
            <path d="M9.5 21v-6h5v6" />
          </svg>
        </template>
        概览
      </van-tabbar-item>
      <van-tabbar-item to="/product">
        <template #icon>
          <svg class="tab-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="5" width="18" height="14" rx="2.5" />
            <path d="M3 10h18" />
            <path d="M7 15h4" />
          </svg>
        </template>
        产品
      </van-tabbar-item>
      <van-tabbar-item to="/chart">
        <template #icon>
          <svg class="tab-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 12A9 9 0 1 1 12 3v9z" />
            <path d="M15.5 3.7A9 9 0 0 1 20.3 8.5H15.5z" />
          </svg>
        </template>
        图表
      </van-tabbar-item>
      <van-tabbar-item to="/account">
        <template #icon>
          <svg class="tab-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 10h18L12 4 3 10Z" />
            <path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8" />
            <path d="M3 20h18" />
          </svg>
        </template>
        账户
      </van-tabbar-item>
      <van-tabbar-item to="/settings">
        <template #icon>
          <svg class="tab-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
          </svg>
        </template>
        设置
      </van-tabbar-item>
    </van-tabbar>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showConfirmDialog, showToast } from 'vant'
import { useProductStore } from './stores/product'
import { createBackHandler } from './utils/backHandler'
import {
  isNativePlatform,
  hasPromptedNotification,
  markNotificationPrompted,
  checkNotificationPermission,
  requestNotificationPermission,
  setNotificationEnabled,
  ensureNotificationChannel,
  rescheduleAllReminders,
} from './utils/notifications'

const active = ref(0)
const route = useRoute()
const router = useRouter()
const productStore = useProductStore()

const handleAndroidBack = createBackHandler({
  getRoute: () => route,
  router,
  notify: msg => showToast(msg),
})

function onAndroidBackEvent() {
  handleAndroidBack()
}

onMounted(async () => {
  window.addEventListener('androidBackButton', onAndroidBackEvent)
  if (!isNativePlatform()) return

  const perm = await checkNotificationPermission()
  if (perm === 'granted') {
    await ensureNotificationChannel()
    return
  }

  if (hasPromptedNotification()) return
  markNotificationPrompted()

  try {
    await showConfirmDialog({
      title: '开启到期提醒',
      message: '授予「日历」权限后，理财到期前及到期当天会自动写入手机系统日历并准时发送通知，即使退出软件或清理后台也不漏提醒。',
      confirmButtonText: '开启提醒',
      cancelButtonText: '暂不开启',
    })
  } catch {
    setNotificationEnabled(false)
    return
  }

  const granted = await requestNotificationPermission()
  if (granted) {
    setNotificationEnabled(true)
    await productStore.ensureInitialized()
    await rescheduleAllReminders(productStore.products)
    showToast('已开启系统日历到期提醒')
  } else {
    setNotificationEnabled(false)
    showToast('未获得日历权限，可随时在「设置」中重新开启')
  }
})

onUnmounted(() => {
  window.removeEventListener('androidBackButton', onAndroidBackEvent)
})
</script>

<style>
#app {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: var(--bg);
  background-image: radial-gradient(var(--dot-pattern) 0.7px, transparent 0.7px);
  background-size: 12px 12px;
}
.page {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding-bottom: calc(52px + env(safe-area-inset-bottom));
}
.page.is-subpage {
  padding-bottom: env(safe-area-inset-bottom);
}
.content {
  flex: 1;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}
.tab-svg {
  width: 21px;
  height: 21px;
  display: block;
}
.van-tabbar {
  border-top: 1px solid var(--border);
  backdrop-filter: blur(12px);
}
</style>
