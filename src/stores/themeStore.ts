import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

export type ThemeColor = 'cyan' | 'purple' | 'green' | 'orange' | 'pink'

export interface ThemeConfig {
  primaryColor: ThemeColor
  isDark: boolean
}

const THEME_COLORS: Record<ThemeColor, { primary: string; secondary: string }> = {
  cyan: { primary: '#00d4ff', secondary: '#8b5cf6' },
  purple: { primary: '#8b5cf6', secondary: '#ec4899' },
  green: { primary: '#10b981', secondary: '#06b6d4' },
  orange: { primary: '#f59e0b', secondary: '#ef4444' },
  pink: { primary: '#ec4899', secondary: '#8b5cf6' },
}

export const useThemeStore = defineStore('theme', () => {
  // State
  const primaryColor = ref<ThemeColor>((localStorage.getItem('theme-color') as ThemeColor) || 'cyan')
  const isDark = ref(localStorage.getItem('theme-mode') !== 'light')

  // Apply theme on init
  applyTheme(primaryColor.value, isDark.value)

  // Watch for changes
  watch([primaryColor, isDark], ([color, dark]) => {
    applyTheme(color, dark)
    localStorage.setItem('theme-color', color)
    localStorage.setItem('theme-mode', dark ? 'dark' : 'light')
  })

  function applyTheme(color: ThemeColor, dark: boolean) {
    const colors = THEME_COLORS[color]
    const root = document.documentElement

    root.style.setProperty('--color-primary', colors.primary)
    root.style.setProperty('--color-secondary', colors.secondary)

    if (dark) {
      root.classList.add('dark-theme')
      root.classList.remove('light-theme')
    } else {
      root.classList.add('light-theme')
      root.classList.remove('dark-theme')
    }
  }

  function setPrimaryColor(color: ThemeColor) {
    primaryColor.value = color
  }

  function toggleDarkMode() {
    isDark.value = !isDark.value
  }

  function getThemeColors() {
    return THEME_COLORS
  }

  return {
    primaryColor,
    isDark,
    setPrimaryColor,
    toggleDarkMode,
    getThemeColors,
  }
})
