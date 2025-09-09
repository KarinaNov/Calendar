<script setup>
import { onMounted } from 'vue'
import { useScheduleStore } from './store/store.js'
import WeeklySchedule from './components/WeeklySchedule.vue'

const store = useScheduleStore()
onMounted(() => store.fetch())

const onSave = (json) => store.save(json)
</script>

<template>
  <div class="page">
    <div v-if="store.loading" class="loading">
      <div class="spinner" role="status" aria-live="polite" aria-label="Loading"></div>
      <div class="loading-text">Loading…</div>
    </div>

    <WeeklySchedule
      v-else
      v-model="store.schedule"
      :saving="store.saving"
      @save="onSave"
    />
  </div>
</template>