<template>
  <div class="operation-timeline">
    <h3 class="timeline-title">{{ t('timeline.title') }} ({{ steps.length }})</h3>
    <div v-if="steps.length === 0" class="empty-hint">{{ t('timeline.empty') }}</div>
    <div v-for="(step, index) in steps" :key="step.action.id" class="timeline-item">
      <div class="timeline-marker">
        <span class="marker-dot" :class="step.action.type"></span>
        <span v-if="index < steps.length - 1" class="marker-line"></span>
      </div>
      <div class="timeline-content" @click="toggleExpand(index)">
        <div class="step-header">
          <span class="step-index">#{{ index + 1 }}</span>
          <span class="step-type-badge" :class="step.action.type">{{ typeLabel(step.action.type) }}</span>
          <span class="step-time">{{ formatTime(step.action.timestamp) }}</span>
        </div>
        <div class="step-description">{{ localizedDescription(step.action) }}</div>
        <div class="step-target">
          <code>{{ step.action.target.selector }}</code>
          <span v-if="step.action.target.text" class="target-text">{{ step.action.target.text.substring(0, 40) }}</span>
        </div>
        <div v-if="step.triggeredRequests.length > 0" class="step-requests">
          <span class="request-badge">{{ t('timeline.requestCount', [step.triggeredRequests.length]) }}</span>
        </div>

        <!-- Expanded details -->
        <div v-if="expandedIndex === index" class="step-details">
          <!-- Triggered requests -->
          <div v-if="step.triggeredRequests.length > 0" class="detail-section">
            <h4>{{ t('timeline.triggeredRequests') }}</h4>
            <div v-for="reqId in step.triggeredRequests" :key="reqId" class="triggered-request">
              <template v-if="findRequest(reqId)">
                <span class="method-badge" :class="findRequest(reqId)!.method.toLowerCase()">
                  {{ findRequest(reqId)!.method }}
                </span>
                <span class="req-status">{{ findRequest(reqId)!.status }}</span>
                <span class="req-url">{{ shortenUrl(findRequest(reqId)!.url) }}</span>
              </template>
            </div>
          </div>

          <!-- Page snapshot diff -->
          <div v-if="step.snapshotBefore || step.snapshotAfter" class="detail-section">
            <h4>{{ t('timeline.pageChanges') }}</h4>
            <div v-if="step.snapshotBefore" class="snapshot-section">
              <span class="snapshot-label">{{ t('timeline.snapshotBefore') }}</span>
              <div class="snapshot-text">{{ step.snapshotBefore.visibleText.substring(0, 300) }}</div>
            </div>
            <div v-if="step.snapshotAfter" class="snapshot-section">
              <span class="snapshot-label">{{ t('timeline.snapshotAfter') }}</span>
              <div class="snapshot-text">{{ step.snapshotAfter.visibleText.substring(0, 300) }}</div>
            </div>
          </div>

          <!-- Screenshot thumbnail -->
          <div v-if="step.screenshot" class="detail-section">
            <h4>{{ t('timeline.screenshot') }} <span class="zoom-hint">{{ t('timeline.zoomHint') }}</span></h4>
            <img
              :src="'data:image/jpeg;base64,' + step.screenshot"
              class="step-screenshot"
              @click.stop="openLightbox(step.screenshot!, step.action.description)"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- Lightbox overlay -->
    <Teleport to="body">
      <div v-if="lightboxSrc" class="lightbox-overlay" @click="closeLightbox">
        <div class="lightbox-header">
          <span class="lightbox-title">{{ lightboxTitle }}</span>
          <button class="lightbox-close" @click="closeLightbox">&times;</button>
        </div>
        <div class="lightbox-body" @click.stop>
          <img :src="lightboxSrc" class="lightbox-img" />
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { OperationStep, CapturedRequest, UserAction } from '../../shared/types'
import { useI18n } from '../../shared/i18n/useI18n'

const { t, dateLoc, isEn } = useI18n()

const props = defineProps<{
  steps: OperationStep[]
  requests: CapturedRequest[]
}>()

const expandedIndex = ref<number | null>(null)
const lightboxSrc = ref<string | null>(null)
const lightboxTitle = ref('')

function toggleExpand(index: number) {
  expandedIndex.value = expandedIndex.value === index ? null : index
}

function openLightbox(base64: string, title: string) {
  lightboxSrc.value = 'data:image/jpeg;base64,' + base64
  lightboxTitle.value = title
}

function closeLightbox() {
  lightboxSrc.value = null
  lightboxTitle.value = ''
}

function typeLabel(type: string): string {
  return t(`timeline.type.${type}`) || type
}

function localizedDescription(action: UserAction): string {
  if (isEn() && action.descriptionEn) return action.descriptionEn
  return action.description
}

function formatTime(timestamp: number): string {
  const d = new Date(timestamp * 1000)
  return d.toLocaleTimeString(dateLoc(), { hour12: false })
}

function findRequest(reqId: string): CapturedRequest | undefined {
  return props.requests.find(r => r.id === reqId)
}

function shortenUrl(url: string): string {
  try {
    const u = new URL(url)
    return u.pathname + u.search
  } catch {
    return url.substring(0, 60)
  }
}
</script>

<style scoped>
.operation-timeline {
  padding: 12px 16px;
}

.timeline-title {
  font-size: 14px;
  font-weight: 600;
  margin: 0 0 12px;
  color: #333;
}

.empty-hint {
  color: #9aa0a6;
  font-size: 13px;
  text-align: center;
  padding: 20px 0;
}

.timeline-item {
  display: flex;
  gap: 12px;
  position: relative;
}

.timeline-marker {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 12px;
  flex-shrink: 0;
}

.marker-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #4285f4;
  margin-top: 6px;
  flex-shrink: 0;
}

.marker-dot.click { background: #4285f4; }
.marker-dot.input { background: #fbbc04; }
.marker-dot.change { background: #34a853; }
.marker-dot.submit { background: #ea4335; }
.marker-dot.keydown { background: #9334e6; }
.marker-dot.navigation { background: #ff6d01; }

.marker-line {
  width: 2px;
  flex: 1;
  background: #e8eaed;
  min-height: 8px;
}

.timeline-content {
  flex: 1;
  cursor: pointer;
  border-radius: 6px;
  padding: 8px;
  margin-bottom: 4px;
  transition: background 0.15s;
}

.timeline-content:hover {
  background: #f8f9fa;
}

.step-header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
}

.step-index {
  font-size: 11px;
  color: #80868b;
  font-weight: 500;
}

.step-type-badge {
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 3px;
  font-weight: 500;
  color: #fff;
}

.step-type-badge.click { background: #4285f4; }
.step-type-badge.input { background: #fbbc04; color: #333; }
.step-type-badge.change { background: #34a853; }
.step-type-badge.submit { background: #ea4335; }
.step-type-badge.keydown { background: #9334e6; }
.step-type-badge.navigation { background: #ff6d01; }

.step-time {
  font-size: 11px;
  color: #9aa0a6;
  margin-left: auto;
}

.step-description {
  font-size: 13px;
  color: #333;
  margin-bottom: 4px;
}

.step-target {
  font-size: 11px;
  color: #80868b;
}

.step-target code {
  background: #f1f3f4;
  padding: 1px 4px;
  border-radius: 3px;
  font-size: 10px;
}

.target-text {
  margin-left: 4px;
}

.step-requests {
  margin-top: 4px;
}

.request-badge {
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 3px;
  background: #e8f0fe;
  color: #1967d2;
}

/* Expanded details */
.step-details {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid #e8eaed;
}

.detail-section {
  margin-bottom: 8px;
}

.detail-section h4 {
  font-size: 12px;
  font-weight: 600;
  color: #555;
  margin: 0 0 4px;
}

.zoom-hint {
  font-weight: 400;
  color: #9aa0a6;
  font-size: 11px;
}

.triggered-request {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 3px 0;
  font-size: 12px;
}

.method-badge {
  font-size: 10px;
  padding: 1px 4px;
  border-radius: 3px;
  font-weight: 600;
  color: #fff;
}

.method-badge.get { background: #4285f4; }
.method-badge.post { background: #34a853; }
.method-badge.put { background: #fbbc04; color: #333; }
.method-badge.delete { background: #ea4335; }
.method-badge.patch { background: #9334e6; }

.req-status {
  font-size: 11px;
  color: #5f6368;
}

.req-url {
  font-size: 11px;
  color: #80868b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.snapshot-section {
  margin-bottom: 6px;
}

.snapshot-label {
  font-size: 11px;
  font-weight: 500;
  color: #5f6368;
}

.snapshot-text {
  font-size: 11px;
  color: #80868b;
  background: #f8f9fa;
  padding: 6px 8px;
  border-radius: 4px;
  margin-top: 2px;
  max-height: 100px;
  overflow-y: auto;
  white-space: pre-wrap;
  word-break: break-all;
}

.step-screenshot {
  max-width: 100%;
  border-radius: 4px;
  border: 1px solid #e8eaed;
  margin-top: 4px;
  cursor: zoom-in;
  transition: opacity 0.15s;
}

.step-screenshot:hover {
  opacity: 0.85;
}

/* ===== Lightbox ===== */
.lightbox-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  background: rgba(0, 0, 0, 0.85);
  display: flex;
  flex-direction: column;
  animation: fadeIn 0.2s ease;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.lightbox-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 20px;
  color: #fff;
  flex-shrink: 0;
}

.lightbox-title {
  font-size: 14px;
  opacity: 0.9;
}

.lightbox-close {
  background: none;
  border: none;
  color: #fff;
  font-size: 28px;
  cursor: pointer;
  padding: 0 8px;
  opacity: 0.7;
  transition: opacity 0.15s;
}

.lightbox-close:hover {
  opacity: 1;
}

.lightbox-body {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 20px 20px;
  overflow: auto;
}

.lightbox-img {
  max-width: 95%;
  max-height: 90vh;
  border-radius: 8px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
}
</style>
