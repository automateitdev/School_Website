<template>
  <LivePage badge="Academic" title="Exam Routine">
    <div class="panel">
      <ClassYearPicker v-model:year="academicYearId" v-model:class-id="classId" :busy="loading" @search="load()" />
    </div>

    <div class="panel">
      <div v-if="loading" class="status-message">Loading...</div>
      <div v-else-if="error" class="alert error">{{ error }}</div>
      <template v-else-if="data">
        <template v-if="data.exams?.length">
          <div class="filters exam-filter">
            <div class="form-row">
              <label for="routine-exam">Exam</label>
              <select id="routine-exam" v-model="examId" @change="load(examId)">
                <option v-for="exam in data.exams" :key="exam.exam_id" :value="exam.exam_id">{{ exam.exam_name }}</option>
              </select>
            </div>
          </div>

          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Day</th>
                  <th>Time</th>
                  <th>Subject</th>
                  <th>Room</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, i) in data.routine" :key="i">
                  <td>{{ formatDate(row.date) }}</td>
                  <td>{{ row.day }}</td>
                  <td>{{ row.start_time }}<template v-if="row.end_time"> - {{ row.end_time }}</template></td>
                  <td>
                    {{ row.subject }} <span v-if="row.subject_code" class="muted">({{ row.subject_code }})</span>
                    <span v-if="row.status === 'Rescheduled'" class="rescheduled">Rescheduled</span>
                    <div v-if="row.instruction" class="muted">{{ row.instruction }}</div>
                  </td>
                  <td>{{ row.room_no ?? '-' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
        <div v-else class="alert">No exam routine published for this class.</div>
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
const examId = ref(null)
const data = ref(null)
const loading = ref(false)
const error = ref(null)

// Without an exam the backend returns the class's first exam with a routine.
async function load(exam = null) {
  error.value = null
  loading.value = true
  try {
    const res = await axios.get('exam-routine', {
      params: { academic_year_id: academicYearId.value, class_id: classId.value, exam_id: exam || undefined }
    })
    data.value = res.data
    examId.value = res.data.exam_id
  } catch (err) {
    data.value = null
    error.value = err.response?.data?.message ?? 'Could not load the exam routine.'
  } finally {
    loading.value = false
  }
}

function formatDate(date) {
  return new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}
</script>

<style scoped>
.exam-filter {
  margin-bottom: 16px;
  max-width: 360px;
}

.rescheduled {
  margin-left: 6px;
  padding: 2px 8px;
  border-radius: 999px;
  background: #fef3c7;
  color: #92400e;
  font-size: 12px;
}
</style>
