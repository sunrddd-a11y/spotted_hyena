export interface CapturedRequest {
  id: string
  url: string
  method: string
  status: number
  statusText: string
  requestHeaders: Record<string, string>
  responseHeaders: Record<string, string>
  requestBody: string | null
  responseBody: string | null
  mimeType: string
  resourceType: string
  timing: {
    startTime: number
    duration: number
  }
}

export interface UserAction {
  id: string
  timestamp: number
  type: 'click' | 'input' | 'change' | 'submit' | 'keydown' | 'navigation'
  target: {
    tag: string
    id: string
    className: string
    text: string
    value?: string
    selector: string
    ariaLabel?: string
  }
  pageUrl: string
  description: string
  descriptionEn?: string
}

export interface PageSnapshot {
  timestamp: number
  url: string
  title: string
  visibleText: string
  domSummary: string
}

export interface OperationStep {
  action: UserAction
  triggeredRequests: string[]
  snapshotBefore?: PageSnapshot
  snapshotAfter?: PageSnapshot
  screenshot?: string
}

export interface AiConfig {
  provider: 'openai' | 'anthropic'
  baseUrl: string
  apiKey: string
  model: string
}

export interface ExportConfig {
  dataDir: string  // storage directory for screenshots, analysis results, and history (relative to Downloads folder)
}

export interface PageInfo {
  url: string
  title: string
}

export interface AnalysisResult {
  id: string
  pageUrl: string
  pageTitle: string
  timestamp: string
  markdown: string
  requests: CapturedRequest[]
  operationSteps: OperationStep[]
}

export interface AnalysisHistoryEntry {
  id: string
  pageUrl: string
  pageTitle: string
  timestamp: string
  requestCount: number
  actionCount: number
}

// Message types between popup/analysis page and service worker
export type MessageType =
  | 'START_MONITOR'
  | 'STOP_MONITOR'
  | 'GET_STATUS'
  | 'ANALYZE'
  | 'GET_REQUESTS'
  | 'USER_ACTION'
  | 'PAGE_SNAPSHOT'
  | 'GET_HISTORY'
  | 'DELETE_HISTORY'
  | 'LOAD_HISTORY_ITEM'
  | 'EXPORT_SCREENSHOTS'

export interface Message {
  type: MessageType
  tabId?: number
  userPrompt?: string
  userAction?: UserAction
  pageSnapshot?: PageSnapshot
  historyId?: string
}

export interface MonitorStatus {
  active: boolean
  tabId: number | null
  requestCount: number
  actionCount: number
  isAnalyzing: boolean
  analysisStartTime: number | null  // Date.now() when analysis started
}
