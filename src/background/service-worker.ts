import type { CapturedRequest, MonitorStatus, Message, UserAction, PageSnapshot, OperationStep } from '../shared/types'
import {
  loadAiConfig, saveAnalysisResult,
  saveSessionState, loadSessionState,
  saveCapturedRequests, setAnalyzingState,
  loadAnalysisHistory, loadAnalysisHistoryItem, deleteAnalysisHistoryItem,
  loadExportConfig
} from '../shared/storage'
import { analyzeRequests } from '../shared/ai/client'
import { t, loadLocale, setLocale } from '../shared/i18n'
import type { Locale } from '../shared/i18n/types'

// ===== State =====
let monitoringTabId: number | null = null
const pendingRequests = new Map<string, Partial<CapturedRequest>>()
let capturedRequests: CapturedRequest[] = []
let userActions: UserAction[] = []
let pageSnapshots: PageSnapshot[] = []
let isAnalyzing = false
let analysisStartTime: number | null = null
let screenshotTimers: ReturnType<typeof setTimeout>[] = []

// Allow popup / analysis page to access session storage
chrome.storage.session.setAccessLevel({ accessLevel: 'TRUSTED_AND_UNTRUSTED_CONTEXTS' })

// ===== Restore state on service worker startup =====
async function restoreState() {
  await loadLocale()
  const state = await loadSessionState()
  capturedRequests = state.capturedRequests
  isAnalyzing = state.isAnalyzing
  userActions = state.userActions
  pageSnapshots = state.pageSnapshots

  // If we were monitoring a tab, verify it's still alive
  if (state.monitoringTabId !== null) {
    try {
      await chrome.tabs.get(state.monitoringTabId)
      // Tab exists, but debugger connection is lost after SW restart
      // Mark as no longer monitoring — user needs to re-start
      monitoringTabId = null
    } catch {
      // Tab no longer exists
      monitoringTabId = null
    }
    await persistState()
  }
}

restoreState()

// Sync locale when user changes language
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.ui_locale) {
    setLocale(changes.ui_locale.newValue as Locale)
  }
})

// ===== Persist state helper =====
async function persistState() {
  await saveSessionState(capturedRequests, monitoringTabId, isAnalyzing, userActions, pageSnapshots)
}

// ===== Debugger Event Handling =====
chrome.debugger.onEvent.addListener((source, method, params: any) => {
  if (source.tabId !== monitoringTabId) return

  switch (method) {
    case 'Network.requestWillBeSent':
      handleRequestWillBeSent(params)
      break
    case 'Network.responseReceived':
      handleResponseReceived(params)
      break
    case 'Network.loadingFinished':
      handleLoadingFinished(source.tabId, params)
      break
    case 'Network.loadingFailed':
      handleLoadingFailed(params)
      break
  }
})

function handleRequestWillBeSent(params: any) {
  const { requestId, request, timestamp, type } = params
  pendingRequests.set(requestId, {
    id: requestId,
    url: request.url,
    method: request.method,
    requestHeaders: flattenHeaders(request.headers),
    requestBody: request.postData || null,
    resourceType: type || 'Other',
    timing: { startTime: timestamp, duration: 0 },
    status: 0,
    statusText: '',
    responseHeaders: {},
    responseBody: null,
    mimeType: ''
  })
}

function handleResponseReceived(params: any) {
  const { requestId, response, type } = params
  const req = pendingRequests.get(requestId)
  if (!req) return

  req.status = response.status
  req.statusText = response.statusText
  req.mimeType = response.mimeType
  req.responseHeaders = flattenHeaders(response.headers)
  if (type) req.resourceType = type
}

async function handleLoadingFinished(tabId: number, params: any) {
  const { requestId, timestamp } = params
  const req = pendingRequests.get(requestId)
  if (!req) return

  // Calculate duration
  if (req.timing) {
    req.timing.duration = (timestamp - req.timing.startTime) * 1000
  }

  // Try to get response body
  try {
    const result: any = await chrome.debugger.sendCommand(
      { tabId },
      'Network.getResponseBody',
      { requestId }
    )
    req.responseBody = result.body || null
  } catch {
    // Some requests may not have a body (e.g., 204, redirects)
    req.responseBody = null
  }

  // Move from pending to captured
  pendingRequests.delete(requestId)
  capturedRequests.push(req as CapturedRequest)
}

function handleLoadingFailed(params: any) {
  const { requestId } = params
  const req = pendingRequests.get(requestId)
  if (!req) return

  req.status = 0
  req.statusText = 'Failed'
  pendingRequests.delete(requestId)
  capturedRequests.push(req as CapturedRequest)
}

function flattenHeaders(headers: Record<string, string> | undefined): Record<string, string> {
  if (!headers) return {}
  const result: Record<string, string> = {}
  for (const [key, value] of Object.entries(headers)) {
    result[key.toLowerCase()] = String(value)
  }
  return result
}

// ===== Screenshot capture via CDP =====
async function captureScreenshot(tabId: number): Promise<string | null> {
  try {
    const result: any = await chrome.debugger.sendCommand(
      { tabId },
      'Page.captureScreenshot',
      { format: 'jpeg', quality: 40 }
    )
    return result.data || null
  } catch {
    return null
  }
}

function scheduleScreenshot(tabId: number, actionId: string) {
  const timer = setTimeout(async () => {
    const screenshot = await captureScreenshot(tabId)
    if (screenshot) {
      // Find the action and attach the screenshot
      const action = userActions.find(a => a.id === actionId)
      if (action) {
        // Store screenshot keyed by action id for later correlation
        (action as any)._screenshot = screenshot
      }
    }
  }, 800)
  screenshotTimers.push(timer)
}

// ===== Notify content script of monitoring state =====
async function notifyContentScript(tabId: number, start: boolean) {
  if (start) {
    // Always inject programmatically — no manifest content_scripts
    try {
      await chrome.scripting.executeScript({
        target: { tabId },
        files: ['content/tracker.js']
      })
    } catch {
      // Can't inject (e.g., chrome:// page, restricted page) — silently ignore
    }
    // Send explicit TRACKER_START so re-injected (already loaded) scripts activate
    try {
      await chrome.tabs.sendMessage(tabId, { type: 'TRACKER_START' })
    } catch {
      // Content script may not be ready yet
    }
  } else {
    try {
      await chrome.tabs.sendMessage(tabId, { type: 'TRACKER_STOP' })
    } catch {
      // Content script may not be loaded
    }
  }
}

// ===== Monitor Control =====
async function startMonitoring(tabId: number): Promise<MonitorStatus> {
  if (monitoringTabId !== null) {
    await stopMonitoring()
  }

  monitoringTabId = tabId
  pendingRequests.clear()
  capturedRequests = []
  userActions = []
  pageSnapshots = []

  try {
    // Detach first in case a previous debugger session is still attached
    try { await chrome.debugger.detach({ tabId }) } catch { /* not attached */ }
    await chrome.debugger.attach({ tabId }, '1.3')
    await chrome.debugger.sendCommand({ tabId }, 'Network.enable', {})
    await chrome.debugger.sendCommand({ tabId }, 'Page.enable', {})
    await notifyContentScript(tabId, true)
    await persistState()
    return getMonitorStatus()
  } catch (err: any) {
    monitoringTabId = null
    await persistState()
    throw new Error('Failed to attach debugger: ' + err.message)
  }
}

async function stopMonitoring(): Promise<CapturedRequest[]> {
  if (monitoringTabId === null) return capturedRequests

  const tabId = monitoringTabId
  monitoringTabId = null

  // Clear screenshot timers
  screenshotTimers.forEach(t => clearTimeout(t))
  screenshotTimers = []

  await notifyContentScript(tabId, false)

  try {
    await chrome.debugger.detach({ tabId })
  } catch {
    // Tab may already be closed
  }

  // Move any remaining pending requests
  for (const req of pendingRequests.values()) {
    capturedRequests.push(req as CapturedRequest)
  }
  pendingRequests.clear()

  // Persist captured requests to session storage so they survive SW restart
  await persistState()

  return capturedRequests
}

function getMonitorStatus(): MonitorStatus {
  return {
    active: monitoringTabId !== null,
    tabId: monitoringTabId,
    requestCount: capturedRequests.length + pendingRequests.size,
    actionCount: userActions.length,
    isAnalyzing,
    analysisStartTime
  }
}

// ===== Filter API Requests =====
function filterApiRequests(requests: CapturedRequest[]): CapturedRequest[] {
  const staticTypes = new Set([
    'Stylesheet', 'Script', 'Image', 'Media', 'Font', 'Other'
  ])
  const staticExtensions = /\.(js|css|png|jpg|jpeg|gif|svg|ico|woff|woff2|ttf|eot|map)(\?|$)/i

  return requests.filter(req => {
    // Keep XHR/Fetch type requests
    if (req.resourceType === 'XHR' || req.resourceType === 'Fetch') return true

    // Filter out known static resources
    if (staticTypes.has(req.resourceType)) return false
    if (staticExtensions.test(req.url)) return false

    // Keep requests with JSON response
    if (req.mimeType?.includes('json')) return true
    if (req.mimeType?.includes('xml')) return true

    // Keep document requests (main page HTML)
    if (req.resourceType === 'Document') return true

    return false
  })
}

// ===== Build Operation Steps (correlate actions with requests) =====
function buildOperationSteps(
  actions: UserAction[],
  requests: CapturedRequest[],
  snapshots: PageSnapshot[]
): OperationStep[] {
  const TIME_WINDOW = 2 // seconds - requests within 2s after action are considered triggered by it

  return actions.map(action => {
    const actionTime = action.timestamp

    // Find requests triggered within the time window after this action
    const triggeredRequests = requests
      .filter(req => {
        const reqStart = req.timing.startTime
        return reqStart >= actionTime && reqStart <= actionTime + TIME_WINDOW
      })
      .map(req => req.id)

    // Find the closest snapshot before and after the action
    const snapshotsBefore = snapshots.filter(s => s.timestamp <= actionTime)
    const snapshotsAfter = snapshots.filter(s => s.timestamp > actionTime)

    const snapshotBefore = snapshotsBefore.length > 0
      ? snapshotsBefore[snapshotsBefore.length - 1]
      : undefined

    const snapshotAfter = snapshotsAfter.length > 0
      ? snapshotsAfter[0]
      : undefined

    // Get screenshot if attached to this action
    const screenshot = (action as any)._screenshot || undefined

    return {
      action,
      triggeredRequests,
      snapshotBefore,
      snapshotAfter,
      screenshot
    }
  })
}

// ===== AI Analysis =====
async function runAnalysis(customPrompt?: string): Promise<{ success: boolean; error?: string }> {
  const config = await loadAiConfig()
  if (!config) {
    return { success: false, error: t('error.noAiConfig') }
  }
  if (!config.apiKey) {
    return { success: false, error: t('error.noApiKey') }
  }

  const apiRequests = filterApiRequests(capturedRequests)
  if (apiRequests.length === 0) {
    return { success: false, error: t('error.noRequests') }
  }

  // Get page info from the tab
  let pageInfo = { url: '', title: '' }
  if (capturedRequests.length > 0) {
    // Use the first document request URL or the first request URL
    const docReq = capturedRequests.find(r => r.resourceType === 'Document')
    pageInfo.url = docReq?.url || capturedRequests[0].url
  }

  try {
    // Try to get the tab title
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true })
    if (tabs[0]) {
      pageInfo.url = tabs[0].url || pageInfo.url
      pageInfo.title = tabs[0].title || ''
    }
  } catch {
    // Ignore
  }

  // Build operation steps
  const operationSteps = buildOperationSteps(userActions, apiRequests, pageSnapshots)

  // Mark analyzing state BEFORE the async call
  isAnalyzing = true
  analysisStartTime = Date.now()
  await setAnalyzingState(true)

  try {
    const markdown = await analyzeRequests(config, apiRequests, pageInfo, customPrompt, operationSteps)

    const result = {
      id: `analysis-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
      pageUrl: pageInfo.url,
      pageTitle: pageInfo.title,
      timestamp: new Date().toISOString(),
      markdown,
      requests: apiRequests,
      operationSteps
    }

    await saveAnalysisResult(result)

    // Auto-export data to configured storage directory
    try {
      await exportAllData(result.id)
    } catch { /* export failure should not block analysis */ }

    return { success: true }
  } catch (err: any) {
    return { success: false, error: err.message || t('error.aiFailed') }
  } finally {
    isAnalyzing = false
    analysisStartTime = null
    await setAnalyzingState(false)
  }
}

// ===== Export All Data =====
async function exportAllData(historyId: string): Promise<{ ok: boolean; count: number }> {
  const item = await loadAnalysisHistoryItem(historyId)
  if (!item) return { ok: false, count: 0 }

  const config = await loadExportConfig()
  const dir = config.dataDir || 'spotted-hyena'
  const dateStr = new Date(item.timestamp).toISOString().replace(/[:.]/g, '-').substring(0, 19)
  const title = (item.pageTitle || 'report').replace(/[^a-zA-Z0-9\u4e00-\u9fff]/g, '_').substring(0, 30)
  const folder = `${dir}/${dateStr}-${title}`

  let count = 0

  // 1. Export markdown report
  try {
    const mdBlob = new Blob([item.markdown], { type: 'text/markdown;charset=utf-8' })
    const mdUrl = URL.createObjectURL(mdBlob)
    await chrome.downloads.download({ url: mdUrl, filename: `${folder}/report.md`, saveAs: false })
    count++
  } catch { /* skip */ }

  // 2. Export request data as JSON
  try {
    const reqJson = JSON.stringify(item.requests, null, 2)
    const reqBlob = new Blob([reqJson], { type: 'application/json;charset=utf-8' })
    const reqUrl = URL.createObjectURL(reqBlob)
    await chrome.downloads.download({ url: reqUrl, filename: `${folder}/requests.json`, saveAs: false })
    count++
  } catch { /* skip */ }

  // 3. Export operation steps (without screenshots) as JSON
  if (item.operationSteps?.length) {
    try {
      const stepsWithoutScreenshots = item.operationSteps.map(s => ({
        action: s.action,
        triggeredRequests: s.triggeredRequests,
        snapshotBefore: s.snapshotBefore,
        snapshotAfter: s.snapshotAfter,
        hasScreenshot: !!s.screenshot
      }))
      const stepsJson = JSON.stringify(stepsWithoutScreenshots, null, 2)
      const stepsBlob = new Blob([stepsJson], { type: 'application/json;charset=utf-8' })
      const stepsUrl = URL.createObjectURL(stepsBlob)
      await chrome.downloads.download({ url: stepsUrl, filename: `${folder}/operations.json`, saveAs: false })
      count++
    } catch { /* skip */ }
  }

  // 4. Export screenshots
  if (item.operationSteps) {
    for (let i = 0; i < item.operationSteps.length; i++) {
      const step = item.operationSteps[i]
      if (!step.screenshot) continue
      const dataUrl = 'data:image/jpeg;base64,' + step.screenshot
      const filename = `${folder}/screenshots/step-${String(i + 1).padStart(2, '0')}-${step.action.type}.jpg`
      try {
        await chrome.downloads.download({ url: dataUrl, filename, saveAs: false })
        count++
      } catch { /* skip */ }
    }
  }

  // 5. Export history index (all history entries)
  try {
    const history = await loadAnalysisHistory()
    const historyJson = JSON.stringify(history, null, 2)
    const historyBlob = new Blob([historyJson], { type: 'application/json;charset=utf-8' })
    const historyUrl = URL.createObjectURL(historyBlob)
    await chrome.downloads.download({ url: historyUrl, filename: `${dir}/history.json`, saveAs: false })
    count++
  } catch { /* skip */ }

  return { ok: true, count }
}

// ===== Message Listener =====
chrome.runtime.onMessage.addListener((message: Message, sender, sendResponse) => {
  const handleAsync = async () => {
    switch (message.type) {
      case 'START_MONITOR':
        if (!message.tabId) {
          return { error: 'tabId is required' }
        }
        try {
          return await startMonitoring(message.tabId)
        } catch (err: any) {
          return { error: err.message }
        }

      case 'STOP_MONITOR':
        return await stopMonitoring()

      case 'GET_STATUS':
        return getMonitorStatus()

      case 'ANALYZE':
        return await runAnalysis(message.userPrompt)

      case 'GET_REQUESTS':
        return capturedRequests

      case 'USER_ACTION':
        if (monitoringTabId !== null && message.userAction) {
          userActions.push(message.userAction)
          // Schedule screenshot capture
          scheduleScreenshot(monitoringTabId, message.userAction.id)
        }
        return { ok: true }

      case 'PAGE_SNAPSHOT':
        if (monitoringTabId !== null && message.pageSnapshot) {
          pageSnapshots.push(message.pageSnapshot)
        }
        return { ok: true }

      case 'GET_HISTORY':
        return await loadAnalysisHistory()

      case 'DELETE_HISTORY':
        if (message.historyId) {
          await deleteAnalysisHistoryItem(message.historyId)
        }
        return { ok: true }

      case 'LOAD_HISTORY_ITEM':
        if (message.historyId) {
          return await loadAnalysisHistoryItem(message.historyId)
        }
        return null

      case 'EXPORT_SCREENSHOTS':
        if (message.historyId) {
          return await exportAllData(message.historyId)
        }
        return { error: 'historyId is required' }

      default:
        return { error: 'Unknown message type' }
    }
  }

  handleAsync().then(sendResponse).catch(err => {
    sendResponse({ error: err.message })
  })

  return true // Keep the message channel open for async response
})

// Clean up when a tab is closed
chrome.tabs.onRemoved.addListener(async (tabId) => {
  if (tabId === monitoringTabId) {
    monitoringTabId = null
    pendingRequests.clear()
    screenshotTimers.forEach(t => clearTimeout(t))
    screenshotTimers = []
    await persistState()
  }
})

// Clean up when debugger is detached (e.g., user closes DevTools banner)
chrome.debugger.onDetach.addListener(async (source) => {
  if (source.tabId === monitoringTabId) {
    monitoringTabId = null
    await persistState()
  }
})
