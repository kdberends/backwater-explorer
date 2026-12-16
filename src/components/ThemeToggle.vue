<script setup lang="ts">
import { useTheme } from '../composables/useTheme'

const { isDark, toggleTheme } = useTheme()
</script>

<template>
  <button class="btn btn-ghost btn-circle" :aria-label="isDark ? 'Switch to light' : 'Switch to dark'" @click="toggleTheme">
    <span class="text-xl">{{ isDark ? '☀️' : '🌙' }}</span>
  </button>
</template>
