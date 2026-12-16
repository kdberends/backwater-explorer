import { computed } from 'vue'
import { useColorMode } from '@vueuse/core'

export function useTheme() {
  const mode = useColorMode({
    attribute: 'data-theme',
    modes: { light: 'light', dark: 'dark' },
    storageKey: 'steady-flow-theme',
  })

  const isDark = computed({
    get: () => mode.value === 'dark',
    set: (value: boolean) => { mode.value = value ? 'dark' : 'light' },
  })

  function toggleTheme() {
    isDark.value = !isDark.value
  }

  return { isDark, toggleTheme }
}
