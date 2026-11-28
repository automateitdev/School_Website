<template>
  <LivePage badge="Student Directory" title="Student List">
    <div class="panel">
      <ClassYearPicker v-model:year="academicYearId" v-model:class-id="classId" :busy="searching" @search="search" />
    </div>

    <div class="panel">
      <div v-if="searching" class="status-message">Loading students...</div>
      <div v-else-if="error" class="alert error">{{ error }}</div>
      <div v-else-if="!searched" class="status-message">Select an academic year and class, then search.</div>
      <template v-else>
        <input v-model.trim="query" class="filter-input" placeholder="Filter by name, ID, class, shift or section" />

        <div v-if="filteredStudents.length === 0" class="status-message">No student found.</div>
        <div v-else class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>Photo</th>
                <th>ID</th>
                <th>Name</th>
                <th>Gender</th>
                <th>Religion</th>
                <th>Roll</th>
                <th>Group</th>
                <th>Class-Shift-Section</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="student in filteredStudents" :key="student.student_id">
                <td><img :src="photoOf(student)" :alt="student.name" class="student-photo" loading="lazy" @error="onPhotoError" /></td>
                <td>{{ student.student_id }}</td>
                <td>{{ student.name }}</td>
                <td>{{ student.gender || '-' }}</td>
                <td>{{ student.religion || '-' }}</td>
                <td>{{ student.roll ?? '-' }}</td>
                <td>{{ student.group || '-' }}</td>
                <td>{{ student.class }}-{{ student.shift }}-{{ student.section }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </div>
  </LivePage>
</template>

<script setup>
import { ref, computed } from 'vue'
import LivePage from '@/components/LivePage.vue'
import ClassYearPicker from '@/components/ClassYearPicker.vue'
import { useWebsiteStore } from '@/stores/websiteStore'
import { useStudentProfileUrl, useDefaultAvatarUrl } from '@/composables/useImageUrl'

const websiteStore = useWebsiteStore()
const academicYearId = ref('')
const classId = ref('')
const searching = ref(false)
const searched = ref(false)
const error = ref(null)
const query = ref('')

const students = computed(() => websiteStore.studentList || [])

const filteredStudents = computed(() => {
  const q = query.value.toLowerCase()
  if (!q) return students.value
  return students.value.filter((student) =>
    [student.name, student.student_id, student.class, student.shift, student.section]
      .some((field) => String(field ?? '').toLowerCase().includes(q))
  )
})

const photoOf = (student) => useStudentProfileUrl(student.student_id, student.image, student.source) || useDefaultAvatarUrl()

const onPhotoError = (event) => {
  if (event.target.src !== useDefaultAvatarUrl()) event.target.src = useDefaultAvatarUrl()
}

async function search() {
  searching.value = true
  error.value = null
  query.value = ''
  await websiteStore.fetchStudentList(academicYearId.value, classId.value)
  error.value = websiteStore.studentList.length ? null : websiteStore.error
  searched.value = true
  searching.value = false
}
</script>

<style scoped>
.filter-input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  font-size: 14px;
  margin-bottom: 14px;
  box-sizing: border-box;
}

.student-photo {
  width: 56px;
  height: 56px;
  object-fit: cover;
  border-radius: 10px;
  background: #f1f5f9;
}
</style>
