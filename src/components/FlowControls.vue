<script setup lang="ts">
import { ref, watch } from 'vue'
import { useSteadyFlow } from '../composables/useSteadyFlow'
import RangeSlider from './RangeSlider.vue'

const {
  parameters, archiveCount, resetParameters,
  saveLine, clearSavedLines, showEffect, hideEffect, setFlowVisible,
} = useSteadyFlow()

const flowVisible = ref(true)
const effectVisible = ref(false)

watch(flowVisible, (value) => setFlowVisible(value))
watch(effectVisible, (value) => (value ? showEffect() : hideEffect()))

const sliders = [
  { key: 'discharge', label: 'Discharge', unit: 'm³/s', min: 500, max: 5000, step: 50 },
  { key: 'downstreamDepth', label: 'Downstream depth', unit: 'm', min: 1, max: 8, step: 0.1 },
  { key: 'width', label: 'River width', unit: 'm', min: 50, max: 500, step: 10 },
  { key: 'slope', label: 'Bed slope', unit: '-', min: 0.0001, max: 0.001, step: 0.00005 },
  { key: 'friction', label: 'Manning friction', unit: 's/m^⅓', min: 0.015, max: 0.08, step: 0.001 },
  { key: 'interventionDepth', label: 'Intervention depth', unit: 'm', min: -3, max: 3, step: 0.1 },
  { key: 'interventionWidening', label: 'Intervention widening', unit: 'm', min: 0, max: 300, step: 10 },
] as const
</script>

<template>
  <div class="card bg-base-200 shadow-md">
    <div class="card-body p-4 gap-3">
      <h2 class="card-title">Parameters</h2>

      <label v-for="s in sliders" :key="s.key" class="flex flex-col gap-1">
        <span class="flex justify-between text-sm">
          <span>{{ s.label }}</span>
          <span class="font-mono">{{ parameters[s.key] }} {{ s.unit }}</span>
        </span>
        <input
          v-model.number="parameters[s.key]"
          type="range"
          class="range range-primary range-xs"
          :min="s.min" :max="s.max" :step="s.step"
        />
      </label>

      <div class="flex flex-col gap-1">
        <span class="flex justify-between text-sm">
          <span>Intervention extent</span>
          <span class="font-mono">{{ parameters.interventionStart }} – {{ parameters.interventionEnd }} m</span>
        </span>
        <RangeSlider
          v-model:start="parameters.interventionStart"
          v-model:end="parameters.interventionEnd"
          :min="0" :max="10000" :step="100"
        />
      </div>

      <div class="divider my-1"></div>

      <label class="label cursor-pointer justify-between">
        <span>Show flow</span>
        <input v-model="flowVisible" type="checkbox" class="toggle toggle-primary" />
      </label>
      <label class="label cursor-pointer justify-between">
        <span>Show effect (last vs first, ×10)</span>
        <input v-model="effectVisible" type="checkbox" class="toggle toggle-secondary" :disabled="archiveCount < 2" />
      </label>

      <div class="flex flex-wrap gap-2">
        <button class="btn btn-primary btn-sm" @click="saveLine">Save line ({{ archiveCount }})</button>
        <button class="btn btn-outline btn-sm" @click="clearSavedLines(); effectVisible = false">Clear lines</button>
        <button class="btn btn-ghost btn-sm" @click="resetParameters">Reset</button>
      </div>
    </div>
  </div>
</template>
