<template>
  <div class="history-list">
    <div v-if="history.length === 0" class="history-empty">{{ t('history.empty') }}</div>
    <div
      v-for="entry in history"
      :key="entry.id"
      class="history-item"
    >
      <div class="history-item-main" @click="openItem(entry.id)">
        <div class="history-item-title">{{ entry.pageTitle || shortenUrl(entry.pageUrl) }}</div>
        <div class="history-item-meta">
          {{ formatTime(entry.timestamp) }} &middot;
          {{ entry.requestCount }} {{ t('history.requests') }}
          <template v-if="entry.actionCount"> &middot; {{ entry.actionCount }} {{ t('history.actions') }}</template>
        </div>
      </div>
      <button class="history-delete" @click.stop="handleDelete(entry.id)" :title="t('history.delete')">&times;</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { loadAnalysisHistory, deleteAnalysisHistoryItem } from '../../shared/storage'
import type { AnalysisHistoryEntry } from '../../shared/types'
import { useI18n } from '../../shared/i18n/useI18n'

const { t, dateLoc } = useI18n()
const history = ref<AnalysisHistoryEntry[]>([])

onMounted(async () => {
  history.value = await loadAnalysisHistory()
})

function formatTime(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleString(dateLoc())
}

function shortenUrl(url: string): string {
  try {
    const u = new URL(url)
    return u.hostname + u.pathname
  } catch {
    return url.substring(0, 40)
  }
}

function openItem(id: string) {
  const url = chrome.runtime.getURL('src/analysis/index.html') + '?id=' + encodeURIComponent(id)
  chrome.tabs.create({ url })
}

async function handleDelete(id: string) {
  await deleteAnalysisHistoryItem(id)
  history.value = history.value.filter(h => h.id !== id)
}
</script>

<style scoped>
.history-list {
  max-height: 280px;
  overflow-y: auto;
}

.history-empty {
  color: #bbb;
  font-size: 13px;
  text-align: center;
  padding: 40px 0;
}

.history-item {
  display: flex;
  align-items: center;
  padding: 10px 12px;
  border-radius: 8px;
  transition: background 0.15s;
  margin-bottom: 2px;
}

.history-item:hover {
  background: #f6f8fa;
}

.history-item-main {
  flex: 1;
  cursor: pointer;
  min-width: 0;
}

.history-item-title {
  font-size: 13px;
  font-weight: 500;
  color: #1a1a1a;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.history-item-meta {
  font-size: 11px;
  color: #bbb;
  margin-top: 2px;
}

.history-delete {
  background: none;
  border: none;
  color: #d93025;
  font-size: 16px;
  cursor: pointer;
  padding: 2px 6px;
  border-radius: 6px;
  opacity: 0;
  transition: opacity 0.15s;
  flex-shrink: 0;
}

.history-item:hover .history-delete {
  opacity: 0.5;
}

.history-delete:hover {
  opacity: 1 !important;
  background: #fef0ef;
}
</style>
