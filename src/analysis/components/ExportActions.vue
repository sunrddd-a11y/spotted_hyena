<template>
  <div class="export-actions">
    <button class="btn btn-outline" @click="copyMarkdown">
      {{ copied ? t('exportActions.copied') : t('exportActions.copy') }}
    </button>
    <button class="btn btn-outline" @click="downloadMarkdown">
      {{ t('exportActions.download') }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from '../../shared/i18n/useI18n'

const { t } = useI18n()

const props = defineProps<{
  markdown: string
  pageTitle: string
}>()

const copied = ref(false)

async function copyMarkdown() {
  try {
    await navigator.clipboard.writeText(props.markdown)
    copied.value = true
    setTimeout(() => { copied.value = false }, 2000)
  } catch {
    // Fallback
    const textarea = document.createElement('textarea')
    textarea.value = props.markdown
    document.body.appendChild(textarea)
    textarea.select()
    document.execCommand('copy')
    document.body.removeChild(textarea)
    copied.value = true
    setTimeout(() => { copied.value = false }, 2000)
  }
}

function downloadMarkdown() {
  const title = props.pageTitle || 'analysis'
  const filename = `${title.replace(/[^a-zA-Z0-9\u4e00-\u9fff]/g, '_')}_api_analysis.md`
  const blob = new Blob([props.markdown], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
</script>

<style scoped>
.export-actions {
  display: flex;
  gap: 8px;
}

.export-actions .btn {
  background: transparent;
  border-color: rgba(255, 255, 255, 0.6);
  color: #fff;
  font-size: 13px;
  padding: 6px 14px;
}

.export-actions .btn:hover {
  background: rgba(255, 255, 255, 0.15);
}
</style>
