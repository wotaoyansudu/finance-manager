import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { StatusBar, Style } from '@capacitor/status-bar'
import App from './App.vue'
import router from './router'
import 'vant/lib/index.css'
import './style.css'

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.mount('#app')

StatusBar.setOverlaysWebView({ overlay: false })
StatusBar.setBackgroundColor({ color: '#ffffff' })
StatusBar.setStyle({ style: Style.Light })
