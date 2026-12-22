import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { Capacitor } from '@capacitor/core'
import { StatusBar, Style } from '@capacitor/status-bar'
import 'vant/es/toast/style'
import 'vant/es/dialog/style'
import { initFontSize } from './utils/settings'
import App from './App.vue'
import router from './router'
import './style.css'

initFontSize()

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.mount('#app')

if (Capacitor.isNativePlatform()) {
  Promise.allSettled([
    StatusBar.setOverlaysWebView({ overlay: false }),
    StatusBar.setBackgroundColor({ color: '#F6F2EA' }),
    StatusBar.setStyle({ style: Style.Light }),
  ])
}
