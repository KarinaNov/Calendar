<template>
  <div class="schedule-component">
    <h3 class="schedule-title">Set schedule</h3>

    <div class="schedule-container">
      <div class="schedule-grid">
        <div class="time-header">
          <div class="day-code-header"></div>
          <div class="all-day-header">
            <span>All day</span>
          </div>
          <div v-for="hour in timeSlots" :key="hour" class="time-slot">
            {{ hour }}
          </div>
        </div>

        <div v-for="day in days" :key="day.key" class="day-row">
          <div class="day-label">
            <span class="day-text">{{ day.label }}</span>
          </div>

          <button
            type="button"
            class="all-day-cell"
            :class="{ selected: isAllDaySelected(day.key) }"
            :aria-pressed="isAllDaySelected(day.key)"
            @click="toggleAllDay(day.key)"
            title="Включить/выключить весь день"
          >
            <span v-if="isAllDaySelected(day.key)" class="checkmark">✓</span>
          </button>

          <div
            v-for="h in 24"
            :key="day.key + '-' + (h - 1)"
            class="hour-slot"
            :class="{ selected: isHourSelected(day.key, h - 1) }"
            @mousedown="startSelection($event, day.key, h - 1)"
            @mouseenter="continueSelection(day.key, h - 1)"
            @mouseup="endSelection"
            @click="toggleHour(day.key, h - 1)"
          />
        </div>
      </div>
    </div>

    <div class="buttons">
      <button class="btn btn-clear" @click="clearSchedule">Clear</button>
      <button
        class="btn btn-save"
        @click="emitSave"
        :disabled="saving"
        :aria-busy="saving"
      >
        {{ saving ? 'Saving...' : 'Save Changes' }}
    </button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from "vue";

// Props: parent owns data (v-model), and passes saving state for the button
const props = defineProps({
  modelValue: { type: Object, required: true }, // { mo:[], tu:[], we:[], th:[], fr:[], sa:[], su:[] }
  saving: { type: Boolean, default: false }
});

const emit = defineEmits(["update:modelValue", "change", "save"]);

const days = [
  { key: "mo", label: "MO" },
  { key: "tu", label: "TU" },
  { key: "we", label: "WE" },
  { key: "th", label: "TH" },
  { key: "fr", label: "FR" },
  { key: "sa", label: "SA" },
  { key: "su", label: "SU" },
];
const timeSlots = ["00:00","03:00","06:00","09:00","12:00","15:00","18:00","21:00"];

// Drag state: temp copy while dragging
const working = ref(null);
const isSelecting = ref(false);
const dragMode = ref(null); // 'paint' | 'erase'
const startDay = ref("");
const startHour = ref(-1);

// Helpers
const clone = (o) => JSON.parse(JSON.stringify(o));
const currentJson = () => working.value ?? props.modelValue;

// Is full hour selected? Is full day selected?
function isHourSelected(dayKey, hour) {
  const list = currentJson()[dayKey] || [];
  const mStart = hour * 60;
  const mEnd = mStart + 59;
  return list.some(({ bt, et }) => bt <= mStart && et >= mEnd);
}
function isAllDaySelected(dayKey) {
  const list = currentJson()[dayKey] || [];
  return list.length === 1 && list[0].bt === 0 && list[0].et === 1439;
}

// Add one hour (merge neighbors); remove one hour (split if needed)
function addHour(list, hour) {
  const bt = hour * 60, et = bt + 59;
  const next = [...list, { bt, et }].sort((a, b) => a.bt - b.bt);
  const merged = [];
  for (const cur of next) {
    const last = merged[merged.length - 1];
    if (!last) merged.push({ ...cur });
    else if (cur.bt <= last.et + 1) last.et = Math.max(last.et, cur.et);
    else merged.push({ ...cur });
  }
  return merged;
}
function removeHour(list, hour) {
  const btH = hour * 60, etH = btH + 59;
  const out = [];
  for (const { bt, et } of list) {
    if (et < btH || bt > etH) { out.push({ bt, et }); continue; }
    if (bt < btH) out.push({ bt, et: btH - 1 });
    if (et > etH) out.push({ bt: etH + 1, et });
  }
  return out;
}
function setHour(next, dayKey, hour, makeOn) {
  const list = next[dayKey] ?? [];
  next[dayKey] = makeOn ? addHour(list, hour) : removeHour(list, hour);
}

// Emit new value (for v-model) and a 'change' event
function pushChange(next) {
  emit("update:modelValue", next);
  emit("change", next);
}

// Toggle full day 0..1439
function toggleAllDay(dayKey) {
  const next = clone(currentJson());
  next[dayKey] = isAllDaySelected(dayKey) ? [] : [{ bt: 0, et: 1439 }];
  pushChange(next);
}

// Click on hour: if ALL DAY, replace with that hour; else always turn hour ON
function toggleHour(dayKey, hour) {
  if (isSelecting.value) return;
  const next = clone(currentJson());
  if (isAllDaySelected(dayKey)) {
    next[dayKey] = [{ bt: hour * 60, et: hour * 60 + 59 }];
  } else {
    setHour(next, dayKey, hour, true);
  }
  pushChange(next);
}

// Drag start / move / end
function startSelection(e, dayKey, hour) {
  e.preventDefault();
  isSelecting.value = true;
  startDay.value = dayKey;
  startHour.value = hour;

  if (isAllDaySelected(dayKey)) {
    dragMode.value = "paint";
    working.value = clone(props.modelValue);
    working.value[dayKey] = [];
    setHour(working.value, dayKey, hour, true);
    return;
  }

  dragMode.value = isHourSelected(dayKey, hour) ? "erase" : "paint";
  working.value = clone(props.modelValue);
  setHour(working.value, dayKey, hour, dragMode.value === "paint");
}
function continueSelection(dayKey, hour) {
  if (!isSelecting.value || dayKey !== startDay.value) return;
  const from = Math.min(startHour.value, hour);
  const to = Math.max(startHour.value, hour);
  for (let h = from; h <= to; h++) {
    setHour(working.value, dayKey, h, dragMode.value === "paint");
  }
}
function endSelection() {
  if (!isSelecting.value) return;
  isSelecting.value = false;
  dragMode.value = null;
  const next = working.value;
  working.value = null;
  pushChange(next);
  startDay.value = "";
  startHour.value = -1;
}

// Clear all days
function clearSchedule() {
  const next = { mo: [], tu: [], we: [], th: [], fr: [], sa: [], su: [] };
  pushChange(next);
}

// Ask parent to save
function emitSave() {
  emit("save", currentJson());
}

// Finish drag if mouseup outside
function onWinUp() { endSelection(); }
onMounted(() => window.addEventListener("mouseup", onWinUp));
onBeforeUnmount(() => window.removeEventListener("mouseup", onWinUp));
</script>