<template>
  <div class="monitor-control">
    <!-- Status Card -->
    <div class="status-card" :class="{ 'has-data': !status.active && status.requestCount > 0 }">
      <div class="status-left">
        <span class="status-indicator" :class="status.active ? 'active' : (status.requestCount > 0 ? 'ready' : 'inactive')">
          <span class="status-dot"></span>
        </span>
        <div class="status-info">
          <span class="status-label">
            {{ status.active ? t('monitor.status.active') : (status.requestCount > 0 ? t('monitor.status.ready') : t('monitor.status.inactive')) }}
          </span>
          <span v-if="status.active || status.requestCount > 0" class="status-detail">
            {{ status.requestCount }} {{ t('monitor.requests') }} · {{ status.actionCount }} {{ t('monitor.actions') }}
          </span>
        </div>
      </div>
      <div v-if="!status.active && status.requestCount > 0" class="stat-badges">
        <span class="stat-badge requests">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
          {{ status.requestCount }}
        </span>
        <span class="stat-badge actions">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>
          {{ status.actionCount }}
        </span>
      </div>
      <button
        v-if="!status.active && status.requestCount === 0"
        class="action-btn start"
        @click="$emit('start')"
      >
        <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polygon points="5 3 19 12 5 21 5 3"/>
        </svg>
        {{ t('monitor.btn.start') }}
      </button>
      <button
        v-if="status.active"
        class="action-btn stop"
        @click="$emit('stop')"
      >
        <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="6" y="6" width="12" height="12" rx="1"/>
        </svg>
        {{ t('monitor.btn.stop') }}
      </button>
    </div>

    <!-- Custom prompt input -->
    <div v-if="!status.active && status.requestCount > 0" class="custom-prompt">
      <label>{{ t('monitor.prompt.label') }} <span class="optional">{{ t('monitor.prompt.optional') }}</span></label>
      <textarea
        v-model="customPrompt"
        :placeholder="t('monitor.prompt.placeholder')"
        rows="3"
      ></textarea>
    </div>

    <!-- Analyzing Progress -->
    <div v-if="analyzing" class="analyzing-card">
      <div class="analyzing-spinner"></div>
      <div class="analyzing-info">
        <span class="analyzing-label">{{ t('monitor.analyzing') }}</span>
        <span class="analyzing-time">{{ t('monitor.analyzingTime') }} {{ elapsedDisplay }}</span>
      </div>
    </div>

    <!-- Action Row -->
    <div class="action-row">
      <button
        class="action-btn analyze"
        :disabled="status.active || status.requestCount === 0 || analyzing"
        @click="$emit('analyze', customPrompt)"
      >
        <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
        </svg>
        {{ analyzing ? elapsedDisplay : t('monitor.btn.analyze') }}
      </button>
      <button
        v-if="!status.active && status.requestCount > 0"
        class="action-btn restart"
        @click="$emit('start')"
      >
        <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polygon points="5 3 19 12 5 21 5 3"/>
        </svg>
        {{ t('monitor.btn.restart') }}
      </button>
      <button
        class="action-btn report"
        @click="$emit('viewResult')"
      >
        <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
        </svg>
        {{ t('monitor.btn.viewReport') }}
      </button>
    </div>

    <p v-if="!status.active && status.requestCount === 0 && !analyzing" class="hint">
      {{ t('monitor.hint.initial') }}
    </p>
    <p v-else-if="!status.active && status.requestCount > 0 && !analyzing" class="hint">
      {{ t('monitor.hint.ready') }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onUnmounted, computed } from 'vue'
import type { MonitorStatus } from '../../shared/types'
import { useI18n } from '../../shared/i18n/useI18n'

const { t } = useI18n()

const props = defineProps<{
  status: MonitorStatus
  analyzing: boolean
}>()

defineEmits<{
  start: []
  stop: []
  analyze: [customPrompt: string]
  viewResult: []
}>()

const customPrompt = ref('')
const now = ref(Date.now())
let timer: ReturnType<typeof setInterval> | null = null

const elapsed = computed(() => {
  if (!props.status.analysisStartTime) return 0
  return Math.max(0, Math.floor((now.value - props.status.analysisStartTime) / 1000))
})

const elapsedDisplay = computed(() => {
  const s = elapsed.value % 60
  const m = Math.floor(elapsed.value / 60)
  return m > 0 ? `${m}m ${s}s` : `${s}s`
})

watch(() => props.analyzing, (val) => {
  if (val) {
    now.value = Date.now()
    timer = setInterval(() => { now.value = Date.now() }, 1000)
  } else if (timer) {
    clearInterval(timer)
    timer = null
  }
}, { immediate: true })

onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>

<style scoped>
/* Status Card */
.status-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  background: #f8f9fa;
  border-radius: 10px;
  margin-bottom: 12px;
}

.status-card.has-data {
  background: #f0f7ff;
  border: 1px solid #d6e6fb;
}

.status-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.status-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
}

.status-indicator.active {
  background: #e6f4ea;
}

.status-indicator.ready {
  background: #dceafd;
}

.status-indicator.inactive {
  background: #f0f0f0;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.status-indicator.active .status-dot {
  background: #34a853;
  animation: pulse 1.5s infinite;
}

.status-indicator.ready .status-dot {
  background: #4285f4;
}

.status-indicator.inactive .status-dot {
  background: #bbb;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

.status-info {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.status-label {
  font-size: 13px;
  font-weight: 500;
  color: #1a1a1a;
}

.status-detail {
  font-size: 11px;
  color: #999;
}

/* Stat Badges */
.stat-badges {
  display: flex;
  gap: 6px;
}

.stat-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: 14px;
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.stat-badge.requests {
  background: #4285f4;
  color: #fff;
}

.stat-badge.actions {
  background: #34a853;
  color: #fff;
}

/* Buttons */
.action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 16px;
  border: 1px solid transparent;
  border-radius: 20px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
}

.action-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.btn-icon {
  width: 15px;
  height: 15px;
  flex-shrink: 0;
}

.action-btn.start {
  background: #4285f4;
  color: #fff;
}

.action-btn.start:hover {
  background: #3b78e7;
}

.action-btn.stop {
  background: #fff;
  color: #ea4335;
  border-color: #f0d0cd;
}

.action-btn.stop:hover {
  background: #fef0ef;
}

.action-btn.analyze {
  background: #4285f4;
  color: #fff;
}

.action-btn.analyze:hover:not(:disabled) {
  background: #3b78e7;
}

.action-btn.restart {
  background: #fff;
  color: #4285f4;
  border-color: #d6e6fb;
}

.action-btn.restart:hover {
  background: #f0f7ff;
}

.action-btn.report {
  background: #fff;
  color: #555;
  border-color: #e0e0e0;
}

.action-btn.report:hover {
  background: #f8f9fa;
  border-color: #ccc;
}

/* Action Row */
.action-row {
  display: flex;
  gap: 8px;
}

.action-row .action-btn {
  flex: 1;
}

/* Custom Prompt */
.custom-prompt {
  margin-bottom: 12px;
}

.custom-prompt label {
  display: block;
  margin-bottom: 6px;
  font-size: 12px;
  font-weight: 500;
  color: #666;
}

.custom-prompt .optional {
  color: #bbb;
  font-weight: 400;
}

.custom-prompt textarea {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #e0e0e0;
  border-radius: 10px;
  font-size: 12px;
  font-family: inherit;
  resize: vertical;
  outline: none;
  transition: border-color 0.2s;
  box-sizing: border-box;
  background: #f8f9fa;
}

.custom-prompt textarea:focus {
  border-color: #4285f4;
  background: #fff;
}

/* Hint */
.hint {
  margin: 12px 0 0;
  font-size: 12px;
  color: #bbb;
  line-height: 1.5;
}

/* Analyzing Card */
.analyzing-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  background: #eef3ff;
  border-radius: 10px;
  margin-bottom: 12px;
}

.analyzing-spinner {
  width: 20px;
  height: 20px;
  border: 2px solid #c5d4f7;
  border-top-color: #4285f4;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  flex-shrink: 0;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.analyzing-info {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.analyzing-label {
  font-size: 13px;
  font-weight: 500;
  color: #4285f4;
}

.analyzing-time {
  font-size: 11px;
  color: #7ba4f0;
  font-variant-numeric: tabular-nums;
}
</style>
