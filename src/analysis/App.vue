<template>
  <div class="analysis-page">
    <header class="page-header">
      <div class="header-left">
        <h1>{{ t('analysis.title') }}</h1>
        <p v-if="result" class="page-info">
          {{ result.pageTitle || result.pageUrl }}
          <span class="timestamp">{{ formatTime(result.timestamp) }}</span>
        </p>
      </div>
      <div class="header-actions">
        <ExportActions v-if="result" :markdown="result.markdown" :page-title="result.pageTitle" />
        <button
          v-if="result"
          class="btn btn-header"
          :disabled="exporting"
          @click="handleExportData"
        >
          {{ exporting ? t('analysis.exporting') : t('analysis.exportBtn') }}
        </button>
      </div>
    </header>

    <div v-if="!result" class="empty-state">
      <p>{{ t('analysis.empty') }}</p>
      <p class="hint">{{ t('analysis.emptyHint') }}</p>
    </div>

    <div v-else class="content-layout">
      <aside class="sidebar">
        <div class="sidebar-tabs">
          <button
            class="sidebar-tab"
            :class="{ active: activeTab === 'requests' }"
            @click="activeTab = 'requests'"
          >
            {{ t('analysis.tabRequests') }} ({{ result.requests.length }})
          </button>
          <button
            class="sidebar-tab"
            :class="{ active: activeTab === 'timeline' }"
            @click="activeTab = 'timeline'"
          >
            {{ t('analysis.tabOperations') }} ({{ result.operationSteps?.length || 0 }})
          </button>
        </div>
        <div class="sidebar-content">
          <RequestList v-show="activeTab === 'requests'" :requests="result.requests" />
          <OperationTimeline
            v-show="activeTab === 'timeline'"
            :steps="result.operationSteps || []"
            :requests="result.requests"
          />
        </div>
      </aside>
      <main class="main-content">
        <DocPreview :markdown="result.markdown" />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import RequestList from './components/RequestList.vue'
import OperationTimeline from './components/OperationTimeline.vue'
import DocPreview from './components/DocPreview.vue'
import ExportActions from './components/ExportActions.vue'
import { loadAnalysisResult, loadAnalysisHistoryItem } from '../shared/storage'
import { exportScreenshots } from '../shared/message'
import type { AnalysisResult } from '../shared/types'
import { useI18n } from '../shared/i18n/useI18n'
import '../styles/common.css'

const { t, dateLoc, init } = useI18n()
const result = ref<AnalysisResult | null>(null)
const activeTab = ref<'requests' | 'timeline'>('requests')
const exporting = ref(false)

onMounted(async () => {
  await init()

  // Check URL param for specific history item
  const params = new URLSearchParams(window.location.search)
  const itemId = params.get('id')

  if (itemId) {
    result.value = await loadAnalysisHistoryItem(itemId)
  }

  // Fallback to latest result
  if (!result.value) {
    result.value = await loadAnalysisResult()
  }

  if (result.value?.operationSteps?.length) {
    activeTab.value = 'timeline'
  }
})

function formatTime(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleString(dateLoc())
}

async function handleExportData() {
  if (!result.value || exporting.value) return
  exporting.value = true
  try {
    const res = await exportScreenshots(result.value.id)
    if (res.count > 0) {
      alert(t('analysis.exportDone', [res.count]))
    } else {
      alert(t('analysis.exportNone'))
    }
  } catch {
    alert(t('analysis.exportFailed'))
  } finally {
    exporting.value = false
  }
}
</script>

<style scoped>
.analysis-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 24px;
  background: linear-gradient(135deg, #4285f4, #34a853);
  color: #fff;
  flex-shrink: 0;
}

.header-left h1 {
  margin: 0;
  font-size: 20px;
}

.page-info {
  margin: 4px 0 0;
  font-size: 13px;
  opacity: 0.9;
}

.timestamp {
  margin-left: 12px;
  opacity: 0.7;
  font-size: 12px;
}

.header-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.btn-header {
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.6);
  color: #fff;
  font-size: 13px;
  padding: 6px 14px;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.15s;
}

.btn-header:hover {
  background: rgba(255, 255, 255, 0.15);
}

.btn-header:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* Main layout */
.empty-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #80868b;
  font-size: 16px;
}

.empty-state .hint {
  font-size: 13px;
  margin-top: 8px;
}

.content-layout {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.sidebar {
  width: 360px;
  min-width: 360px;
  border-right: 1px solid #e8eaed;
  display: flex;
  flex-direction: column;
  background: #fff;
}

.sidebar-tabs {
  display: flex;
  border-bottom: 1px solid #e8eaed;
  flex-shrink: 0;
}

.sidebar-tab {
  flex: 1;
  padding: 10px 12px;
  border: none;
  background: none;
  font-size: 13px;
  font-weight: 500;
  color: #5f6368;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  transition: all 0.2s;
}

.sidebar-tab:hover {
  color: #333;
  background: #f8f9fa;
}

.sidebar-tab.active {
  color: #4285f4;
  border-bottom-color: #4285f4;
}

.sidebar-content {
  flex: 1;
  overflow-y: auto;
}

.main-content {
  flex: 1;
  overflow-y: auto;
  background: #fff;
}
</style>
