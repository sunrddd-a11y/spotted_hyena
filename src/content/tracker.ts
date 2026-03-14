// Content script: captures user interactions and page snapshots
// Sends data to service worker via chrome.runtime.sendMessage

import type { UserAction, PageSnapshot } from '../shared/types'

let isMonitoring = false
let inputThrottleTimer: ReturnType<typeof setTimeout> | null = null
let lastSnapshotText = ''
let actionCounter = 0

// ===== Monitoring control =====

// Guard against duplicate injection: if already injected, skip
if ((window as any).__chrome_superman_tracker_loaded__) {
  // Already loaded, just re-check monitoring state
  chrome.runtime.sendMessage({ type: 'GET_STATUS' }).then((status: any) => {
    if (status?.active) {
      isMonitoring = true
    }
  }).catch(() => {})
} else {
  (window as any).__chrome_superman_tracker_loaded__ = true
  initTracker()
}

function initTracker() {
  // On load, proactively check if monitoring is already active
  chrome.runtime.sendMessage({ type: 'GET_STATUS' }).then((status: any) => {
    if (status?.active) {
      isMonitoring = true
      lastSnapshotText = ''
      actionCounter = 0
      capturePageSnapshot()
    }
  }).catch(() => {
    // Extension context not ready, that's ok
  })

  // Also listen for explicit start/stop messages from service worker
  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'TRACKER_START') {
      isMonitoring = true
      lastSnapshotText = ''
      actionCounter = 0
      capturePageSnapshot() // initial snapshot
    } else if (message.type === 'TRACKER_STOP') {
      isMonitoring = false
    }
  })

  // Register all event listeners
  registerEventListeners()
}

// ===== Element info helpers =====
function getElementText(el: Element): string {
  const text = (el as HTMLElement).innerText || el.textContent || ''
  return text.trim().substring(0, 100)
}

function getElementValue(el: Element): string | undefined {
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) {
    const val = el.value
    // Mask sensitive inputs
    if (el instanceof HTMLInputElement && (el.type === 'password' || el.type === 'hidden')) {
      return '***'
    }
    return val.substring(0, 200)
  }
  return undefined
}

function buildSelector(el: Element): string {
  const parts: string[] = [el.tagName.toLowerCase()]
  if (el.id) parts.push(`#${el.id}`)
  if (el.className && typeof el.className === 'string') {
    const classes = el.className.trim().split(/\s+/).slice(0, 3).join('.')
    if (classes) parts.push(`.${classes}`)
  }
  return parts.join('')
}

function generateActionDescription(type: string, el: Element): string {
  const tag = el.tagName.toLowerCase()
  const text = getElementText(el)
  const label = text ? ` "${text.substring(0, 50)}"` : ''

  switch (type) {
    case 'click':
      return `点击了 ${tag}${label}`
    case 'input':
      return `在 ${tag}${label} 中输入内容`
    case 'change':
      return `修改了 ${tag}${label} 的值`
    case 'submit':
      return `提交了表单${label}`
    case 'keydown':
      return `按下了按键`
    case 'navigation':
      return `页面导航到 ${location.href}`
    default:
      return `${type} 操作${label}`
  }
}

function generateActionDescriptionEn(type: string, el: Element): string {
  const tag = el.tagName.toLowerCase()
  const text = getElementText(el)
  const label = text ? ` "${text.substring(0, 50)}"` : ''

  switch (type) {
    case 'click':
      return `Clicked ${tag}${label}`
    case 'input':
      return `Typed in ${tag}${label}`
    case 'change':
      return `Changed ${tag}${label} value`
    case 'submit':
      return `Submitted form${label}`
    case 'keydown':
      return `Pressed key`
    case 'navigation':
      return `Navigated to ${location.href}`
    default:
      return `${type} action${label}`
  }
}

function buildUserAction(type: UserAction['type'], el: Element): UserAction {
  return {
    id: `action-${++actionCounter}-${Date.now()}`,
    timestamp: Date.now() / 1000, // seconds, matching CDP timestamp style
    type,
    target: {
      tag: el.tagName,
      id: el.id || '',
      className: typeof el.className === 'string' ? el.className : '',
      text: getElementText(el),
      value: getElementValue(el),
      selector: buildSelector(el),
      ariaLabel: el.getAttribute('aria-label') || undefined
    },
    pageUrl: location.href,
    description: generateActionDescription(type, el),
    descriptionEn: generateActionDescriptionEn(type, el)
  }
}

// ===== Send to service worker =====
function sendAction(action: UserAction) {
  try {
    chrome.runtime.sendMessage({ type: 'USER_ACTION', userAction: action })
  } catch {
    // Extension context may be invalidated
  }

  // Schedule a page snapshot after delay (wait for API responses + DOM updates)
  setTimeout(() => capturePageSnapshot(), 500)
}

// ===== Page snapshot =====
function capturePageSnapshot() {
  if (!isMonitoring) return

  const visibleText = getVisibleText()
  // Deduplicate - skip if same as last snapshot
  if (visibleText === lastSnapshotText) return
  lastSnapshotText = visibleText

  const snapshot: PageSnapshot = {
    timestamp: Date.now() / 1000,
    url: location.href,
    title: document.title,
    visibleText,
    domSummary: getDomSummary()
  }

  try {
    chrome.runtime.sendMessage({ type: 'PAGE_SNAPSHOT', pageSnapshot: snapshot })
  } catch {
    // Extension context may be invalidated
  }
}

function getVisibleText(): string {
  // Get text from the body, excluding scripts and styles
  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode(node) {
        const parent = node.parentElement
        if (!parent) return NodeFilter.FILTER_REJECT
        const tag = parent.tagName
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') {
          return NodeFilter.FILTER_REJECT
        }
        // Skip hidden elements
        const style = getComputedStyle(parent)
        if (style.display === 'none' || style.visibility === 'hidden') {
          return NodeFilter.FILTER_REJECT
        }
        const text = node.textContent?.trim()
        if (!text) return NodeFilter.FILTER_REJECT
        return NodeFilter.FILTER_ACCEPT
      }
    }
  )

  const texts: string[] = []
  let totalLen = 0
  while (walker.nextNode()) {
    const text = walker.currentNode.textContent?.trim()
    if (text) {
      texts.push(text)
      totalLen += text.length
      if (totalLen > 3000) break
    }
  }
  return texts.join(' ').substring(0, 3000)
}

function getDomSummary(): string {
  // Build a simplified DOM structure summary of the main content area
  const main = document.querySelector('main') || document.querySelector('[role="main"]') || document.body
  return summarizeElement(main, 0, 3)
}

function summarizeElement(el: Element, depth: number, maxDepth: number): string {
  if (depth >= maxDepth) return ''
  const indent = '  '.repeat(depth)
  const tag = el.tagName.toLowerCase()
  const id = el.id ? `#${el.id}` : ''
  const cls = el.className && typeof el.className === 'string'
    ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
    : ''

  let line = `${indent}<${tag}${id}${cls}>`

  // For leaf-ish elements, show text content
  if (el.children.length === 0) {
    const text = (el as HTMLElement).innerText?.trim().substring(0, 80)
    if (text) line += ` ${text}`
  }

  const lines = [line]
  // Only include significant children
  const significantTags = new Set(['DIV', 'SECTION', 'ARTICLE', 'NAV', 'HEADER', 'FOOTER', 'MAIN', 'FORM', 'TABLE', 'UL', 'OL', 'H1', 'H2', 'H3', 'H4', 'P', 'BUTTON', 'A', 'INPUT', 'SELECT', 'TEXTAREA', 'IMG', 'SPAN'])
  for (const child of el.children) {
    if (significantTags.has(child.tagName)) {
      const childSummary = summarizeElement(child, depth + 1, maxDepth)
      if (childSummary) lines.push(childSummary)
    }
  }
  return lines.join('\n').substring(0, 1500)
}

// ===== Event Listeners =====
function registerEventListeners() {

// Click
document.addEventListener('click', (e) => {
  if (!isMonitoring) return
  const target = e.target as Element
  if (!target) return
  sendAction(buildUserAction('click', target))
}, true)

// Input (throttled)
document.addEventListener('input', (e) => {
  if (!isMonitoring) return
  const target = e.target as Element
  if (!target) return

  if (inputThrottleTimer) clearTimeout(inputThrottleTimer)
  inputThrottleTimer = setTimeout(() => {
    sendAction(buildUserAction('input', target))
    inputThrottleTimer = null
  }, 200)
}, true)

// Change
document.addEventListener('change', (e) => {
  if (!isMonitoring) return
  const target = e.target as Element
  if (!target) return
  sendAction(buildUserAction('change', target))
}, true)

// Submit
document.addEventListener('submit', (e) => {
  if (!isMonitoring) return
  const target = e.target as Element
  if (!target) return
  sendAction(buildUserAction('submit', target))
}, true)

// Keydown (only significant keys)
document.addEventListener('keydown', (e) => {
  if (!isMonitoring) return
  if (!['Enter', 'Escape', 'Tab', 'Delete', 'Backspace'].includes(e.key)) return
  const target = e.target as Element
  if (!target) return
  const action = buildUserAction('keydown', target)
  action.description = `在 ${target.tagName.toLowerCase()} 中按下了 ${e.key} 键`
  action.descriptionEn = `Pressed ${e.key} key in ${target.tagName.toLowerCase()}`
  sendAction(action)
}, true)

// SPA Navigation
window.addEventListener('hashchange', () => {
  if (!isMonitoring) return
  const action = buildUserAction('navigation', document.body)
  action.description = `页面导航到 ${location.href}`
  action.descriptionEn = `Navigated to ${location.href}`
  sendAction(action)
})

window.addEventListener('popstate', () => {
  if (!isMonitoring) return
  const action = buildUserAction('navigation', document.body)
  action.description = `页面导航到 ${location.href}`
  action.descriptionEn = `Navigated to ${location.href}`
  sendAction(action)
})

} // end registerEventListeners
