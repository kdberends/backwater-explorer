import { reactive, shallowRef, watch } from 'vue'
import { useDebounceFn } from '@vueuse/core'
import { protoSteadyFlowApp } from '../lib/protoSteadyFlowApp'

export interface FlowParameters {
  discharge: number
  downstreamDepth: number
  width: number
  slope: number
  friction: number
  interventionStart: number
  interventionEnd: number
  interventionDepth: number
  interventionWidening: number
}

export const defaultParameters: FlowParameters = {
  discharge: 2000,
  downstreamDepth: 4,
  width: 200,
  slope: 0.0005,
  friction: 0.04,
  interventionStart: 5000,
  interventionEnd: 6000,
  interventionDepth: 0,
  interventionWidening: 0,
}

/* Shared state, so controls and chart talk to the same model */
const chart = shallowRef<any>(null)
const parameters = reactive<FlowParameters>({ ...defaultParameters })
const archiveCount = shallowRef(0)

function createChart(canvasSelector: string) {
  const instance: any = {}
  protoSteadyFlowApp.apply(instance)
  instance.setCanvas(canvasSelector)
  instance.init()
  chart.value = instance
}

function destroyChart() {
  chart.value?.destroy()
  chart.value = null
}

function resizeChart() {
  chart.value?.resize()
}

function applyParameters() {
  const c = chart.value
  if (!c) return
  // Each change* method calls redraw; only the last one needs to.
  // We set all values via change* and accept a few extra redraws for simplicity.
  c.changeDischarge(parameters.discharge)
  c.changeBoundary(parameters.downstreamDepth)
  c.changeWidth(parameters.width)
  c.changeSlope(parameters.slope)
  c.changeFriction(parameters.friction)
  c.changeInterventionExtent([parameters.interventionStart, parameters.interventionEnd])
  c.changeInterventionDepth(parameters.interventionDepth)
  c.changeInterventionWidening(parameters.interventionWidening)
}

const applyParametersDebounced = useDebounceFn(applyParameters, 150)
watch(parameters, () => applyParametersDebounced(), { deep: true })

function resetParameters() {
  Object.assign(parameters, defaultParameters)
}

function saveLine() {
  chart.value?.saveLineToArchive()
  chart.value?.drawLatestFromArchive()
  archiveCount.value = chart.value?.getArchiveLength() ?? 0
}

function clearSavedLines() {
  chart.value?.emptyArchive()
  chart.value?.removeEffect()
  archiveCount.value = 0
}

function showEffect() {
  if (archiveCount.value < 2) return
  chart.value?.drawEffect(archiveCount.value - 1, 0)
}

function hideEffect() {
  chart.value?.removeEffect()
}

function setFlowVisible(visible: boolean) {
  if (visible) chart.value?.showFlow()
  else chart.value?.hideFlow()
}

/*
 * Animation speed (m/s on screen) of the side-view particles at the water surface.
 * Mirrors drawParticles(): per 500 ms step a particle moves 0.5 * uz * 200 m,
 * with uz = get_velocity_at_h(1, 1, depth) and particles capped 0.2 m below the surface.
 */
function getSurfaceSpeed(x: number) {
  const c = chart.value
  const data = c?.getData() ?? []
  if (!data.length) return 0
  const index = Math.min(data.length - 1, Math.max(0, Math.floor(x / (10000 / data.length))))
  const depthBelowSurface = Math.max(0.1, data[index].h - 0.2)
  const uz = c.get_velocity_at_h(1, 1, depthBelowSurface)
  return uz * 200
}

export function useSteadyFlow() {
  return {
    parameters,
    archiveCount,
    createChart,
    destroyChart,
    resizeChart,
    resetParameters,
    saveLine,
    clearSavedLines,
    showEffect,
    hideEffect,
    setFlowVisible,
    getSurfaceSpeed,
  }
}
