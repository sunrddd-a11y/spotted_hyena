import type { Message, MonitorStatus, CapturedRequest, AnalysisResult, AnalysisHistoryEntry } from './types'

export async function sendMessage(message: Message): Promise<any> {
  return chrome.runtime.sendMessage(message)
}

export async function startMonitor(tabId: number): Promise<MonitorStatus> {
  return sendMessage({ type: 'START_MONITOR', tabId })
}

export async function stopMonitor(): Promise<CapturedRequest[]> {
  return sendMessage({ type: 'STOP_MONITOR' })
}

export async function getStatus(): Promise<MonitorStatus> {
  return sendMessage({ type: 'GET_STATUS' })
}

export async function requestAnalyze(userPrompt?: string): Promise<{ success: boolean; error?: string }> {
  return sendMessage({ type: 'ANALYZE', userPrompt })
}

export async function getRequests(): Promise<CapturedRequest[]> {
  return sendMessage({ type: 'GET_REQUESTS' })
}

export async function getHistory(): Promise<AnalysisHistoryEntry[]> {
  return sendMessage({ type: 'GET_HISTORY' })
}

export async function deleteHistory(historyId: string): Promise<void> {
  return sendMessage({ type: 'DELETE_HISTORY', historyId })
}

export async function loadHistoryItem(historyId: string): Promise<AnalysisResult | null> {
  return sendMessage({ type: 'LOAD_HISTORY_ITEM', historyId })
}

export async function exportScreenshots(historyId: string): Promise<{ ok: boolean; count: number }> {
  return sendMessage({ type: 'EXPORT_SCREENSHOTS', historyId })
}
