<script setup lang="ts">
import { onMounted, onBeforeUnmount, useTemplateRef } from 'vue'
import { useResizeObserver, useDebounceFn, useElementSize } from '@vueuse/core'
import { useSteadyFlow } from '../composables/useSteadyFlow'

const { parameters, createChart, destroyChart, resizeChart } = useSteadyFlow()
const container = useTemplateRef<HTMLDivElement>('container')
const canvas = useTemplateRef<SVGSVGElement>('canvas')
const { width: canvasWidth } = useElementSize(canvas)

const debouncedResize = useDebounceFn(resizeChart, 200)
useResizeObserver(container, () => debouncedResize())

const riverLength = 10000 // m, same as in protoSteadyFlowApp
const chartOffset = 10 // px, the chart group is translated by 10px

/* Convert a river position (m) to a pixel position, matching the chart's xScale */
function toPixelX(x: number) {
  return chartOffset + (x / riverLength) * canvasWidth.value
}

onMounted(() => createChart('#steady-flow-canvas'))
onBeforeUnmount(() => destroyChart())
</script>

<template>
  <div ref="container" class="card bg-base-200 shadow-md">
    <div class="card-body p-4">
      <h2 class="card-title">Side view</h2>
      <div class="relative">
        <svg id="steady-flow-canvas" ref="canvas" class="w-full h-[420px]"></svg>
        <!-- Intervention markers, drawn on top of the chart -->
        <svg class="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
          <line
            v-for="x in [parameters.interventionStart, parameters.interventionEnd]" :key="x"
            :x1="toPixelX(x)" :x2="toPixelX(x)" y1="0" y2="100%"
            class="stroke-warning" stroke-width="2" stroke-dasharray="6 4"
          />
        </svg>
      </div>
      <div class="flex justify-between text-xs opacity-60">
        <span>Upstream (x = 0 m)</span>
        <span>Downstream (x = 10 000 m)</span>
      </div>
    </div>
  </div>
</template>
