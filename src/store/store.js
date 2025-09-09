import { defineStore } from 'pinia'
import { loadSchedule, saveSchedule } from '@/api/scheduleApi.js'

const empty = () => ({ mo:[], tu:[], we:[], th:[], fr:[], sa:[], su:[] })

export const useScheduleStore = defineStore('schedule', {
  state: () => ({
    schedule: empty(),
    id: null,
    loading: false,
    saving: false,
    error: null,
    _saveTimer: null,
    saveDebounceMs: 500,
  }),
  actions: {
    async fetch() {
      try {
        this.loading = true
        const { id, data } = await loadSchedule()
        this.id = id
        this.schedule = data
        this.error = null
      } catch (e) {
        this.error = e?.message || 'Load failed'
        this.schedule = empty()
      } finally {
        this.loading = false
      }
    },
    setSchedule(json) {
      this.schedule = json
    },
    queueSave() {
      clearTimeout(this._saveTimer)
      this._saveTimer = setTimeout(() => this.save(this.schedule), this.saveDebounceMs)
    },
    async save(json) {
      try {
        this.saving = true
        const { id, data } = await saveSchedule(this.id, json)
        this.id = id
        this.schedule = data
        this.error = null
      } catch (e) {
        this.error = e?.message || 'Save failed'
        throw e
      } finally {
        this.saving = false
      }
    },
    clear() {
      this.schedule = empty()
    },
  },
})