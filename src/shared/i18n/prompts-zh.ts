import type { CapturedRequest, PageInfo, OperationStep } from '../types'

export function buildSystemPrompt(): string {
  return `你是一个专业的 Web 前端与后端 API 分析专家。你的任务是分析网页加载过程中的所有 API 请求，详细说明每个接口返回的数据如何被页面使用，最终帮助开发者理解页面渲染所依赖的后端数据。

你还需要根据用户的操作步骤，分析每个操作触发的 API 请求，以及 API 响应数据如何体现在页面变化中，建立"用户操作 → API 请求 → 响应数据 → 页面渲染"的完整关联链路。

请用中文输出分析报告，使用 Markdown 格式，结构清晰、内容详实。`
}

export function buildUserPrompt(
  requests: CapturedRequest[],
  pageInfo: PageInfo,
  customPrompt?: string,
  operationSteps?: OperationStep[]
): string {
  const requestSummaries = requests.map((req, index) => {
    const reqBody = truncate(req.requestBody, 500)
    const resBody = truncate(req.responseBody, 2000)

    return `### 请求 ${index + 1}
- **URL**: ${req.url}
- **Method**: ${req.method}
- **Status**: ${req.status} ${req.statusText}
- **MIME Type**: ${req.mimeType}
- **Resource Type**: ${req.resourceType}
- **耗时**: ${req.timing.duration.toFixed(0)}ms
- **请求头**: ${JSON.stringify(req.requestHeaders, null, 2)}
- **响应头**: ${JSON.stringify(req.responseHeaders, null, 2)}
${reqBody ? `- **请求体**:\n\`\`\`json\n${reqBody}\n\`\`\`` : '- **请求体**: 无'}
${resBody ? `- **响应体**:\n\`\`\`json\n${resBody}\n\`\`\`` : '- **响应体**: 无法获取'}`
  }).join('\n\n')

  const operationSection = buildOperationSection(operationSteps, requests)

  return `请分析以下网页加载过程中捕获到的所有 API 请求，并生成一份详细的分析文档。

## 页面信息
- **URL**: ${pageInfo.url}
- **标题**: ${pageInfo.title}

## 捕获到的 API 请求（共 ${requests.length} 个）

${requestSummaries}

${operationSection}

---

请按照以下结构输出分析文档：

# 页面 API 依赖分析报告

## 一、页面概览
简要描述页面功能和整体架构。

## 二、接口总览
以表格形式列出所有 API 接口：接口地址、请求方法、用途说明、是否为页面渲染关键接口。

## 三、接口详细分析
对每个接口进行详细分析，包括：
1. **接口地址与方法**
2. **请求参数分析**：解析请求参数的含义
3. **响应数据结构**：详细解析 JSON 结构，说明每个字段的含义和数据类型
4. **数据用途**：该接口返回的数据在页面上的哪些位置被使用（推测）
5. **关键字段说明**：标注关键业务字段

## 四、数据格式转换分析
**重点分析**后端返回的原始数据在前端展示时可能经历的格式转换，包括但不限于：
- **时间格式**：如 Unix 时间戳(1609459200) → "2021-01-01 08:00:00"、ISO 8601 → 本地时间、相对时间（"3分钟前"）
- **数值格式**：如分→元(100 → "1.00元")、字节→KB/MB、保留小数位数、千分位分隔符
- **枚举/状态码映射**：如 status: 1 → "已发布"、type: "draft" → "草稿"、布尔值 → "是/否"
- **图片/文件 URL 拼接**：如相对路径拼接 CDN 域名、添加图片处理参数（裁剪/水印）
- **文本处理**：如 HTML 转义/反转义、Markdown 渲染、富文本处理、截断省略
- **数据聚合/计算**：如多个字段拼接成显示文本、数量百分比计算、排序/分组
- **空值/默认值处理**：如 null → "--"、空数组 → "暂无数据"

对每个接口，请以表格形式列出发现的格式转换：

| 字段路径 | 原始值示例 | 推测的展示格式 | 转换方式 |
|---------|-----------|--------------|---------|

## 五、数据依赖关系
分析接口之间的依赖关系（如：接口 B 的请求参数来自接口 A 的返回值）。

**请使用 Mermaid 流程图语法**描绘接口之间的依赖关系，用 \`\`\`mermaid 代码块包裹。图中节点使用简短的接口名称（如 "GET /api/user"），边的标签说明依赖的字段。示例格式：
\`\`\`mermaid
graph LR
  A["GET /api/config"] -->|"configId"| B["POST /api/data"]
  A -->|"token"| C["GET /api/user"]
  B -->|"dataId"| D["GET /api/detail"]
\`\`\`

除了 Mermaid 图以外，也请用文字说明关键的依赖链路。

## 六、页面渲染流程
描述页面从加载到渲染完成的数据流转过程，说明各接口数据如何最终呈现在页面上。
${operationSteps && operationSteps.length > 0 ? `
## 七、操作-数据-渲染关联分析
**重点分析**每个用户操作步骤与 API 请求、响应数据、页面渲染之间的关联关系。

对每个操作步骤，详细说明：
1. **用户做了什么操作**：操作类型、目标元素
2. **触发了哪些 API 请求**：列出关联的接口
3. **API 返回的关键数据字段**：重点字段及其值
4. **数据如何映射到页面 UI 元素**：响应字段 → 页面展示位置
5. **经历了哪些格式转换**：原始数据 → 展示格式的转换过程

以表格形式汇总：

| 操作步骤 | 触发接口 | 响应关键字段 | 页面展示位置 | 格式转换说明 |
|---------|---------|------------|------------|------------|

## 八、总结与建议` : `
## 七、总结与建议`}
总结页面的 API 依赖情况，提出可能的优化建议。${customPrompt ? `

---

## 用户补充要求
${customPrompt}

请在以上分析中充分考虑用户的补充要求，并在相关章节中体现。` : ''}`
}

function buildOperationSection(
  operationSteps: OperationStep[] | undefined,
  requests: CapturedRequest[]
): string {
  if (!operationSteps || operationSteps.length === 0) {
    return ''
  }

  const stepSummaries = operationSteps.map((step, index) => {
    const { action, triggeredRequests, snapshotBefore, snapshotAfter } = step

    const relatedRequests = triggeredRequests
      .map(id => {
        const reqIndex = requests.findIndex(r => r.id === id)
        if (reqIndex === -1) return null
        const req = requests[reqIndex]
        return `  - 请求 #${reqIndex + 1}: ${req.method} ${req.url} (${req.status})`
      })
      .filter(Boolean)
      .join('\n')

    const beforeText = snapshotBefore
      ? truncate(snapshotBefore.visibleText, 500)
      : '(无快照)'

    const afterText = snapshotAfter
      ? truncate(snapshotAfter.visibleText, 500)
      : '(无快照)'

    return `### 操作 ${index + 1}: ${action.description}
- **时间**: ${new Date(action.timestamp * 1000).toLocaleTimeString('zh-CN', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
- **操作类型**: ${action.type}
- **目标元素**: ${action.target.selector} ${action.target.text ? `"${action.target.text.substring(0, 50)}"` : ''}
${action.target.value ? `- **输入值**: ${action.target.value}` : ''}
- **页面 URL**: ${action.pageUrl}
- **触发的请求** (${triggeredRequests.length} 个):
${relatedRequests || '  (无关联请求)'}
- **操作前页面内容摘要**:
\`\`\`
${beforeText}
\`\`\`
- **操作后页面内容摘要**:
\`\`\`
${afterText}
\`\`\``
  }).join('\n\n')

  return `## 用户操作时间线（共 ${operationSteps.length} 步）

以下是用户在监控期间执行的操作步骤，包括每个操作触发的 API 请求以及操作前后的页面变化：

${stepSummaries}`
}

function truncate(text: string | null, maxLen: number): string {
  if (!text) return ''
  const cleaned = text.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '')
  if (cleaned.length <= maxLen) return cleaned
  return cleaned.substring(0, maxLen) + '\n... (已截断，原始长度: ' + text.length + ')'
}
