<template>
  <div class="api-config">
    <div class="config-form">
      <div class="form-group">
        <label>{{ t('config.provider') }}</label>
        <select v-model="config.provider">
          <option value="openai">{{ t('config.providerOpenai') }}</option>
          <option value="anthropic">Anthropic</option>
        </select>
      </div>

      <div class="form-group">
        <label>Base URL</label>
        <input
          v-model="config.baseUrl"
          type="text"
          :placeholder="config.provider === 'openai' ? 'https://api.openai.com' : 'https://api.anthropic.com'"
        />
      </div>

      <div class="form-group">
        <label>{{ t('config.apiKey') }}</label>
        <input
          v-model="config.apiKey"
          type="password"
          :placeholder="t('config.apiKeyPlaceholder')"
        />
      </div>

      <div class="form-group">
        <label>{{ t('config.model') }}</label>
        <input
          v-model="config.model"
          type="text"
          :placeholder="config.provider === 'openai' ? 'gpt-4o' : 'claude-sonnet-4-20250514'"
        />
      </div>

      <div class="form-actions">
        <button class="btn btn-primary" @click="save">
          {{ saved ? t('config.saved') : t('config.save') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { saveAiConfig, loadAiConfig } from '../../shared/storage'
import type { AiConfig } from '../../shared/types'
import { useI18n } from '../../shared/i18n/useI18n'

const { t } = useI18n()

const saved = ref(false)

const config = reactive<AiConfig>({
  provider: 'openai',
  baseUrl: '',
  apiKey: '',
  model: ''
})

onMounted(async () => {
  const stored = await loadAiConfig()
  if (stored) {
    Object.assign(config, stored)
  }
})

async function save() {
  if (!config.baseUrl) {
    config.baseUrl = config.provider === 'openai'
      ? 'https://api.openai.com'
      : 'https://api.anthropic.com'
  }

  await saveAiConfig({ ...config })
  saved.value = true
  setTimeout(() => { saved.value = false }, 1500)
}
</script>

<style scoped>
.form-actions {
  margin-top: 6px;
}

.form-actions .btn {
  width: 100%;
  border-radius: 8px;
  padding: 10px;
}
</style>
