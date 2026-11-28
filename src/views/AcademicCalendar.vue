<template>
  <LivePage badge="Academic" title="Academic Calendar">
    <div class="panel">
      <div class="filters">
        <div class="form-row">
          <label for="calendar-year">Academic Year</label>
          <select id="calendar-year" v-model="academicYearId" @change="load">
            <option value="">Select Academic Year</option>
            <option v-for="year in years" :key="year.id" :value="year.id">{{ year.year_name }}</option>
          </select>
        </div>
      </div>
    </div>

    <div class="panel">
      <div v-if="loading" class="status-message">Loading...</div>
      <div v-else-if="error" class="alert error">{{ error }}</div>
      <template v-else-if="calendar">
        <p v-if="calendar.weekly_holidays?.length" class="weekly">
          <b>Weekly holiday:</b>
          <span v-for="day in calendar.weekly_holidays" :key="day" class="holiday-badge">{{ day }}</span>
        </p>

        <div v-if="calendar.holidays?.length" class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Day</th>
                <th>Holiday</th>
                <th>Type</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="holiday in calendar.holidays" :key="holiday.date">
                <td>{{ formatDate(holiday.date) }}</td>
                <td>{{ holiday.day }}</td>
                <td>
                  {{ holiday.event_name }}
                  <div v-if="holiday.remarks" class="muted">{{ holiday.remarks }}</div>
                </td>
                <td>{{ holiday.type === 'public' ? 'Public holiday' : 'Institute holiday' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-else class="alert">No holidays published for this year.</div>
      </template>
      <div v-else class="status-message">Select an academic year.</div>
    </div>
  </LivePage>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import axios from '@/plugins/axios.js'
import LivePage from '@/components/LivePage.vue'
import { useWebsiteStore } from '@/stores/websiteStore'

const websiteStore = useWebsiteStore()
const academicYearId = ref('')
const calendar = ref(null)
const loading = ref(false)
const error = ref(null)

const years = computed(() => websiteStore.classInfo?.academicYear ?? [])

// Open on the current year when the institute has one.
onMounted(async () => {
  await websiteStore.fetchClassInfo()
  const current = years.value.find((year) => year.year_name == new Date().getFullYear())
  if (current) {
    academicYearId.value = current.id
    load()
  }
})

async function load() {
  calendar.value = null
  error.value = null
  if (!academicYearId.value) return

  loading.value = true
  try {
    const res = await axios.get('academic-calendar', { params: { academic_year_id: academicYearId.value } })
    calendar.value = res.data
  } catch (err) {
    error.value = err.response?.data?.message ?? 'Could not load the calendar.'
  } finally {
    loading.value = false
  }
}

function formatDate(date) {
  return new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}
</script>

<style scoped>
.weekly {
  margin: 0 0 16px;
}

.holiday-badge {
  display: inline-block;
  margin-left: 6px;
  padding: 3px 10px;
  border-radius: 999px;
  background: #2563eb;
  color: white;
  font-size: 13px;
}
</style>
