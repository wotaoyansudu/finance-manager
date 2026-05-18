<template>
  <div id="app">
    <router-view />
    <van-tabbar v-model="active" route :fixed="true" :border="true">
      <van-tabbar-item to="/">
        <template #icon>
          <span class="tab-emoji">📊</span>
        </template>
        概览
      </van-tabbar-item>
      <van-tabbar-item to="/product">
        <template #icon>
          <span class="tab-emoji">💰</span>
        </template>
        产品
      </van-tabbar-item>
      <van-tabbar-item to="/chart">
        <template #icon>
          <span class="tab-emoji">📈</span>
        </template>
        图表
      </van-tabbar-item>
      <van-tabbar-item to="/account">
        <template #icon>
          <span class="tab-emoji">🏦</span>
        </template>
        账户
      </van-tabbar-item>
      <van-tabbar-item to="/calculator">
        <template #icon>
          <span class="tab-emoji">🧮</span>
        </template>
        计算
      </van-tabbar-item>
    </van-tabbar>
  </div>
</template>

<script setup>
import { ref } from 'vue'
const active = ref(0)
</script>

<style>
#app {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #f7f8fa;
}
.page {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding-bottom: 50px;
}
.content {
  flex: 1;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}
.tab-emoji {
  font-size: 22px;
  line-height: 1;
}
</style>
