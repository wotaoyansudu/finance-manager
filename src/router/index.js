import { createRouter, createWebHashHistory } from 'vue-router'

const routes = [
  { path: '/', name: 'Home', component: () => import('../views/Home.vue') },
  { path: '/account', name: 'Account', component: () => import('../views/Account.vue') },
  { path: '/product', name: 'Product', component: () => import('../views/Product.vue') },
  { path: '/chart', name: 'Chart', component: () => import('../views/Chart.vue') },
  { path: '/calculator', name: 'Calculator', component: () => import('../views/Calculator.vue') },
]

export default createRouter({
  history: createWebHashHistory(),
  routes,
})
