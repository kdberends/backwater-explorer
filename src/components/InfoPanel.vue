<script setup lang="ts">
import { computed } from 'vue'
import { useStorage } from '@vueuse/core'
import { Marked } from 'marked'
import markedKatex from 'marked-katex-extension'
import 'katex/dist/katex.min.css'
import backgroundText from '../content/background.md?raw'

const marked = new Marked(markedKatex({ throwOnError: false }))

const html = computed(() => marked.parse(backgroundText) as string)

/* Remember whether the panel was open */
const isOpen = useStorage('steady-flow-info-open', false)
</script>

<template>
  <div class="collapse collapse-arrow bg-base-200 shadow-md">
    <input id="info-toggle" v-model="isOpen" type="checkbox" aria-label="Toggle model information" />
    <div class="collapse-title font-semibold">ℹ️ About this model</div>
    <div class="collapse-content">
      <!-- Content is static, local markdown -->
      <article class="markdown" v-html="html"></article>
    </div>
  </div>
</template>

<style scoped>
.markdown :deep(h1) { font-size: 1.5rem; font-weight: 700; margin: 0.5rem 0; }
.markdown :deep(h2) { font-size: 1.15rem; font-weight: 600; margin: 1rem 0 0.4rem; }
.markdown :deep(p) { margin: 0.5rem 0; line-height: 1.6; }
.markdown :deep(ul) { list-style: disc; padding-left: 1.5rem; margin: 0.5rem 0; }
.markdown :deep(.katex-display) { overflow-x: auto; overflow-y: hidden; padding: 0.25rem 0; }
</style>
