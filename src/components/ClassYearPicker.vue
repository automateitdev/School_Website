<template>
  <form class="filters" @submit.prevent="$emit('search')">
    <div class="form-row">
      <label for="picker-year">Academic Year</label>
      <select id="picker-year" :value="year" required @change="$emit('update:year', $event.target.value)">
        <option value="">Select Academic Year</option>
        <option v-for="item in years" :key="item.id" :value="item.id">{{ item.year_name }}</option>
      </select>
    </div>
    <div class="form-row">
      <label for="picker-class">Class-Shift-Section</label>
      <select id="picker-class" :value="classId" required @change="$emit('update:classId', $event.target.value)">
        <option value="">Select Class-Shift-Section</option>
        <option v-for="item in classes" :key="item.id" :value="item.id">
          {{ item.class_name }}-{{ item.shift_name }}-{{ item.section_name }}<template v-if="item.group_name && item.group_name !== 'N/A'"> ({{ item.group_name }})</template>
        </option>
      </select>
    </div>
    <button type="submit" class="btn" :disabled="busy">
      <i class="fas fa-magnifying-glass"></i> {{ busy ? 'Searching...' : 'Search' }}
    </button>
  </form>
</template>

<script setup>
// Academic year + class picker shared by the student list and routine pages.
import { computed, onMounted } from 'vue'
import { useWebsiteStore } from '@/stores/websiteStore'

defineProps({ year: [String, Number], classId: [String, Number], busy: Boolean })
defineEmits(['update:year', 'update:classId', 'search'])

const store = useWebsiteStore()
const years = computed(() => store.classInfo?.academicYear ?? [])
const classes = computed(() => store.classInfo?.sectionAssigns ?? [])

// Always refresh: the store is persisted, so a saved copy may belong to
// another institute or an older year list.
onMounted(() => store.fetchClassInfo())
</script>
