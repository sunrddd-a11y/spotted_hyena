import type { AiConfig, ExportConfig, AnalysisResult, AnalysisHistoryEntry, CapturedRequest, UserAction, PageSnapshot } from './types'

const STORAGE_KEYS = {
  AI_CONFIG: 'ai_config',
  EXPORT_CONFIG: 'export_config',
  ANALYSIS_RESULT: 'analysis_result',         // legacy: latest result (kept for compat)
  ANALYSIS_HISTORY: 'analysis_history',       // AnalysisHistoryEntry[]
  ANALYSIS_ITEM_PREFIX: 'analysis_item_'      // per-item: analysis_item_{id}
} as const

const SESSION_KEYS = {
  CAPTURED_REQUESTS: 'captured_requests',
  MONITORING_TAB_ID: 'monitoring_tab_id',
  IS_ANALYZING: 'is_analyzing',
  USER_ACTIONS: 'user_actions',
  PAGE_SNAPSHOTS: 'page_snapshots'
} as const

// ===== Local storage (persistent) =====

export async function saveAiConfig(config: AiConfig): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.AI_CONFIG]: config })
}

export async function loadAiConfig(): Promise<AiConfig | null> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.AI_CONFIG)
  return result[STORAGE_KEYS.AI_CONFIG] || null
}

export async function saveExportConfig(config: ExportConfig): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.EXPORT_CONFIG]: config })
}

export async function loadExportConfig(): Promise<ExportConfig> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.EXPORT_CONFIG)
  return result[STORAGE_KEYS.EXPORT_CONFIG] || { dataDir: 'spotted-hyena' }
}

// ===== Analysis Result (single latest - kept for backward compat) =====

export async function saveAnalysisResult(result: AnalysisResult): Promise<void> {
  // Save as latest result
  await chrome.storage.local.set({ [STORAGE_KEYS.ANALYSIS_RESULT]: result })

  // Also save to history
  const itemKey = STORAGE_KEYS.ANALYSIS_ITEM_PREFIX + result.id
  await chrome.storage.local.set({ [itemKey]: result })

  // Update history index
  const history = await loadAnalysisHistory()
  // Remove existing entry with same id if any
  const filtered = history.filter(h => h.id !== result.id)
  filtered.unshift({
    id: result.id,
    pageUrl: result.pageUrl,
    pageTitle: result.pageTitle,
    timestamp: result.timestamp,
    requestCount: result.requests.length,
    actionCount: result.operationSteps?.length || 0
  })
  // Keep max 50 entries
  const trimmed = filtered.slice(0, 50)
  await chrome.storage.local.set({ [STORAGE_KEYS.ANALYSIS_HISTORY]: trimmed })
}

export async function loadAnalysisResult(): Promise<AnalysisResult | null> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.ANALYSIS_RESULT)
  return result[STORAGE_KEYS.ANALYSIS_RESULT] || null
}

// ===== Analysis History =====

export async function loadAnalysisHistory(): Promise<AnalysisHistoryEntry[]> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.ANALYSIS_HISTORY)
  return result[STORAGE_KEYS.ANALYSIS_HISTORY] || []
}

export async function loadAnalysisHistoryItem(id: string): Promise<AnalysisResult | null> {
  const itemKey = STORAGE_KEYS.ANALYSIS_ITEM_PREFIX + id
  const result = await chrome.storage.local.get(itemKey)
  return result[itemKey] || null
}

export async function deleteAnalysisHistoryItem(id: string): Promise<void> {
  const itemKey = STORAGE_KEYS.ANALYSIS_ITEM_PREFIX + id
  await chrome.storage.local.remove(itemKey)

  const history = await loadAnalysisHistory()
  const filtered = history.filter(h => h.id !== id)
  await chrome.storage.local.set({ [STORAGE_KEYS.ANALYSIS_HISTORY]: filtered })
}

// ===== Session storage (survives service worker restart, clears on browser close) =====

export async function saveSessionState(
  capturedRequests: CapturedRequest[],
  monitoringTabId: number | null,
  isAnalyzing: boolean,
  userActions: UserAction[],
  pageSnapshots: PageSnapshot[]
): Promise<void> {
  await chrome.storage.session.set({
    [SESSION_KEYS.CAPTURED_REQUESTS]: capturedRequests,
    [SESSION_KEYS.MONITORING_TAB_ID]: monitoringTabId,
    [SESSION_KEYS.IS_ANALYZING]: isAnalyzing,
    [SESSION_KEYS.USER_ACTIONS]: userActions,
    [SESSION_KEYS.PAGE_SNAPSHOTS]: pageSnapshots
  })
}

export async function loadSessionState(): Promise<{
  capturedRequests: CapturedRequest[]
  monitoringTabId: number | null
  isAnalyzing: boolean
  userActions: UserAction[]
  pageSnapshots: PageSnapshot[]
}> {
  const result = await chrome.storage.session.get([
    SESSION_KEYS.CAPTURED_REQUESTS,
    SESSION_KEYS.MONITORING_TAB_ID,
    SESSION_KEYS.IS_ANALYZING,
    SESSION_KEYS.USER_ACTIONS,
    SESSION_KEYS.PAGE_SNAPSHOTS
  ])
  return {
    capturedRequests: result[SESSION_KEYS.CAPTURED_REQUESTS] || [],
    monitoringTabId: result[SESSION_KEYS.MONITORING_TAB_ID] ?? null,
    isAnalyzing: result[SESSION_KEYS.IS_ANALYZING] || false,
    userActions: result[SESSION_KEYS.USER_ACTIONS] || [],
    pageSnapshots: result[SESSION_KEYS.PAGE_SNAPSHOTS] || []
  }
}

export async function saveCapturedRequests(requests: CapturedRequest[]): Promise<void> {
  await chrome.storage.session.set({ [SESSION_KEYS.CAPTURED_REQUESTS]: requests })
}

export async function setAnalyzingState(isAnalyzing: boolean): Promise<void> {
  await chrome.storage.session.set({ [SESSION_KEYS.IS_ANALYZING]: isAnalyzing })
}
