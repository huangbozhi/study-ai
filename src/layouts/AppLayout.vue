<script setup lang="ts">
import NavMenu from '@/components/layout/NavMenu.vue'
import TopHeader from '@/components/layout/TopHeader.vue'
</script>

<template>
  <div class="app-layout">
    <TopHeader />
    <div class="app-layout__main">
      <NavMenu />
      <main class="app-layout__content">
        <router-view v-slot="{ Component }">
          <keep-alive :include="['HomeView', 'ConfigView']">
            <component :is="Component" />
          </keep-alive>
        </router-view>
      </main>
    </div>
  </div>
</template>
