import type { AiConfig, CapturedRequest, PageInfo, OperationStep } from '../types'
import { callOpenAi } from './openai-provider'
import { callAnthropic } from './anthropic-provider'
import { buildSystemPrompt, buildUserPrompt } from './prompts'

export async function analyzeRequests(
  config: AiConfig,
  requests: CapturedRequest[],
  pageInfo: PageInfo,
  customPrompt?: string,
  operationSteps?: OperationStep[]
): Promise<string> {
  const systemPrompt = buildSystemPrompt()
  const userPrompt = buildUserPrompt(requests, pageInfo, customPrompt, operationSteps)

  if (config.provider === 'openai') {
    return callOpenAi(config, systemPrompt, userPrompt)
  } else {
    return callAnthropic(config, systemPrompt, userPrompt)
  }
}
