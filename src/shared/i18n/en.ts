import type { Messages } from './types'

export const messages: Messages = {
  // popup/App.vue
  'app.subtitle': 'API Analysis Assistant',
  'tab.monitor': 'Monitor',
  'tab.history': 'History',
  'tab.aiConfig': 'AI Config',
  'error.noTab': 'Cannot access current tab',
  'error.startFailed': 'Failed to start monitoring',
  'error.stopFailed': 'Failed to stop monitoring',
  'error.analyzeFailed': 'Analysis failed',
  'error.requestFailed': 'Analysis request failed',

  // MonitorControl.vue
  'monitor.status.active': 'Monitoring',
  'monitor.status.ready': 'Ready',
  'monitor.status.inactive': 'Not started',
  'monitor.requests': 'requests',
  'monitor.actions': 'actions',
  'monitor.btn.start': 'Start Monitor',
  'monitor.btn.stop': 'Stop Monitor',
  'monitor.btn.restart': 'Restart',
  'monitor.btn.analyze': 'AI Analyze',
  'monitor.btn.viewReport': 'View Report',
  'monitor.prompt.label': 'Additional Prompt',
  'monitor.prompt.optional': '(optional)',
  'monitor.prompt.placeholder': 'e.g., Focus on authentication APIs; This is an e-commerce order page, pay attention to price calculation logic...',
  'monitor.analyzing': 'AI is analyzing...',
  'monitor.analyzingTime': 'Elapsed',
  'monitor.hint.initial': 'Click "Start Monitor" then interact with the page to capture all requests and user actions',
  'monitor.hint.ready': 'Click "AI Analyze" to generate a report, or "Restart" to recapture',

  // HistoryList.vue
  'history.empty': 'No history records',
  'history.requests': 'requests',
  'history.actions': 'actions',
  'history.delete': 'Delete',

  // ApiConfig.vue
  'config.provider': 'Model Provider',
  'config.providerOpenai': 'OpenAI Compatible',
  'config.apiKey': 'API Key',
  'config.apiKeyPlaceholder': 'Enter API Key',
  'config.model': 'Model Name',
  'config.saved': 'Saved',
  'config.save': 'Save Config',

  // DataExportConfig.vue
  'export.title': 'Data Storage Directory',
  'export.desc': 'Storage location for screenshots, analysis reports and history records',
  'export.pathLabel': 'Storage Path',
  'export.resetPath': 'Reset to default path',
  'export.pathHint': 'Path is relative to browser downloads directory. e.g., <code>spotted-hyena</code> saves to<br/><code>Downloads/spotted-hyena/</code>. Auto-saved after analysis.',
  'export.saved': 'Saved',
  'export.save': 'Save Config',
  'export.screenshots': 'Screenshots',
  'export.reports': 'Reports',
  'export.historyRecords': 'History',

  // analysis/App.vue
  'analysis.title': 'Spotted Hyena - Analysis Report',
  'analysis.exportBtn': 'Export Data',
  'analysis.exporting': 'Exporting...',
  'analysis.empty': 'No analysis results',
  'analysis.emptyHint': 'Start monitoring in the extension popup and run AI analysis first',
  'analysis.exportDone': 'Exported {0} files',
  'analysis.exportNone': 'No data to export',
  'analysis.exportFailed': 'Export failed',
  'analysis.tabRequests': 'Requests',
  'analysis.tabOperations': 'Operations',

  // RequestList.vue
  'requests.title': 'Captured API Requests',
  'requests.fullUrl': 'Full URL',
  'requests.requestHeaders': 'Request Headers',
  'requests.requestBody': 'Request Body',
  'requests.responseHeaders': 'Response Headers',
  'requests.responseBody': 'Response Body',

  // OperationTimeline.vue
  'timeline.title': 'Operation Timeline',
  'timeline.empty': 'No operation records',
  'timeline.requestCount': '{0} requests',
  'timeline.triggeredRequests': 'Triggered Requests',
  'timeline.pageChanges': 'Page Changes',
  'timeline.snapshotBefore': 'Before:',
  'timeline.snapshotAfter': 'After:',
  'timeline.screenshot': 'Screenshot',
  'timeline.zoomHint': '(click to zoom)',
  'timeline.type.click': 'Click',
  'timeline.type.input': 'Input',
  'timeline.type.change': 'Change',
  'timeline.type.submit': 'Submit',
  'timeline.type.keydown': 'Keydown',
  'timeline.type.navigation': 'Navigate',

  // ExportActions.vue
  'exportActions.copy': 'Copy Markdown',
  'exportActions.copied': 'Copied',
  'exportActions.download': 'Export .md',

  // service-worker errors
  'error.noAiConfig': 'Please configure AI model parameters first',
  'error.noApiKey': 'API Key cannot be empty',
  'error.noRequests': 'No API requests captured',
  'error.aiFailed': 'AI analysis failed',
}
