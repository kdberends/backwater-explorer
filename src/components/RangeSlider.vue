<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import { useElementBounding, useEventListener } from '@vueuse/core'

const props = defineProps<{
  min: number
  max: number
  step: number
  minGap?: number
}>()

const start = defineModel<number>('start', { required: true })
const end = defineModel<number>('end', { required: true })

const track = useTemplateRef<HTMLDivElement>('track')
const { left, width } = useElementBounding(track)
const dragging = ref<'start' | 'end' | null>(null)

const gap = computed(() => props.minGap ?? props.step)

function toPercent(value: number) {
  return ((value - props.min) / (props.max - props.min)) * 100
}

function snap(value: number) {
  const snapped = Math.round((value - props.min) / props.step) * props.step + props.min
  return Math.min(props.max, Math.max(props.min, snapped))
}

/* Set a handle, never letting it pass the other one */
function setHandle(handle: 'start' | 'end', value: number) {
  if (handle === 'start') start.value = Math.min(snap(value), end.value - gap.value)
  else end.value = Math.max(snap(value), start.value + gap.value)
}

function valueFromPointer(clientX: number) {
  const fraction = (clientX - left.value) / width.value
  return props.min + fraction * (props.max - props.min)
}

function startDrag(handle: 'start' | 'end', event: PointerEvent) {
  dragging.value = handle
  event.preventDefault()
}

/* Clicking the track moves the nearest handle */
function onTrackPointerDown(event: PointerEvent) {
  const value = valueFromPointer(event.clientX)
  const nearest = Math.abs(value - start.value) <= Math.abs(value - end.value) ? 'start' : 'end'
  setHandle(nearest, value)
  startDrag(nearest, event)
}

useEventListener(window, 'pointermove', (event: PointerEvent) => {
  if (dragging.value) setHandle(dragging.value, valueFromPointer(event.clientX))
})
useEventListener(window, 'pointerup', () => { dragging.value = null })

function onKey(handle: 'start' | 'end', event: KeyboardEvent) {
  const current = handle === 'start' ? start.value : end.value
  if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') setHandle(handle, current - props.step)
  else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') setHandle(handle, current + props.step)
  else return
  event.preventDefault()
}
</script>

<template>
  <div ref="track" class="relative h-5 cursor-pointer select-none touch-none" @pointerdown="onTrackPointerDown">
    <!-- Track -->
    <div class="absolute top-1/2 -translate-y-1/2 h-1.5 w-full rounded-full bg-base-content/15"></div>
    <!-- Selected range -->
    <div
      class="absolute top-1/2 -translate-y-1/2 h-1.5 rounded-full bg-warning"
      :style="{ left: toPercent(start) + '%', width: toPercent(end) - toPercent(start) + '%' }"
    ></div>
    <!-- Handles -->
    <div
      v-for="handle in (['start', 'end'] as const)" :key="handle"
      role="slider" tabindex="0"
      :aria-label="`Intervention ${handle}`"
      :aria-valuemin="min" :aria-valuemax="max"
      :aria-valuenow="handle === 'start' ? start : end"
      class="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 size-4 rounded-full bg-base-100 border-2 border-warning shadow cursor-grab focus:outline-none focus:ring-2 focus:ring-warning/50"
      :class="{ 'cursor-grabbing scale-110': dragging === handle }"
      :style="{ left: toPercent(handle === 'start' ? start : end) + '%' }"
      @pointerdown.stop="startDrag(handle, $event)"
      @keydown="onKey(handle, $event)"
    ></div>
  </div>
</template>
