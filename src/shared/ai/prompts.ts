import type { CapturedRequest, PageInfo, OperationStep } from '../types'
import { getLocale } from '../i18n'
import { buildSystemPrompt as buildSystemPromptZh, buildUserPrompt as buildUserPromptZh } from '../i18n/prompts-zh'
import { buildSystemPrompt as buildSystemPromptEn, buildUserPrompt as buildUserPromptEn } from '../i18n/prompts-en'

export function buildSystemPrompt(): string {
  return getLocale() === 'en' ? buildSystemPromptEn() : buildSystemPromptZh()
}

export function buildUserPrompt(
  requests: CapturedRequest[],
  pageInfo: PageInfo,
  customPrompt?: string,
  operationSteps?: OperationStep[]
): string {
  return getLocale() === 'en'
    ? buildUserPromptEn(requests, pageInfo, customPrompt, operationSteps)
    : buildUserPromptZh(requests, pageInfo, customPrompt, operationSteps)
}
