<script setup lang="ts">
import SteadyFlowChart from './components/SteadyFlowChart.vue'
import FlowControls from './components/FlowControls.vue'
import ThemeToggle from './components/ThemeToggle.vue'
import RiverTopView from './components/RiverTopView.vue'
import InfoPanel from './components/InfoPanel.vue'
</script>

<template>
  <div class="min-h-screen bg-base-100 text-base-content">
    <header class="navbar bg-base-200 shadow-sm px-4">
      <div class="flex-1">
        <span class="text-lg font-bold">Steady Flow App</span>
        <span class="ml-2 text-sm opacity-60">1D backwater curve</span>
      </div>
      <ThemeToggle />
    </header>

    <main class="grid gap-4 p-4 lg:grid-cols-[1fr_340px]">
      <div class="flex flex-col gap-4">
        <InfoPanel />
        <SteadyFlowChart />
        <RiverTopView />
      </div>
      <FlowControls />
    </main>
  </div>
</template>
