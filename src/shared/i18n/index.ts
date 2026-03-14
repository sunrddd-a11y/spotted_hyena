import type { Locale, Messages } from './types'
import { messages as zhMessages } from './zh'
import { messages as enMessages } from './en'

const dictionaries: Record<Locale, Messages> = { zh: zhMessages, en: enMessages }

let currentLocale: Locale = 'zh'

export function setLocale(locale: Locale) { currentLocale = locale }
export function getLocale(): Locale { return currentLocale }

export function getDateLocale(): string {
  return currentLocale === 'en' ? 'en-US' : 'zh-CN'
}

export function t(key: string, params?: Record<string, string | number> | (string | number)[]): string {
  const msg = dictionaries[currentLocale][key] ?? key
  if (!params) return msg
  if (Array.isArray(params)) {
    return params.reduce<string>((acc, val, i) => acc.replace(`{${i}}`, String(val)), msg)
  }
  return Object.entries(params).reduce((acc, [k, v]) => acc.replace(`{${k}}`, String(v)), msg)
}

const STORAGE_KEY = 'ui_locale'

export async function loadLocale(): Promise<Locale> {
  try {
    const result = await chrome.storage.local.get(STORAGE_KEY)
    const stored = result[STORAGE_KEY] as Locale | undefined
    if (stored === 'zh' || stored === 'en') {
      currentLocale = stored
      return stored
    }
  } catch {
    // Storage not available (e.g., during build)
  }
  return currentLocale
}

export async function saveLocale(locale: Locale): Promise<void> {
  currentLocale = locale
  await chrome.storage.local.set({ [STORAGE_KEY]: locale })
}
