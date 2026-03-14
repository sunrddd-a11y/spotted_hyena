<template>
  <div class="doc-preview">
    <div class="markdown-body" ref="markdownEl" v-html="renderedHtml"></div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch, nextTick, onMounted } from 'vue'
import { marked } from 'marked'
import mermaid from 'mermaid'

mermaid.initialize({
  startOnLoad: false,
  theme: 'default',
  flowchart: { useMaxWidth: true, htmlLabels: true, curve: 'basis' },
  themeVariables: {
    primaryColor: '#e8f0fe',
    primaryTextColor: '#1a73e8',
    primaryBorderColor: '#4285f4',
    lineColor: '#5f6368',
    secondaryColor: '#f1f3f4',
    tertiaryColor: '#fff',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    fontSize: '13px'
  }
})

const props = defineProps<{
  markdown: string
}>()

const markdownEl = ref<HTMLElement | null>(null)

const renderedHtml = computed(() => {
  return marked.parse(props.markdown, { async: false }) as string
})

async function renderMermaidBlocks() {
  if (!markdownEl.value) return

  // Find all code blocks that contain mermaid content
  const codeBlocks = markdownEl.value.querySelectorAll('pre code.language-mermaid')
  for (let i = 0; i < codeBlocks.length; i++) {
    const codeEl = codeBlocks[i]
    const pre = codeEl.parentElement
    if (!pre) continue

    const graphDef = codeEl.textContent || ''
    if (!graphDef.trim()) continue

    const id = `mermaid-graph-${Date.now()}-${i}`
    const container = document.createElement('div')
    container.className = 'mermaid-container'

    try {
      const { svg } = await mermaid.render(id, graphDef)
      container.innerHTML = svg
      pre.replaceWith(container)
    } catch {
      // If mermaid fails, leave the code block as-is
    }
  }
}

watch(renderedHtml, async () => {
  await nextTick()
  renderMermaidBlocks()
})

onMounted(async () => {
  await nextTick()
  renderMermaidBlocks()
})
</script>

<style scoped>
.doc-preview {
  padding: 24px 32px;
}

.markdown-body {
  line-height: 1.7;
  color: #333;
}

.markdown-body :deep(h1) {
  font-size: 24px;
  margin: 0 0 16px;
  padding-bottom: 8px;
  border-bottom: 2px solid #4285f4;
}

.markdown-body :deep(h2) {
  font-size: 20px;
  margin: 28px 0 12px;
  color: #1a73e8;
}

.markdown-body :deep(h3) {
  font-size: 16px;
  margin: 20px 0 8px;
}

.markdown-body :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin: 12px 0;
  font-size: 13px;
}

.markdown-body :deep(th),
.markdown-body :deep(td) {
  border: 1px solid #e8eaed;
  padding: 8px 12px;
  text-align: left;
}

.markdown-body :deep(th) {
  background: #f1f3f4;
  font-weight: 600;
}

.markdown-body :deep(tr:nth-child(even)) {
  background: #fafbfc;
}

.markdown-body :deep(code) {
  background: #f1f3f4;
  padding: 2px 6px;
  border-radius: 3px;
  font-size: 13px;
}

.markdown-body :deep(pre) {
  background: #f8f9fa;
  border: 1px solid #e8eaed;
  border-radius: 6px;
  padding: 12px 16px;
  overflow-x: auto;
  font-size: 13px;
  line-height: 1.5;
}

.markdown-body :deep(pre code) {
  background: none;
  padding: 0;
}

.markdown-body :deep(blockquote) {
  margin: 12px 0;
  padding: 8px 16px;
  border-left: 4px solid #4285f4;
  background: #e8f0fe;
  color: #174ea6;
}

.markdown-body :deep(ul),
.markdown-body :deep(ol) {
  padding-left: 24px;
}

.markdown-body :deep(li) {
  margin: 4px 0;
}

.markdown-body :deep(strong) {
  color: #202124;
}

.markdown-body :deep(hr) {
  border: none;
  border-top: 1px solid #e8eaed;
  margin: 24px 0;
}

/* Mermaid diagram container */
.markdown-body :deep(.mermaid-container) {
  margin: 16px 0;
  padding: 20px;
  background: linear-gradient(135deg, #f8f9ff, #f0f4ff);
  border: 1px solid #d2e3fc;
  border-radius: 12px;
  text-align: center;
  overflow-x: auto;
}

.markdown-body :deep(.mermaid-container svg) {
  max-width: 100%;
  height: auto;
}
</style>
