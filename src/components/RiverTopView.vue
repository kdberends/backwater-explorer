<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { useRafFn } from '@vueuse/core'
import { useSteadyFlow } from '../composables/useSteadyFlow'

const { parameters, getSurfaceSpeed } = useSteadyFlow()

const riverLength = 10000 // m, same as in protoSteadyFlowApp
const viewHeight = 900 // m, wider than maximum river width + widening

const interventionLeft = computed(() => Math.min(parameters.interventionStart, parameters.interventionEnd))
const interventionRight = computed(() => Math.max(parameters.interventionStart, parameters.interventionEnd))
const interventionWidth = computed(() => interventionRight.value - interventionLeft.value)

function bankY(width: number, side: 'left' | 'right') {
  const half = width / 2
  return side === 'left' ? viewHeight / 2 - half : viewHeight / 2 + half
}

/* River outline: straight banks, widened symmetrically over the intervention */
const riverPoints = computed(() => {
  const w = parameters.width
  const wi = parameters.width + parameters.interventionWidening
  const x0 = interventionLeft.value
  const x1 = interventionRight.value
  const points = [
    [0, bankY(w, 'left')], [x0, bankY(w, 'left')], [x0, bankY(wi, 'left')],
    [x1, bankY(wi, 'left')], [x1, bankY(w, 'left')], [riverLength, bankY(w, 'left')],
    [riverLength, bankY(w, 'right')], [x1, bankY(w, 'right')], [x1, bankY(wi, 'right')],
    [x0, bankY(wi, 'right')], [x0, bankY(w, 'right')], [0, bankY(w, 'right')],
  ]
  return points.map(([x, y]) => `${x},${y}`).join(' ')
})

const interventionTop = computed(() => bankY(parameters.width + parameters.interventionWidening, 'left'))
const interventionHeight = computed(() => parameters.width + parameters.interventionWidening)

/* ---------------- Particles ---------------- */
interface Particle {
  x: number // m along the river
  r: number // relative lateral position: -1 (left bank) .. 1 (right bank)
}

const particleCount = 250

function riverWidthAt(x: number) {
  const inside = x > interventionLeft.value && x < interventionRight.value
  return inside ? parameters.width + parameters.interventionWidening : parameters.width
}

/* Lateral velocity profile: maximum in the middle, almost zero at the banks */
function lateralProfile(r: number) {
  return Math.max(0.02, 1 - r * r)
}

/* Centreline speed equals the surface speed of the side view */
function velocityAt(p: Particle) {
  return getSurfaceSpeed(p.x) * lateralProfile(p.r)
}

function randomParticle(x = Math.random() * riverLength): Particle {
  return { x, r: Math.random() * 2 - 1 }
}

const particles = shallowRef<Particle[]>(Array.from({ length: particleCount }, () => randomParticle()))

function moveParticles(dt: number) {
  particles.value = particles.value.map((p) => {
    const newX = p.x + velocityAt(p) * dt
    return newX > riverLength ? randomParticle(0) : { ...p, x: newX }
  })
}

function particleY(p: Particle) {
  return viewHeight / 2 + p.r * (riverWidthAt(p.x) / 2) * 0.95
}

useRafFn(({ delta }) => moveParticles(Math.min(delta, 100) / 1000))
</script>

<template>
  <div class="card bg-base-200 shadow-md">
    <div class="card-body p-4">
      <h2 class="card-title">Top view</h2>
      <svg
        class="w-full h-32 bg-base-300 rounded"
        :viewBox="`0 0 ${riverLength} ${viewHeight}`"
        preserveAspectRatio="none"
      >
        <!-- River -->
        <polygon :points="riverPoints" class="fill-info/60" />

        <!-- Particles: zero-length round-capped lines stay round despite non-uniform scaling -->
        <line
          v-for="(p, i) in particles" :key="i"
          :x1="p.x" :x2="p.x" :y1="particleY(p)" :y2="particleY(p)"
          class="stroke-base-content" stroke-opacity="0.6" stroke-width="2.5" stroke-linecap="round"
          vector-effect="non-scaling-stroke"
        />

        <!-- Intervention area -->
        <rect :x="interventionLeft" :y="interventionTop" :width="interventionWidth" :height="interventionHeight" class="fill-warning/30" />
        <line
          v-for="x in [parameters.interventionStart, parameters.interventionEnd]" :key="x"
          :x1="x" :x2="x" y1="0" :y2="viewHeight"
          class="stroke-warning" stroke-width="2" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"
        />
      </svg>
      <div class="flex justify-between text-xs opacity-60">
        <span>Upstream</span>
        <span>River width: {{ parameters.width }} m · at intervention: {{ parameters.width + parameters.interventionWidening }} m</span>
        <span>Downstream</span>
      </div>
    </div>
  </div>
</template>
