<template>
  <div class="result-page">
    <div class="page-header no-print">
      <div class="header-content">
        <div class="header-badge">Internal Result</div>
        <h1>Exam Result</h1>
      </div>
    </div>

    <div class="page-body">
      <form class="panel search-panel no-print" @submit.prevent="search">
        <div class="form-row">
          <label for="result-year">Academic Year</label>
          <select id="result-year" v-model="academicYearId" required @change="loadExams">
            <option value="">Select Academic Year</option>
            <option v-for="year in years" :key="year.id" :value="year.id">{{ year.year_name }}</option>
          </select>
        </div>
        <div class="form-row">
          <label for="result-type">Exam Type</label>
          <select id="result-type" v-model="examType" required @change="loadExams">
            <option v-for="type in EXAM_TYPES" :key="type.value" :value="type.value">{{ type.label }}</option>
          </select>
        </div>
        <div class="form-row">
          <label for="result-exam">Exam</label>
          <select id="result-exam" v-model="examKey" required :disabled="!exams.length">
            <option value="">{{ examsLoading ? 'Loading...' : (exams.length || !academicYearId ? 'Select Exam' : 'No published result') }}</option>
            <option v-for="exam in exams" :key="exam.exam_key" :value="exam.exam_key">{{ exam.exam_name }}</option>
          </select>
        </div>
        <div class="form-row">
          <label for="result-student">Student ID</label>
          <input id="result-student" v-model.trim="studentId" required maxlength="50" placeholder="Student ID" />
        </div>
        <button type="submit" class="btn primary" :disabled="searching">
          <i class="fas fa-magnifying-glass"></i> {{ searching ? 'Searching...' : 'Search' }}
        </button>
      </form>

      <div v-if="message" class="alert">{{ message }}</div>

      <div v-if="result?.result.transcript" ref="marksheetEl" class="marksheet transcript-sheet">
        <div class="print-row no-print">
          <button type="button" class="btn secondary" @click="print"><i class="fas fa-print"></i> Print</button>
        </div>
        <CombinedTranscript v-if="isCombined" :transcript="result.result.transcript" :student="result.student" :exam-name="result.exam.exam_name" />
        <ResultTranscript v-else :transcript="result.result.transcript" :student="result.student" :exam-name="result.exam.exam_name" />
      </div>

      <div v-else-if="result" ref="marksheetEl" class="marksheet panel">
        <div class="marksheet-head">
          <div>
            <h2>{{ getUser?.institute_name }}</h2>
            <div>{{ result.exam.exam_name }} - {{ yearName }}</div>
          </div>
          <button type="button" class="btn secondary no-print" @click="print"><i class="fas fa-print"></i> Print</button>
        </div>

        <div class="student-info">
          <table>
            <tbody>
              <tr><th>Name</th><td>{{ result.student.name }}</td><th>Student ID</th><td>{{ result.student.student_id }}</td></tr>
              <tr><th>Class</th><td class="capitalize">{{ result.student.class }}</td><th>Roll</th><td>{{ result.student.roll }}</td></tr>
              <tr>
                <th>Shift / Section</th><td class="capitalize">{{ result.student.shift }} / {{ result.student.section }}</td>
                <th>Group</th><td class="capitalize">{{ result.student.group ?? '-' }}</td>
              </tr>
            </tbody>
          </table>
          <img v-if="result.student.photo" :src="result.student.photo" alt="Student Photo" class="student-photo" />
        </div>

        <div class="table-scroll">
          <table class="marks-table">
            <thead>
              <tr>
                <th>Subject</th>
                <th>Full Mark</th>
                <th>Obtained</th>
                <th v-if="hasHighest">Highest</th>
                <th>Grade</th>
                <th>Grade Point</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(subject, i) in result.result.subjects" :key="i">
                <td class="subject">
                  {{ subject.subject_name }}
                  <small v-if="subject.is_optional" class="muted">(Optional)</small>
                  <small v-if="subject.attendance === 'absent'" class="badge">Absent</small>
                </td>
                <td>{{ number(subject.full_mark) }}</td>
                <td>{{ number(subject.obtained_mark) }}</td>
                <td v-if="hasHighest">{{ number(subject.highest_mark) }}</td>
                <!-- A combined subject's papers share one grade, shown once across them. -->
                <template v-if="!subject.combined_name || subject.combined_rows">
                  <td :rowspan="subject.combined_rows || 1">{{ subject.grade ?? '-' }}</td>
                  <td :rowspan="subject.combined_rows || 1">{{ subject.grade_point ?? '-' }}</td>
                </template>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="summary" v-if="result.result.gpa != null || result.result.total_mark != null">
          <div><span>Total Mark</span><b>{{ number(result.result.total_mark) }}</b></div>
          <div><span>GPA</span><b>{{ result.result.gpa ?? '-' }}</b></div>
          <div><span>Grade</span><b>{{ result.result.letter_grade ?? '-' }}</b></div>
          <div>
            <span>Result</span>
            <b :class="result.result.result_status === 'Fail' ? 'fail' : 'pass'">{{ result.result.result_status ?? '-' }}</b>
          </div>
        </div>

        <div class="summary" v-if="result.result.merit">
          <div><span>Class Position</span><b>{{ result.result.merit.class ?? '-' }}</b></div>
          <div><span>Shift Position</span><b>{{ result.result.merit.shift ?? '-' }}</b></div>
          <div><span>Section Position</span><b>{{ result.result.merit.section ?? '-' }}</b></div>
          <div><span>Group Position</span><b>{{ result.result.merit.group ?? '-' }}</b></div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import axios from '@/plugins/axios.js'
import { useWebsiteStore } from '@/stores/websiteStore'
import ResultTranscript from '@/components/ResultTranscript.vue'
import CombinedTranscript from '@/components/CombinedTranscript.vue'

const EXAM_TYPES = [
  { value: 'class_test', label: 'Class Test' },
  { value: 'semester', label: 'Semester Exam' },
  { value: 'combined', label: 'Combined Result' }
]

const websiteStore = useWebsiteStore()
const getUser = computed(() => websiteStore.getUser)

const academicYearId = ref('')
const examType = ref('semester')
const examKey = ref('')
const studentId = ref('')
const exams = ref([])
const examsLoading = ref(false)
const searching = ref(false)
const result = ref(null)
const message = ref(null)

const years = computed(() => websiteStore.classInfo?.academicYear ?? [])
const yearName = computed(() => years.value.find((year) => year.id == academicYearId.value)?.year_name ?? '')
const hasHighest = computed(() => result.value?.result.subjects.some((subject) => subject.highest_mark != null))

// Always refresh: the persisted copy may belong to another institute.
onMounted(() => websiteStore.fetchClassInfo())

// Switching year or exam type quickly must not let an older, slower answer win.
let examsRequest = 0

// Only exams with a published result are listed.
async function loadExams() {
  const request = ++examsRequest
  exams.value = []
  examKey.value = ''
  result.value = null
  message.value = null
  if (!academicYearId.value) return

  examsLoading.value = true
  try {
    const res = await axios.get('result-exams', {
      params: { academic_year_id: academicYearId.value, exam_type: examType.value }
    })
    if (request === examsRequest) exams.value = res.data.exams ?? []
  } catch (err) {
    if (request === examsRequest) message.value = err.response?.data?.message ?? 'Could not load exams.'
  } finally {
    if (request === examsRequest) examsLoading.value = false
  }
}

async function search() {
  result.value = null
  message.value = null
  searching.value = true
  try {
    const res = await axios.get('result', {
      params: {
        academic_year_id: academicYearId.value,
        exam_type: examType.value,
        exam_key: examKey.value,
        student_id: studentId.value
      }
    })
    if (res.data.found) {
      result.value = res.data
    } else {
      message.value = res.data.message
    }
  } catch (err) {
    message.value = err.response?.status === 429
      ? 'Too many searches. Please wait a minute and try again.'
      : err.response?.data?.message ?? 'Could not load the result.'
  } finally {
    searching.value = false
  }
}

function number(value) {
  if (value == null || value === '') return '-'
  const n = Number(value)
  return Number.isNaN(n) ? value : Number.isInteger(n) ? n : n.toFixed(2)
}

const marksheetEl = ref(null)
// The combined mark sheet is a landscape page, as in the institute portal.
const isCombined = computed(() => result.value?.exam?.exam_type === 'combined')

// Prints a copy of the marksheet alone, on one A4 page.
function print() {
  if (!marksheetEl.value || !result.value) return

  const printRoot = document.createElement('div')
  printRoot.className = 'result-print-root'
  printRoot.setAttribute('aria-hidden', 'true')
  printRoot.innerHTML = marksheetEl.value.outerHTML

  const printStyle = document.createElement('style')
  printStyle.textContent = `
    .result-print-root { display: none; }
    @page { size: A4 ${isCombined.value ? 'landscape' : 'portrait'}; margin: ${isCombined.value ? '6mm' : '10mm'}; }
    @media print {
      body.result-printing { margin: 0 !important; padding: 0 !important; background: #fff !important; }
      body.result-printing > *:not(.result-print-root) { display: none !important; }
      body.result-printing > .result-print-root { display: block !important; }
      body.result-printing .result-print-root .no-print { display: none !important; }
      body.result-printing .result-print-root .marksheet { border: none !important; box-shadow: none !important; padding: 0 !important; }
      body.result-printing .result-print-root th {
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
    }
  `

  let cleanupTimer
  const cleanup = () => {
    clearTimeout(cleanupTimer)
    window.removeEventListener('afterprint', cleanup)
    document.body.classList.remove('result-printing')
    printRoot.remove()
    printStyle.remove()
  }

  document.head.appendChild(printStyle)
  document.body.appendChild(printRoot)
  document.body.classList.add('result-printing')
  window.addEventListener('afterprint', cleanup, { once: true })
  cleanupTimer = setTimeout(cleanup, 60000)
  window.print()
}
</script>

<style scoped>
.result-page {
  min-height: 100vh;
  background: #f8fafc;
  font-family: Inter, system-ui, sans-serif;
}

.page-header {
  background: linear-gradient(135deg, #0f172a 0%, #2563eb 100%);
  color: white;
  padding: 60px 20px;
  text-align: center;
}

.header-content {
  max-width: 900px;
  margin: 0 auto;
}

.header-badge {
  display: inline-flex;
  padding: 8px 18px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.18);
  margin-bottom: 18px;
  font-size: 13px;
  letter-spacing: .04em;
  text-transform: uppercase;
}

.page-header h1 {
  margin: 0;
  font-size: 3rem;
}

.page-body {
  max-width: 1100px;
  margin: -40px auto 40px;
  padding: 0 20px 40px;
}

.panel {
  background: white;
  border-radius: 20px;
  padding: 24px;
  box-shadow: 0 18px 50px rgba(15, 23, 42, 0.08);
}

.search-panel {
  display: grid;
  grid-template-columns: repeat(4, 1fr) auto;
  gap: 14px;
  align-items: end;
  margin-bottom: 20px;
}

.form-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-row label {
  font-size: 14px;
  font-weight: 600;
  color: #334155;
}

.form-row select,
.form-row input {
  padding: 10px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  font-size: 14px;
  background: white;
  color: #0f172a;
}

.btn {
  border: none;
  border-radius: 999px;
  padding: 11px 22px;
  font-weight: 700;
  cursor: pointer;
}

.btn.primary {
  background: #2563eb;
  color: white;
}

.btn.secondary {
  background: #e2e8f0;
  color: #0f172a;
  padding: 8px 18px;
}

.btn:disabled {
  opacity: .6;
  cursor: default;
}

.alert {
  margin-bottom: 20px;
  color: #1e3a8a;
  background: #dbeafe;
  padding: 14px 18px;
  border-radius: 12px;
}

.print-row {
  text-align: right;
  margin-bottom: 10px;
}

.marksheet-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 14px;
  margin-bottom: 14px;
}

.marksheet-head h2 {
  margin: 0 0 4px;
  font-size: 20px;
}

.student-info {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 14px;
}

.student-info th {
  text-align: left;
  padding: 4px 12px 4px 0;
}

.student-info td {
  padding: 4px 24px 4px 0;
}

.student-photo {
  width: 100px;
  border: 1px solid #ccc;
}

.capitalize {
  text-transform: capitalize;
}

.table-scroll {
  width: 100%;
  overflow-x: auto;
}

.marks-table {
  width: 100%;
  border-collapse: collapse;
}

.marks-table th,
.marks-table td {
  border: 1px solid #dee2e6;
  padding: 8px 10px;
  text-align: center;
  vertical-align: middle;
}

.marks-table td.subject {
  text-align: left;
}

.marks-table th {
  background: #f1f6e8;
  color: #358a47;
}

.muted {
  color: #6c757d;
}

.badge {
  margin-left: 4px;
  padding: 2px 6px;
  border-radius: 4px;
  background: #dc3545;
  color: white;
}

.summary {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  border-top: 1px solid #dee2e6;
  padding: 8px 0;
  text-align: center;
}

.summary span {
  display: block;
  font-size: 13px;
  color: #6c757d;
}

.summary .pass {
  color: #198754;
}

.summary .fail {
  color: #dc3545;
}

@media (max-width: 900px) {
  .search-panel {
    grid-template-columns: 1fr 1fr;
  }
}

@media (max-width: 640px) {
  .page-header {
    padding: 44px 16px;
  }

  .page-header h1 {
    font-size: 2.2rem;
  }

  .page-body {
    margin-top: -28px;
    padding: 0 14px 28px;
  }

  .panel {
    padding: 18px;
    border-radius: 16px;
  }

  .search-panel,
  .summary {
    grid-template-columns: 1fr 1fr;
  }

  .student-info {
    flex-direction: column-reverse;
  }
}
</style>
