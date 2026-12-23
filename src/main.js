import { createApp } from 'vue'
import { createPinia } from 'pinia'
import 'vant/es/toast/style'
import 'vant/es/dialog/style'
import { initFontSize } from './utils/settings'
import { initSystemTheme } from './utils/theme'
import App from './App.vue'
import router from './router'
import './style.css'

initFontSize()
initSystemTheme()

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.mount('#app')
