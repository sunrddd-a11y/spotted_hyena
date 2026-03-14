<template>
  <div class="request-list">
    <h3 class="list-title">{{ t('requests.title') }} ({{ requests.length }})</h3>
    <div
      v-for="(req, index) in requests"
      :key="req.id"
      class="request-item"
      :class="{ expanded: expandedId === req.id }"
      @click="toggle(req.id)"
    >
      <div class="request-summary">
        <span class="method" :class="req.method.toLowerCase()">{{ req.method }}</span>
        <span class="status" :class="statusClass(req.status)">{{ req.status }}</span>
        <span class="url" :title="req.url">{{ shortenUrl(req.url) }}</span>
        <span class="duration">{{ req.timing.duration.toFixed(0) }}ms</span>
      </div>

      <div v-if="expandedId === req.id" class="request-detail" @click.stop>
        <div class="detail-section">
          <h4>{{ t('requests.fullUrl') }}</h4>
          <code>{{ req.url }}</code>
        </div>
        <div class="detail-section">
          <h4>{{ t('requests.requestHeaders') }}</h4>
          <pre>{{ JSON.stringify(req.requestHeaders, null, 2) }}</pre>
        </div>
        <div v-if="req.requestBody" class="detail-section">
          <h4>{{ t('requests.requestBody') }}</h4>
          <pre>{{ formatBody(req.requestBody) }}</pre>
        </div>
        <div class="detail-section">
          <h4>{{ t('requests.responseHeaders') }}</h4>
          <pre>{{ JSON.stringify(req.responseHeaders, null, 2) }}</pre>
        </div>
        <div v-if="req.responseBody" class="detail-section">
          <h4>{{ t('requests.responseBody') }}</h4>
          <pre class="response-body">{{ formatBody(req.responseBody) }}</pre>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { CapturedRequest } from '../../shared/types'
import { useI18n } from '../../shared/i18n/useI18n'

const { t } = useI18n()

defineProps<{
  requests: CapturedRequest[]
}>()

const expandedId = ref<string | null>(null)

function toggle(id: string) {
  expandedId.value = expandedId.value === id ? null : id
}

function shortenUrl(url: string): string {
  try {
    const u = new URL(url)
    return u.pathname + u.search
  } catch {
    return url
  }
}

function statusClass(status: number): string {
  if (status >= 200 && status < 300) return 'ok'
  if (status >= 400) return 'error'
  return 'other'
}

function formatBody(body: string): string {
  try {
    return JSON.stringify(JSON.parse(body), null, 2)
  } catch {
    return body
  }
}
</script>

<style scoped>
.request-list {
  padding: 12px;
}

.list-title {
  margin: 0 0 12px;
  font-size: 14px;
  color: #333;
}

.request-item {
  border: 1px solid #e8eaed;
  border-radius: 6px;
  margin-bottom: 6px;
  cursor: pointer;
  transition: border-color 0.2s;
}

.request-item:hover {
  border-color: #4285f4;
}

.request-item.expanded {
  border-color: #4285f4;
}

.request-summary {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  font-size: 12px;
}

.method {
  font-weight: 700;
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 3px;
  color: #fff;
  flex-shrink: 0;
}

.method.get { background: #4285f4; }
.method.post { background: #34a853; }
.method.put { background: #fbbc04; color: #333; }
.method.delete { background: #ea4335; }
.method.patch { background: #ab47bc; }

.status {
  font-weight: 600;
  flex-shrink: 0;
}

.status.ok { color: #1e8e3e; }
.status.error { color: #d93025; }
.status.other { color: #e37400; }

.url {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #5f6368;
}

.duration {
  flex-shrink: 0;
  color: #80868b;
  font-size: 11px;
}

.request-detail {
  padding: 0 10px 10px;
  cursor: default;
}

.detail-section {
  margin-top: 8px;
}

.detail-section h4 {
  margin: 0 0 4px;
  font-size: 12px;
  color: #555;
}

.detail-section code,
.detail-section pre {
  display: block;
  background: #f8f9fa;
  border: 1px solid #e8eaed;
  border-radius: 4px;
  padding: 8px;
  font-size: 11px;
  overflow-x: auto;
  white-space: pre-wrap;
  word-break: break-all;
  max-height: 200px;
  overflow-y: auto;
  margin: 0;
}

.response-body {
  max-height: 300px;
}
</style>
