<template>
  <LivePage badge="Teacher Directory" title="Our Teachers">
    <div class="panel">
      <div v-if="isLoading" class="status-message">Loading teachers...</div>
      <div v-else-if="error" class="alert error">{{ error }}</div>
      <div v-else-if="teacherList.length === 0" class="status-message">No teachers published yet.</div>

      <div v-else class="teacher-grid">
        <div v-for="(teacher, index) in teacherList" :key="teacher.id || index" class="teacher-card">
          <img :src="photoOf(teacher)" :alt="teacher.name" class="teacher-photo" loading="lazy" @error="onPhotoError" />
          <div class="teacher-info">
            <h3>{{ teacher.name || '-' }}</h3>
            <div class="designation">{{ teacher.designation || '' }}</div>
            <div v-if="teacher.subject || teacher.department" class="muted">
              <i class="fas fa-book"></i> {{ teacher.subject || teacher.department }}
            </div>
            <div v-if="teacher.email" class="muted email">
              <i class="fas fa-envelope"></i> {{ teacher.email }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </LivePage>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import LivePage from '@/components/LivePage.vue'
import { useWebsiteStore } from '@/stores/websiteStore'
import { useTeacherPhotoUrl, useDefaultAvatarUrl } from '@/composables/useImageUrl'

const websiteStore = useWebsiteStore()
const isLoading = ref(true)
const error = ref(null)
const teacherList = computed(() => websiteStore.teacherList || [])

const photoOf = (teacher) => useTeacherPhotoUrl(teacher.photo) || useDefaultAvatarUrl()

const onPhotoError = (event) => {
  if (event.target.src !== useDefaultAvatarUrl()) event.target.src = useDefaultAvatarUrl()
}

onMounted(async () => {
  await websiteStore.fetchTeacherList()
  error.value = websiteStore.teacherList.length ? null : websiteStore.error
  isLoading.value = false
})
</script>

<style scoped>
.teacher-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 18px;
}

.teacher-card {
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  overflow: hidden;
  background: white;
}

.teacher-photo {
  width: 100%;
  height: 230px;
  object-fit: cover;
  background: #f1f5f9;
  display: block;
}

.teacher-info {
  padding: 14px 16px;
}

.teacher-info h3 {
  margin: 0 0 4px;
  font-size: 16px;
  color: #0f172a;
}

.designation {
  font-weight: 600;
  color: #2563eb;
  margin-bottom: 8px;
  text-transform: capitalize;
}

.teacher-info .muted {
  margin-top: 4px;
  text-transform: capitalize;
}

.teacher-info .email {
  text-transform: none;
  word-break: break-all;
}
</style>
