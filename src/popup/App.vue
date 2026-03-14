<template>
  <div class="popup">
    <!-- Header -->
    <div class="popup-header">
      <div class="header-left">
        <div class="header-icon">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="11" fill="#4285f4"/>
            <path d="M7 13l2.5-5L12 11l2.5-3L17 13" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
            <circle cx="12" cy="16" r="1.2" fill="#fff"/>
          </svg>
        </div>
        <span class="header-title">Spotted Hyena</span>
        <span class="header-version">v1.0.0</span>
      </div>
      <div class="header-right">
        <span class="header-subtitle">{{ t('app.subtitle') }}</span>
        <button class="lang-toggle" @click="toggleLang">
          {{ locale === 'zh' ? 'EN' : '中' }}
        </button>
      </div>
    </div>

    <!-- Tab Bar -->
    <div class="tab-bar">
      <button
        class="tab-item"
        :class="{ active: activeTab === 'monitor' }"
        @click="activeTab = 'monitor'"
      >
        <svg class="tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"/>
          <polyline points="12 6 12 12 16 14"/>
        </svg>
        <span>{{ t('tab.monitor') }}</span>
      </button>
      <button
        class="tab-item"
        :class="{ active: activeTab === 'history' }"
        @click="activeTab = 'history'"
      >
        <svg class="tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
          <line x1="16" y1="13" x2="8" y2="13"/>
          <line x1="16" y1="17" x2="8" y2="17"/>
        </svg>
        <span>{{ t('tab.history') }}</span>
      </button>
      <button
        class="tab-item"
        :class="{ active: activeTab === 'ai' }"
        @click="activeTab = 'ai'"
      >
        <svg class="tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
        </svg>
        <span>{{ t('tab.aiConfig') }}</span>
      </button>
    </div>

    <!-- Tab Content -->
    <div class="tab-content">
      <div v-show="activeTab === 'monitor'" class="tab-panel">
        <MonitorControl
          :status="monitorStatus"
          :analyzing="analyzing"
          @start="handleStart"
          @stop="handleStop"
          @analyze="handleAnalyze"
          @view-result="openAnalysisPage"
        />
        <div v-if="errorMsg" class="error-msg">{{ errorMsg }}</div>
      </div>
      <HistoryList v-show="activeTab === 'history'" />
      <ApiConfig v-show="activeTab === 'ai'" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import MonitorControl from './components/MonitorControl.vue'
import ApiConfig from './components/ApiConfig.vue'
import HistoryList from './components/HistoryList.vue'
import { startMonitor, stopMonitor, getStatus, requestAnalyze } from '../shared/message'
import type { MonitorStatus } from '../shared/types'
import { useI18n } from '../shared/i18n/useI18n'
import '../styles/common.css'

const { t, locale, init, switchLocale } = useI18n()
const monitorStatus = ref<MonitorStatus>({ active: false, tabId: null, requestCount: 0, actionCount: 0, isAnalyzing: false, analysisStartTime: null })
const analyzing = ref(false)
const errorMsg = ref('')
const activeTab = ref<'monitor' | 'history' | 'ai'>('monitor')
let statusTimer: ReturnType<typeof setInterval> | null = null

onMounted(async () => {
  await init()
  await refreshStatus()

  statusTimer = setInterval(async () => {
    await refreshStatus()

    if (analyzing.value && !monitorStatus.value.isAnalyzing) {
      analyzing.value = false
      openAnalysisPage()
    }

    if (monitorStatus.value.isAnalyzing) {
      analyzing.value = true
    }
  }, 1000)
})

onUnmounted(() => {
  if (statusTimer) clearInterval(statusTimer)
})

async function refreshStatus() {
  try {
    const s = await getStatus()
    monitorStatus.value = s
    if (s.isAnalyzing) {
      analyzing.value = true
    }
  } catch {
    // Service worker may not be ready
  }
}

async function handleStart() {
  errorMsg.value = ''
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (!tab?.id) {
      errorMsg.value = t('error.noTab')
      return
    }
    const result = await startMonitor(tab.id)
    if ((result as any).error) {
      errorMsg.value = (result as any).error
      return
    }
    monitorStatus.value = result as MonitorStatus
  } catch (err: any) {
    errorMsg.value = err.message || t('error.startFailed')
  }
}

async function handleStop() {
  errorMsg.value = ''
  try {
    await stopMonitor()
    monitorStatus.value = await getStatus()
  } catch (err: any) {
    errorMsg.value = err.message || t('error.stopFailed')
  }
}

async function handleAnalyze(customPrompt?: string) {
  errorMsg.value = ''
  analyzing.value = true
  try {
    requestAnalyze(customPrompt || undefined).then(result => {
      if (!result.success) {
        errorMsg.value = result.error || t('error.analyzeFailed')
        analyzing.value = false
      }
    }).catch(err => {
      errorMsg.value = err.message || t('error.requestFailed')
      analyzing.value = false
    })
  } catch (err: any) {
    errorMsg.value = err.message || '分析请求失败'
    analyzing.value = false
  }
}

function openAnalysisPage() {
  const url = chrome.runtime.getURL('src/analysis/index.html')
  chrome.tabs.create({ url })
}

function toggleLang() {
  switchLocale(locale.value === 'zh' ? 'en' : 'zh')
}
</script>

<style scoped>
.popup {
  width: 380px;
  min-height: 420px;
  display: flex;
  flex-direction: column;
  background: #fff;
}

/* Header */
.popup-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: #fff;
  border-bottom: 1px solid #f0f0f0;
  flex-shrink: 0;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.header-icon {
  width: 28px;
  height: 28px;
  flex-shrink: 0;
}

.header-title {
  font-size: 15px;
  font-weight: 600;
  color: #1a1a1a;
}

.header-version {
  font-size: 11px;
  color: #b0b0b0;
  font-weight: 400;
  margin-left: 2px;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.header-subtitle {
  font-size: 12px;
  color: #999;
}

.lang-toggle {
  padding: 2px 8px;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  background: #f8f9fa;
  color: #555;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  margin-left: 8px;
}

.lang-toggle:hover {
  border-color: #4285f4;
  color: #4285f4;
  background: #f0f7ff;
}

/* Tab Bar */
.tab-bar {
  display: flex;
  background: #fff;
  border-bottom: 1px solid #eee;
  flex-shrink: 0;
  padding: 0 8px;
}

.tab-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 10px 4px 8px;
  border: none;
  background: none;
  font-size: 11px;
  font-weight: 500;
  color: #999;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  transition: all 0.2s;
  position: relative;
}

.tab-icon {
  width: 20px;
  height: 20px;
}

.tab-item:hover {
  color: #666;
}

.tab-item.active {
  color: #4285f4;
  border-bottom-color: #4285f4;
}

/* Tab Content */
.tab-content {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  background: #fff;
}

.error-msg {
  margin-top: 10px;
  padding: 8px 12px;
  background: #fef0ef;
  color: #d93025;
  border-radius: 8px;
  font-size: 12px;
}
</style>
