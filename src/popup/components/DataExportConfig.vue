<template>
  <div class="storage-config">
    <div class="config-header">
      <svg class="config-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
      </svg>
      <div>
        <div class="config-title">{{ t('export.title') }}</div>
        <div class="config-desc">{{ t('export.desc') }}</div>
      </div>
    </div>

    <div class="path-group">
      <label>{{ t('export.pathLabel') }}</label>
      <div class="path-input-row">
        <input
          v-model="dataDir"
          type="text"
          :placeholder="defaultDir"
          @keyup.enter="save"
        />
        <button class="reset-btn" @click="resetDefault" :title="t('export.resetPath')">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="1 4 1 10 7 10"/>
            <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>
          </svg>
        </button>
      </div>
      <p class="path-hint" v-html="t('export.pathHint')"></p>
    </div>

    <button class="save-btn" @click="save">
      {{ saved ? t('export.saved') : t('export.save') }}
    </button>

    <div class="storage-items">
      <div class="storage-item">
        <svg class="item-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>
        </svg>
        <span>{{ t('export.screenshots') }}</span>
      </div>
      <div class="storage-item">
        <svg class="item-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
        </svg>
        <span>{{ t('export.reports') }}</span>
      </div>
      <div class="storage-item">
        <svg class="item-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
        </svg>
        <span>{{ t('export.historyRecords') }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { loadExportConfig, saveExportConfig } from '../../shared/storage'
import { useI18n } from '../../shared/i18n/useI18n'

const { t } = useI18n()

const defaultDir = 'spotted-hyena'
const dataDir = ref('')
const saved = ref(false)

onMounted(async () => {
  const config = await loadExportConfig()
  dataDir.value = config.dataDir
})

async function save() {
  await saveExportConfig({ dataDir: dataDir.value || defaultDir })
  saved.value = true
  setTimeout(() => { saved.value = false }, 1500)
}

function resetDefault() {
  dataDir.value = defaultDir
  save()
}
</script>

<style scoped>
.storage-config {
  padding: 0;
}

.config-header {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 16px;
}

.config-icon {
  width: 20px;
  height: 20px;
  color: #4285f4;
  flex-shrink: 0;
  margin-top: 1px;
}

.config-title {
  font-size: 13px;
  font-weight: 600;
  color: #1a1a1a;
}

.config-desc {
  font-size: 11px;
  color: #999;
  margin-top: 2px;
  line-height: 1.4;
}

.path-group {
  margin-bottom: 16px;
}

.path-group label {
  display: block;
  margin-bottom: 6px;
  font-size: 12px;
  font-weight: 500;
  color: #666;
}

.path-input-row {
  display: flex;
  gap: 6px;
}

.path-input-row input {
  flex: 1;
  padding: 8px 12px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  font-size: 13px;
  font-family: 'Consolas', 'Monaco', monospace;
  outline: none;
  background: #f8f9fa;
  transition: border-color 0.2s;
}

.path-input-row input:focus {
  border-color: #4285f4;
  background: #fff;
}

.reset-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  background: #fff;
  color: #999;
  cursor: pointer;
  transition: all 0.2s;
  flex-shrink: 0;
}

.reset-btn:hover {
  border-color: #4285f4;
  color: #4285f4;
  background: #f6f8ff;
}

.path-hint {
  margin: 6px 0 0;
  font-size: 11px;
  color: #bbb;
  line-height: 1.4;
}

.path-hint code {
  background: #f0f0f0;
  padding: 1px 5px;
  border-radius: 4px;
  font-size: 11px;
  color: #666;
}

.storage-items {
  display: flex;
  gap: 8px;
  margin-top: 16px;
}

.save-btn {
  width: 100%;
  padding: 9px 0;
  border: none;
  border-radius: 20px;
  background: #4285f4;
  color: #fff;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.2s;
}

.save-btn:hover {
  background: #3b78e7;
}

.storage-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 12px 8px;
  background: #f8f9fa;
  border-radius: 10px;
  font-size: 11px;
  color: #888;
}

.item-icon {
  width: 18px;
  height: 18px;
  color: #bbb;
}
</style>
