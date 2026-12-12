import { NextResponse } from 'next/server'

import {
  getAgentGuide,
  normalizeAgentLanguage,
  normalizeAgentRoute,
  type AgentGuideRequest,
} from '@/components/portfolio-agent/agentContent'
import { PORTFOLIO_AGENT_MAX_OUTPUT_TOKENS } from '@/components/portfolio-agent/content/agentPersona'
import { buildPortfolioAgentPrompt } from '@/components/portfolio-agent/content/chatPrompt'
import { buildRetrievalQuery } from '@/components/portfolio-agent/content/retrieval'
import {
  buildMapPrompt,
  mapFormat,
  parseMapReply,
  readMapContext,
  type MapContext,
} from '@/components/portfolio-agent/server/portfolioMap'
import { logRotaConversationToSlack } from '@/components/portfolio-agent/server/slackReviewLogger'
import { localizedPath } from '@/lib/locale'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const OPENAI_RESPONSES_API_URL = 'https://api.openai.com/v1/responses'
const DEFAULT_MODEL = 'gpt-6-luna'
const OPENAI_TIMEOUT_MS = 12_000
const MAX_MESSAGES = 12
const MAX_MESSAGE_CHARACTERS = 1200
const MAX_TOTAL_CHARACTERS = 6000

type ChatRole = 'user' | 'assistant'

interface ChatMessage {
  role: ChatRole
  content: string
}

function jsonError(message: string, status: number): NextResponse {
  return NextResponse.json({ error: message }, { status })
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readOptionalString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined
}

function truncateText(value: string, maxCharacters: number): string {
  return value.length > maxCharacters ? value.slice(0, maxCharacters) : value
}

function validateMessages(value: unknown): ChatMessage[] {
  if (!Array.isArray(value)) {
    throw new Error('messages must be an array.')
  }

  const messages: ChatMessage[] = []

  for (const item of value) {
    if (!isRecord(item)) {
      throw new Error('Each message must be an object.')
    }

    const role = item.role
    const content = item.content

    if (role !== 'user' && role !== 'assistant') {
      throw new Error('Each message role must be user or assistant.')
    }

    if (typeof content !== 'string') {
      throw new Error('Each message content must be a string.')
    }

    const trimmedContent = content.trim()

    if (!trimmedContent) {
      throw new Error('Message content cannot be empty.')
    }

    messages.push({
      role,
      content: truncateText(trimmedContent, MAX_MESSAGE_CHARACTERS),
    })
  }

  const limitedMessages = messages.slice(-MAX_MESSAGES)
  const lastMessage = limitedMessages.at(-1)
  const hasUserMessage = limitedMessages.some((message) => message.role === 'user')

  if (!hasUserMessage) {
    throw new Error('messages must include at least one user message.')
  }

  if (lastMessage?.role !== 'user') {
    throw new Error('The latest message must be from the user.')
  }

  return limitTotalMessageCharacters(limitedMessages)
}

function limitTotalMessageCharacters(messages: ChatMessage[]): ChatMessage[] {
  let remainingCharacters = MAX_TOTAL_CHARACTERS
  const limitedMessages: ChatMessage[] = []

  for (const message of [...messages].reverse()) {
    if (remainingCharacters <= 0) break

    const content = truncateText(message.content, remainingCharacters)
    remainingCharacters -= content.length
    limitedMessages.push({ ...message, content })
  }

  return limitedMessages.reverse()
}

function readGuideRequest(body: Record<string, unknown>): AgentGuideRequest {
  const nestedContext = isRecord(body.context)
    ? body.context
    : isRecord(body.currentGuide)
      ? body.currentGuide
    : isRecord(body.guide)
      ? body.guide
      : undefined

  return {
    language: readOptionalString(nestedContext?.language) ?? readOptionalString(body.language),
    pathname: readOptionalString(nestedContext?.pathname) ?? readOptionalString(body.pathname),
    currentSectionId: readOptionalString(nestedContext?.currentSectionId) ?? readOptionalString(body.currentSectionId),
    guideId: readOptionalString(nestedContext?.guideId)
      ?? readOptionalString(nestedContext?.id)
      ?? readOptionalString(body.guideId),
  }
}

function extractResponseText(payload: unknown): string | undefined {
  if (!isRecord(payload) || payload.error || payload.incomplete_details
    || (payload.status !== undefined && payload.status !== 'completed')) return undefined

  if (payload.output === undefined) {
    return typeof payload.output_text === 'string' ? payload.output_text.trim() : undefined
  }
  if (!Array.isArray(payload.output)) return undefined

  // Read only assistant messages, never reasoning, refusals or partial outputs.
  const parts: string[] = []
  for (const item of payload.output) {
    if (!isRecord(item) || (item.status !== undefined && item.status !== 'completed')) return undefined
    if (item.type !== undefined && item.type !== 'message') continue
    if (item.role !== undefined && item.role !== 'assistant') return undefined
    if (typeof item.content === 'string') {
      parts.push(item.content)
      continue
    }
    if (!Array.isArray(item.content)) return undefined
    for (const part of item.content) {
      if (!isRecord(part) || (part.type !== undefined && part.type !== 'output_text')) return undefined
      const text = part.text ?? part.output_text
      if (typeof text !== 'string') return undefined
      parts.push(text)
    }
  }

  return parts.join('').trim()
}

async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
  let body: unknown

  try {
    body = await request.json()
  } catch {
    throw new Error('Request body must be valid JSON.')
  }

  if (!isRecord(body)) {
    throw new Error('Request body must be a JSON object.')
  }

  return body
}

export async function POST(request: Request): Promise<NextResponse> {
  if (request.headers.get('sec-fetch-site') === 'cross-site') {
    return jsonError('Cross-site requests are not allowed.', 403)
  }
  if (request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json') {
    return jsonError('Expected application/json.', 415)
  }

  let body: Record<string, unknown>
  let messages: ChatMessage[]
  let mapContext: MapContext | undefined

  try {
    body = await readJsonBody(request)
    // Cached clients can still post button clicks. Acknowledge them without
    // calling either service. Typing the same words is a regular AI turn.
    if (body.kind === 'preset') return NextResponse.json({ ok: true })
    if (body.kind !== undefined) return jsonError('Invalid chat kind.', 400)
    messages = validateMessages(body.messages)
    if (isRecord(body.context) && body.context.surface !== undefined) {
      if (body.context.surface !== 'portfolio-map') return jsonError('Invalid chat surface.', 400)
      mapContext = readMapContext(body.context)
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Invalid request.'
    return jsonError(message, 400)
  }

  const guideRequest = readGuideRequest(body)
  const language = normalizeAgentLanguage(guideRequest.language)
  const page = mapContext
    ? { map: mapContext }
    : { guide: getAgentGuide(guideRequest) }
  const model = process.env.OPENAI_PORTFOLIO_AGENT_MODEL?.trim() || DEFAULT_MODEL
  const latestUserMessage = messages.at(-1)?.content ?? ''
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) return jsonError('Chat is temporarily unavailable.', 503)

  const instructions = page.map
    ? buildMapPrompt(language, page.map, latestUserMessage)
    : buildPortfolioAgentPrompt({
      language,
      guide: page.guide,
      latestUserMessage,
      retrievalQuery: buildRetrievalQuery(messages),
    }) + '\nIf asked about chat privacy, typed questions and recent chat go to OpenAI with page context. Preset buttons use local answers. Only the current typed question and its successful AI reply are sent to Slack. Presets, prior turns and errors are not logged there.'

  const timeout = AbortSignal.timeout(OPENAI_TIMEOUT_MS)
  const signal = AbortSignal.any([request.signal, timeout])
  let payload: unknown

  try {
    signal.throwIfAborted()
    const response = await fetch(OPENAI_RESPONSES_API_URL, {
      method: 'POST',
      signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        instructions,
        input: messages,
        store: false,
        ...(/^gpt-6-luna(?:-\d{4}-\d{2}-\d{2})?$/.test(model) && { reasoning: { effort: 'none' } }),
        max_output_tokens: PORTFOLIO_AGENT_MAX_OUTPUT_TOKENS,
        text: {
          ...(/^gpt-[56]/.test(model) && { verbosity: 'low' }),
          ...(mapContext && { format: mapFormat(mapContext) }),
        },
      }),
    })
    signal.throwIfAborted()
    if (!response.ok) return jsonError('Chat is temporarily unavailable.', 502)
    payload = await response.json()
    signal.throwIfAborted()
  } catch {
    if (request.signal.aborted) return jsonError('Request cancelled.', 499)
    if (timeout.aborted) return jsonError('Chat timed out.', 504)
    return jsonError('Chat is temporarily unavailable.', 502)
  }

  const message = extractResponseText(payload)
  if (!message) return jsonError('Invalid chat response.', 502)
  const reply = page.map ? parseMapReply(message, page.map) : { message }
  if (!reply) return jsonError('Invalid chat response.', 502)
  await logRotaConversationToSlack({
    language,
    model,
    pathname: page.map ? `#${page.map.currentId}` : localizedPath(normalizeAgentRoute(guideRequest.pathname), language),
    guideId: page.map?.requestedId ?? page.map?.currentId ?? page.guide?.id,
    guideTitle: page.guide?.title,
    userMessage: latestUserMessage,
    assistantMessage: reply.message,
  })
  return NextResponse.json({ ...reply, model })
}
