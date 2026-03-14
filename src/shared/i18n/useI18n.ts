import { ref, computed } from 'vue'
import type { Locale } from './types'
import { t as rawT, getLocale, setLocale, saveLocale, loadLocale, getDateLocale } from './index'

const locale = ref<Locale>('zh')

export function useI18n() {
  function t(key: string, params?: Record<string, string | number> | (string | number)[]): string {
    // Touch locale.value so Vue tracks it as a dependency
    void locale.value
    return rawT(key, params)
  }

  async function init() {
    const stored = await loadLocale()
    locale.value = stored
  }

  async function switchLocale(newLocale: Locale) {
    setLocale(newLocale)
    locale.value = newLocale
    await saveLocale(newLocale)
  }

  function dateLoc(): string {
    void locale.value
    return getDateLocale()
  }

  function isEn(): boolean {
    return locale.value === 'en'
  }

  return {
    locale: computed(() => locale.value),
    t,
    init,
    switchLocale,
    dateLoc,
    isEn
  }
}
