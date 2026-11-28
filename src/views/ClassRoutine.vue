<template>
  <LivePage badge="Academic" title="Class Routine">
    <div class="panel">
      <ClassYearPicker v-model:year="academicYearId" v-model:class-id="classId" :busy="loading" @search="load" />
    </div>

    <div class="panel">
      <div v-if="loading" class="status-message">Loading...</div>
      <div v-else-if="error" class="alert error">{{ error }}</div>
      <template v-else-if="routine">
        <div v-if="routine.periods?.length" class="table-scroll">
          <table class="data-table routine-table">
            <thead>
              <tr>
                <th>Period</th>
                <th v-for="day in routine.days" :key="day">{{ day }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="period in routine.periods" :key="period.period">
                <th>
                  <span class="capitalize">{{ period.period }}</span>
                  <div v-if="period.time" class="muted">{{ period.time }}</div>
                </th>
                <td v-for="day in routine.days" :key="day">
                  <div v-for="(slot, i) in period.slots[day]" :key="i" class="slot">
                    <b>{{ slot.subject }}</b>
                    <div class="capitalize">{{ slot.teacher }}</div>
                    <div v-if="slot.time && slot.time !== period.time" class="muted">{{ slot.time }}</div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-else class="alert">No routine published for this class.</div>
      </template>
      <div v-else class="status-message">Select an academic year and class, then search.</div>
    </div>
  </LivePage>
</template>

<script setup>
import { ref } from 'vue'
import axios from '@/plugins/axios.js'
import LivePage from '@/components/LivePage.vue'
import ClassYearPicker from '@/components/ClassYearPicker.vue'

const academicYearId = ref('')
const classId = ref('')
const routine = ref(null)
const loading = ref(false)
const error = ref(null)

async function load() {
  routine.value = null
  error.value = null
  loading.value = true
  try {
    const res = await axios.get('class-routine', {
      params: { academic_year_id: academicYearId.value, class_id: classId.value }
    })
    routine.value = res.data
  } catch (err) {
    error.value = err.response?.data?.message ?? 'Could not load the routine.'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.routine-table th,
.routine-table td {
  border: 1px solid #e2e8f0;
  vertical-align: top;
}

.routine-table td {
  min-width: 130px;
}

.capitalize {
  text-transform: capitalize;
}

.slot + .slot {
  border-top: 1px dashed #cbd5e1;
  margin-top: 6px;
  padding-top: 6px;
}
</style>
