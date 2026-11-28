<template>
  <div class="live-page">
    <div class="page-header">
      <div class="header-content">
        <div class="header-badge">{{ badge }}</div>
        <h1>{{ title }}</h1>
      </div>
    </div>

    <div class="page-body">
      <slot />
    </div>
  </div>
</template>

<script setup>
// Page frame (gradient header + body) shared by the live academic pages:
// teachers, students, calendar and routines.
defineProps({
  badge: { type: String, default: '' },
  title: { type: String, required: true }
})
</script>

<style>
.live-page {
  min-height: 100vh;
  background: #f8fafc;
  font-family: Inter, system-ui, sans-serif;
}

.live-page .page-header {
  background: linear-gradient(135deg, #0f172a 0%, #2563eb 100%);
  color: white;
  padding: 60px 20px;
  text-align: center;
}

.live-page .header-content {
  max-width: 900px;
  margin: 0 auto;
}

.live-page .header-badge {
  display: inline-flex;
  padding: 8px 18px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.18);
  margin-bottom: 18px;
  font-size: 13px;
  letter-spacing: .04em;
  text-transform: uppercase;
}

.live-page .page-header h1 {
  margin: 0;
  font-size: 3rem;
}

.live-page .page-body {
  max-width: 1100px;
  margin: -40px auto 40px;
  padding: 0 20px 40px;
}

.live-page .panel {
  background: white;
  border-radius: 20px;
  padding: 24px;
  box-shadow: 0 18px 50px rgba(15, 23, 42, 0.08);
  margin-bottom: 20px;
}

.live-page .filters {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 14px;
  align-items: end;
}

.live-page .form-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.live-page .form-row label {
  font-size: 14px;
  font-weight: 600;
  color: #334155;
}

.live-page .form-row select,
.live-page .form-row input {
  padding: 10px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  font-size: 14px;
  background: white;
  color: #0f172a;
}

.live-page .btn {
  border: none;
  border-radius: 999px;
  padding: 11px 22px;
  font-weight: 700;
  cursor: pointer;
  background: #2563eb;
  color: white;
}

.live-page .btn:disabled {
  opacity: .6;
  cursor: default;
}

.live-page .status-message {
  color: #475569;
}

.live-page .alert {
  color: #1e3a8a;
  background: #dbeafe;
  padding: 14px 18px;
  border-radius: 12px;
}

.live-page .alert.error {
  color: #991b1b;
  background: #fee2e2;
}

.live-page .table-scroll {
  width: 100%;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}

.live-page .data-table {
  width: 100%;
  border-collapse: collapse;
}

.live-page .data-table th,
.live-page .data-table td {
  text-align: left;
  padding: 12px 14px;
  border-bottom: 1px solid #e2e8f0;
  vertical-align: middle;
}

.live-page .data-table th {
  font-weight: 700;
  background: #f8fafc;
}

.live-page .muted {
  color: #64748b;
  font-size: 13px;
}

@media (max-width: 640px) {
  .live-page .page-header {
    padding: 44px 16px;
  }

  .live-page .page-header h1 {
    font-size: 2.2rem;
  }

  .live-page .page-body {
    margin-top: -28px;
    padding: 0 14px 28px;
  }

  .live-page .panel {
    padding: 18px;
    border-radius: 16px;
  }
}
</style>
