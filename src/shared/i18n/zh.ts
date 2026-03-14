import type { Messages } from './types'

export const messages: Messages = {
  // popup/App.vue
  'app.subtitle': 'API 分析助手',
  'tab.monitor': '监控',
  'tab.history': '历史',
  'tab.aiConfig': 'AI 配置',
  'error.noTab': '无法获取当前标签页',
  'error.startFailed': '开启监控失败',
  'error.stopFailed': '停止监控失败',
  'error.analyzeFailed': '分析失败',
  'error.requestFailed': '分析请求失败',

  // MonitorControl.vue
  'monitor.status.active': '监控中',
  'monitor.status.ready': '已就绪',
  'monitor.status.inactive': '未启动',
  'monitor.requests': '请求',
  'monitor.actions': '操作',
  'monitor.btn.start': '开始监控',
  'monitor.btn.stop': '停止监控',
  'monitor.btn.restart': '重新监控',
  'monitor.btn.analyze': 'AI 分析',
  'monitor.btn.viewReport': '查看报告',
  'monitor.prompt.label': '补充提示词',
  'monitor.prompt.optional': '(可选)',
  'monitor.prompt.placeholder': '例：重点分析用户鉴权相关接口；这是一个电商订单页面，请关注价格计算逻辑...',
  'monitor.analyzing': 'AI 正在分析中...',
  'monitor.analyzingTime': '已耗时',
  'monitor.hint.initial': '点击「开始监控」后操作页面，即可捕获所有请求和用户操作',
  'monitor.hint.ready': '可点击「AI 分析」生成报告，或「开始监控」重新采集',

  // HistoryList.vue
  'history.empty': '暂无历史记录',
  'history.requests': '请求',
  'history.actions': '操作',
  'history.delete': '删除',

  // ApiConfig.vue
  'config.provider': '模型服务商',
  'config.providerOpenai': 'OpenAI 兼容',
  'config.apiKey': 'API Key',
  'config.apiKeyPlaceholder': '输入 API Key',
  'config.model': '模型名称',
  'config.saved': '已保存',
  'config.save': '保存配置',

  // DataExportConfig.vue
  'export.title': '数据存储目录',
  'export.desc': '分析过程中的截图、分析结果报告及历史记录的保存位置',
  'export.pathLabel': '存储路径',
  'export.resetPath': '恢复默认路径',
  'export.pathHint': '路径相对于浏览器下载目录，例如填写 <code>spotted-hyena</code> 则保存到<br/><code>下载/spotted-hyena/</code> 目录下。分析完成后自动保存。',
  'export.saved': '已保存',
  'export.save': '保存配置',
  'export.screenshots': '分析截图',
  'export.reports': '分析报告',
  'export.historyRecords': '历史记录',

  // analysis/App.vue
  'analysis.title': 'Spotted Hyena - 分析报告',
  'analysis.exportBtn': '导出数据',
  'analysis.exporting': '导出中...',
  'analysis.empty': '暂无分析结果',
  'analysis.emptyHint': '请先在插件 Popup 中开始监控并执行 AI 分析',
  'analysis.exportDone': '已导出 {0} 个文件',
  'analysis.exportNone': '没有可导出的数据',
  'analysis.exportFailed': '导出失败',
  'analysis.tabRequests': '请求',
  'analysis.tabOperations': '操作',

  // RequestList.vue
  'requests.title': '捕获的 API 请求',
  'requests.fullUrl': '完整 URL',
  'requests.requestHeaders': '请求头',
  'requests.requestBody': '请求体',
  'requests.responseHeaders': '响应头',
  'requests.responseBody': '响应体',

  // OperationTimeline.vue
  'timeline.title': '操作时间线',
  'timeline.empty': '暂无操作记录',
  'timeline.requestCount': '{0} 个请求',
  'timeline.triggeredRequests': '触发的请求',
  'timeline.pageChanges': '页面变化',
  'timeline.snapshotBefore': '操作前:',
  'timeline.snapshotAfter': '操作后:',
  'timeline.screenshot': '截图',
  'timeline.zoomHint': '(点击放大)',
  'timeline.type.click': '点击',
  'timeline.type.input': '输入',
  'timeline.type.change': '变更',
  'timeline.type.submit': '提交',
  'timeline.type.keydown': '按键',
  'timeline.type.navigation': '导航',

  // ExportActions.vue
  'exportActions.copy': '复制 Markdown',
  'exportActions.copied': '已复制',
  'exportActions.download': '导出 .md 文件',

  // service-worker errors
  'error.noAiConfig': '请先配置 AI 模型参数',
  'error.noApiKey': 'API Key 不能为空',
  'error.noRequests': '没有捕获到 API 请求',
  'error.aiFailed': 'AI 分析失败',
}
