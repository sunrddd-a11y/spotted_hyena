import type { CapturedRequest, PageInfo, OperationStep } from '../types'

export function buildSystemPrompt(): string {
  return `You are a professional Web frontend and backend API analysis expert. Your task is to analyze all API requests during webpage loading, explain in detail how the data returned by each API is used by the page, and ultimately help developers understand the backend data that the page rendering depends on.

You also need to analyze the API requests triggered by each user action step, how the API response data is reflected in page changes, and establish a complete correlation chain of "User Action → API Request → Response Data → Page Rendering".

Please output the analysis report in English, using Markdown format, with clear structure and detailed content.`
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

    return `### Request ${index + 1}
- **URL**: ${req.url}
- **Method**: ${req.method}
- **Status**: ${req.status} ${req.statusText}
- **MIME Type**: ${req.mimeType}
- **Resource Type**: ${req.resourceType}
- **Duration**: ${req.timing.duration.toFixed(0)}ms
- **Request Headers**: ${JSON.stringify(req.requestHeaders, null, 2)}
- **Response Headers**: ${JSON.stringify(req.responseHeaders, null, 2)}
${reqBody ? `- **Request Body**:\n\`\`\`json\n${reqBody}\n\`\`\`` : '- **Request Body**: None'}
${resBody ? `- **Response Body**:\n\`\`\`json\n${resBody}\n\`\`\`` : '- **Response Body**: Unable to retrieve'}`
  }).join('\n\n')

  const operationSection = buildOperationSection(operationSteps, requests)

  return `Please analyze all the API requests captured during the webpage loading process below and generate a detailed analysis document.

## Page Information
- **URL**: ${pageInfo.url}
- **Title**: ${pageInfo.title}

## Captured API Requests (${requests.length} total)

${requestSummaries}

${operationSection}

---

Please output the analysis document following this structure:

# Page API Dependency Analysis Report

## 1. Page Overview
Briefly describe the page functionality and overall architecture.

## 2. API Summary
List all API endpoints in a table: endpoint URL, request method, purpose description, whether it is a critical rendering API.

## 3. Detailed API Analysis
For each API endpoint, provide detailed analysis including:
1. **Endpoint URL and Method**
2. **Request Parameter Analysis**: Parse the meaning of request parameters
3. **Response Data Structure**: Detailed JSON structure analysis, explaining the meaning and data type of each field
4. **Data Usage**: Where on the page the returned data is used (inferred)
5. **Key Field Description**: Annotate key business fields

## 4. Data Format Transformation Analysis
**Focus on analyzing** the format transformations that raw backend data may undergo when displayed on the frontend, including but not limited to:
- **Time Formats**: e.g., Unix timestamp (1609459200) → "2021-01-01 08:00:00", ISO 8601 → local time, relative time ("3 minutes ago")
- **Number Formats**: e.g., cents → dollars (100 → "$1.00"), bytes → KB/MB, decimal places, thousands separators
- **Enum/Status Code Mapping**: e.g., status: 1 → "Published", type: "draft" → "Draft", boolean → "Yes/No"
- **Image/File URL Assembly**: e.g., relative path + CDN domain, adding image processing params (cropping/watermark)
- **Text Processing**: e.g., HTML escape/unescape, Markdown rendering, rich text processing, truncation
- **Data Aggregation/Calculation**: e.g., concatenating multiple fields into display text, percentage calculations, sorting/grouping
- **Null/Default Value Handling**: e.g., null → "--", empty array → "No data"

For each API, list discovered format transformations in a table:

| Field Path | Raw Value Example | Inferred Display Format | Transformation Method |
|-----------|-------------------|------------------------|----------------------|

## 5. Data Dependencies
Analyze dependencies between APIs (e.g., API B's request parameters come from API A's response).

**Use Mermaid flowchart syntax** to depict API dependencies, wrapped in a \`\`\`mermaid code block. Use short API names for nodes (e.g., "GET /api/user"), and label edges with the dependent fields. Example format:
\`\`\`mermaid
graph LR
  A["GET /api/config"] -->|"configId"| B["POST /api/data"]
  A -->|"token"| C["GET /api/user"]
  B -->|"dataId"| D["GET /api/detail"]
\`\`\`

In addition to the Mermaid diagram, also explain key dependency chains in text.

## 6. Page Rendering Flow
Describe the data flow from page loading to rendering completion, explaining how each API's data is ultimately presented on the page.
${operationSteps && operationSteps.length > 0 ? `
## 7. Operation-Data-Rendering Correlation Analysis
**Focus on analyzing** the correlation between each user action step and API requests, response data, and page rendering.

For each action step, explain in detail:
1. **What the user did**: action type, target element
2. **Which API requests were triggered**: list the associated endpoints
3. **Key data fields in API response**: important fields and their values
4. **How data maps to page UI elements**: response fields → page display locations
5. **What format transformations occurred**: raw data → display format transformation process

Summarize in a table:

| Action Step | Triggered API | Key Response Fields | Page Display Location | Format Transformation |
|------------|---------------|--------------------|-----------------------|----------------------|

## 8. Summary and Recommendations` : `
## 7. Summary and Recommendations`}
Summarize the page's API dependencies and propose potential optimization suggestions.${customPrompt ? `

---

## User Additional Requirements
${customPrompt}

Please fully consider the user's additional requirements in the above analysis and reflect them in the relevant sections.` : ''}`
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
        return `  - Request #${reqIndex + 1}: ${req.method} ${req.url} (${req.status})`
      })
      .filter(Boolean)
      .join('\n')

    const beforeText = snapshotBefore
      ? truncate(snapshotBefore.visibleText, 500)
      : '(no snapshot)'

    const afterText = snapshotAfter
      ? truncate(snapshotAfter.visibleText, 500)
      : '(no snapshot)'

    const desc = (action as any).descriptionEn || action.description

    return `### Action ${index + 1}: ${desc}
- **Time**: ${new Date(action.timestamp * 1000).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
- **Action Type**: ${action.type}
- **Target Element**: ${action.target.selector} ${action.target.text ? `"${action.target.text.substring(0, 50)}"` : ''}
${action.target.value ? `- **Input Value**: ${action.target.value}` : ''}
- **Page URL**: ${action.pageUrl}
- **Triggered Requests** (${triggeredRequests.length}):
${relatedRequests || '  (no associated requests)'}
- **Page Content Before Action**:
\`\`\`
${beforeText}
\`\`\`
- **Page Content After Action**:
\`\`\`
${afterText}
\`\`\``
  }).join('\n\n')

  return `## User Operation Timeline (${operationSteps.length} steps)

The following are the user's action steps during monitoring, including API requests triggered by each action and page changes before and after:

${stepSummaries}`
}

function truncate(text: string | null, maxLen: number): string {
  if (!text) return ''
  const cleaned = text.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '')
  if (cleaned.length <= maxLen) return cleaned
  return cleaned.substring(0, maxLen) + '\n... (truncated, original length: ' + text.length + ')'
}
