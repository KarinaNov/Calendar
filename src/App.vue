<script setup>
import { onMounted } from 'vue'
import { useScheduleStore } from './store/store.js'
import WeeklySchedule from './components/WeeklySchedule.vue'

const store = useScheduleStore()
onMounted(() => store.fetch())

const onSave = (json) => store.save(json)
</script>

<template>
  <p v-if="store.loading">Loading…</p>
  <WeeklySchedule
    v-else
    v-model="store.schedule"
    :saving="store.saving"
    @save="onSave"
  />
</template>