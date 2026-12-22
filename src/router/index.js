import { createRouter, createWebHashHistory } from 'vue-router'

const routes = [
  { path: '/', name: 'Home', component: () => import('../views/Home.vue') },
  { path: '/account', name: 'Account', component: () => import('../views/Account.vue') },
  { path: '/product', name: 'Product', component: () => import('../views/Product.vue') },
  { path: '/chart', name: 'Chart', component: () => import('../views/Chart.vue') },
  { path: '/settings', name: 'Settings', component: () => import('../views/Settings.vue') },
  { path: '/settings/notifications', name: 'NotificationSettings', component: () => import('../views/settings/NotificationSettings.vue'), meta: { hideTabbar: true } },
  { path: '/settings/font', name: 'FontSettings', component: () => import('../views/settings/FontSettings.vue'), meta: { hideTabbar: true } },
  { path: '/settings/backup', name: 'BackupSettings', component: () => import('../views/settings/BackupSettings.vue'), meta: { hideTabbar: true } },
  { path: '/calculator', name: 'Calculator', component: () => import('../views/Calculator.vue'), meta: { hideTabbar: true } },
]

export default createRouter({
  history: createWebHashHistory(),
  routes,
})
