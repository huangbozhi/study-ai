<script setup lang="ts">
import { markRaw, shallowRef, triggerRef } from 'vue'
import {
  ChatDotRound,
  ChatLineRound,
  Connection,
  Collection,
  InfoFilled,
  SetUp,
  UserFilled,
  Setting,
  Tools,
  ArrowRight,
} from '@element-plus/icons-vue'
import { menuGroups } from '@/router/index'

// 预注册图标组件映射表
const iconMap: Record<string, any> = /* @__PURE__ */ {
  ChatDotRound,
  ChatLineRound,
  Connection,
  Collection,
  InfoFilled,
  SetUp,
  UserFilled,
  Setting,
  Tools,
}

// 预处理菜单数据（一次性计算，永不更新）
const staticMenuGroups = /* @__PURE__ */ markRaw(
  menuGroups.map((group) => ({
    ...group,
    iconComp: iconMap[group.icon] || InfoFilled,
    children: /* @__PURE__ */ group.children.map((child) => ({
      ...child,
      iconComp: iconMap[child.icon] || InfoFilled,
    })),
  })),
)

// 展开 ID 集合（用 Set 优化查找，shallowRef 避免深度响应）
const expandedIds = /* @__PURE__ */ shallowRef(new Set(['chat']))

// 判断是否展开（直接读 Set）
function isExpanded(id: string): boolean {
  return expandedIds.value.has(id)
}

// 切换展开（直接操作 Set，手动触发更新）
function toggleGroup(id: string) {
  const set = expandedIds.value
  if (set.has(id)) {
    set.delete(id)
  } else {
    set.add(id)
  }
  triggerRef(expandedIds)
}
</script>

<template>
  <nav class="nav-menu">
    <ul class="nav-menu__list">
      <li v-for="group in staticMenuGroups" :key="group.id" class="nav-menu__group">
        <!-- 分组标题 -->
        <div
          class="nav-menu__group-header"
          :class="{ 'nav-menu__group-header--active': $route.path.startsWith('/' + group.id) }"
          @click="toggleGroup(group.id)"
        >
          <div class="nav-menu__group-header-left">
            <el-icon :size="18">
              <component :is="group.iconComp" />
            </el-icon>
            <span>{{ group.title }}</span>
          </div>
          <el-icon
            :size="14"
            class="nav-menu__group-arrow"
            :class="{ 'nav-menu__group-arrow--expanded': isExpanded(group.id) }"
          >
            <ArrowRight />
          </el-icon>
        </div>

        <!-- 子菜单：v-show 零动画，瞬间切换 -->
        <ul
          v-show="isExpanded(group.id)"
          class="nav-menu__sublist"
        >
          <li v-for="item in group.children" :key="item.path">
            <router-link
              :to="item.path"
              class="nav-menu__item"
              :class="{ 'nav-menu__item--active': $route.path === item.path }"
            >
              <el-icon :size="16">
                <component :is="item.iconComp" />
              </el-icon>
              <span>{{ item.title }}</span>
            </router-link>
          </li>
        </ul>
      </li>
    </ul>

    <div class="nav-menu__footer">
      <span>Vue3 + TS</span>
      <span>AI 全栈 v0.3</span>
    </div>
  </nav>
</template>
