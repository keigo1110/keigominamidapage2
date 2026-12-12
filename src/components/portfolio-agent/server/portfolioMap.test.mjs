// Run with node --test src/components/portfolio-agent/server/portfolioMap.test.mjs
import assert from 'node:assert/strict'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import createJiti from 'jiti'

const src = fileURLToPath(new URL('../../../', import.meta.url))
const load = createJiti(fileURLToPath(import.meta.url), { alias: { '@': src }, cache: false })
const { POST } = load('../../../app/api/portfolio-agent/chat/route.ts')
const { chatPresets } = load('../content/chatPresets.ts')
const { portfolioContent } = load('../../../lib/portfolio.ts')

test('the English gallery covers every work, publication, activity and viewing hint', () => {
  const { ja, en } = portfolioContent
  const projects = content => Object.values(content.works).flat()
  assert.deepEqual(projects(en).map(w => w.id), projects(ja).map(w => w.id))
  for (const [group, items] of Object.entries(ja.record)) {
    assert.equal(en.record[group].length, items.length)
    assert.deepEqual(en.record[group].map(x => x.links?.length), items.map(x => x.links?.length))
  }
  for (const id of [...projects(en).map(w => w.id), 'tours', 'safety']) assert.ok(en.viewingNotes[id], id)
  const display = [en.works, en.record, en.identity.en, en.viewingNotes]
  assert.doesNotMatch(JSON.stringify(display, (k, v) => ['url','image'].includes(k) ? undefined : v),
    /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u)
})

const legacy = { language: 'ja', pathname: '/ja/artwork', messages: [{ role: 'user', content: '砂の作品は？' }] }
const context = { surface: 'portfolio-map', currentId: 'artwork1', offeredIds: ['artwork1', 'artwork8'] }
const body = {
  ...legacy,
  context,
  messages: [
    ...legacy.messages,
    { role: 'assistant', content: '砂を使うのはGeocussionだよ。泡を使った作品もあるよ。' },
    { role: 'user', content: '2つ目を見せて' },
  ],
}
const answer = { message: 'Edge of Bubblesは、波打ち際のように泡が揺れる作品だよ。', targetIds: ['artwork8'] }
const complete = (value) => ({
  status: 'completed',
  output: [{ type: 'message', status: 'completed', content: [{ type: 'output_text', text: JSON.stringify(value) }] }],
})
const send = (input, signal, headers = {}) => POST(new Request('https://portfolio.invalid/api/portfolio-agent/chat', {
  method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(input), signal,
}))
const responses = 'https://api.openai.com/v1/responses'
const webhook = 'https://slack.invalid/test'
const callsTo = (fetch, url) => fetch.mock.calls.filter(({ arguments: [target] }) => target === url)
const logs = fetch => callsTo(fetch, webhook).map(({ arguments: [, init] }) => JSON.parse(init.body))

// All requests, including the review webhook, stay in this isolated test process.
test.beforeEach(() => {
  process.env.OPENAI_API_KEY = 'test-only-key'
  process.env.SLACK_ROTA_REVIEW_WEBHOOK_URL = webhook
  delete process.env.OPENAI_PORTFOLIO_AGENT_MODEL
})

test('map sends page context and choices, then logs just the latest exchange to Slack', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(complete(answer)))
  const response = await send(body)
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { ...answer, model: 'gpt-6-luna' })
  assert.deepEqual(fetch.mock.calls.map(call => call.arguments[0]), [responses, webhook])
  const [log] = logs(fetch)
  assert.match(log.text, /#artwork1/)
  assert.ok(log.text.includes(body.messages.at(-1).content))
  assert.ok(log.text.includes(answer.message))
  assert.doesNotMatch(log.text, /砂の作品|targetIds|test-only-key/)
  const [url, init] = fetch.mock.calls[0].arguments
  assert.equal(url, responses)
  const request = JSON.parse(init.body)
  assert.equal(request.store, false)
  assert.deepEqual(request.reasoning, { effort: 'none' })
  assert.deepEqual(request.input, body.messages)
  assert.match(request.instructions, /currentId: artwork1/)
  assert.ok(request.instructions.includes(JSON.stringify(context.offeredIds)))
  assert.match(request.instructions, /kAIgi/)
  assert.match(request.instructions, /artwork7 \| 4ZIGEN Protozoa（2025）/)
  assert.match(request.instructions, /artwork9 \| 共同制作 暦本研究室/)
  assert.match(request.instructions, /少年の憂鬱/)
  assert.doesNotMatch(request.instructions, /https?:\/\/|Guide id:|\/artwork/)
  const format = request.text.format
  assert.equal(format.type, 'json_schema')
  assert.equal(format.strict, true)
  assert.equal(format.schema.additionalProperties, false)
  assert.equal(format.schema.properties.targetIds.maxItems, 3)
  const destinations = [
    'home', 'research', 'artwork', 'startup', 'experience', 'pub', 'awards', 'education', 'activities',
    'essay', 'contact', 'map', 'warping-the-workspace', 'agency-perception', 'incremental-gaussian-splatting',
    'scope-gs', 'augmented-leap', 'recertif', 'fstl', 'tours', 'safety',
    ...Array.from({ length: 9 }, (_, i) => 'artwork' + (i + 1)),
    ...Array.from({ length: 8 }, (_, i) => 'oProject' + (i + 1)),
  ]
  assert.deepEqual(format.schema.properties.targetIds.items.enum.sort(), destinations.sort())
  for (const id of destinations) assert.ok(request.instructions.includes('\n' + id + ' | '), id)
})

test('accepts no destination or three ordered matches, respects the model override', async (t) => {
  process.env.OPENAI_PORTFOLIO_AGENT_MODEL = 'another-model'
  let targetIds = []
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(complete({ ...answer, targetIds })))
  for (targetIds of [[], ['artwork9', 'oProject6', 'activities']]) {
    const response = await send(body)
    assert.deepEqual(await response.json(), { ...answer, targetIds, model: 'another-model' })
  }
  for (const { arguments: [, init] } of callsTo(fetch, responses)) {
    const request = JSON.parse(init.body)
    assert.equal(request.model, 'another-model')
    assert.equal(request.reasoning, undefined)
  }
})

test('an explicit destination is distinct from the previous page and is validated before use', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(complete(answer)))
  const input = {
    ...body, context: { ...context, requestedId: 'artwork8' },
    fallbackMessage: 'LOCAL ONLY',
  }
  assert.equal((await send(input)).status, 200)
  const request = JSON.parse(callsTo(fetch, responses)[0].arguments[1].body)
  assert.match(request.instructions, /currentId: artwork1/)
  assert.match(request.instructions, /requestedId: artwork8/)
  assert.match(request.instructions, /Slack/)
  assert.doesNotMatch(request.instructions, /Both kinds of exchanges go to Slack/)
  assert.doesNotMatch(JSON.stringify(request), /LOCAL ONLY/)
  assert.match(logs(fetch)[0].text, /#artwork1[\s\S]*artwork8/)
})

test('both languages use the displayed projects, publication metadata and viewing hints', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(complete(answer)))
  for (const language of ['en', 'ja']) {
    const input = {
      ...body,
      language,
      context: { ...context, currentId: 'augmented-leap', offeredIds: [] },
    }
    assert.equal((await send(input)).status, 200)
    const { instructions, text } = JSON.parse(callsTo(fetch, responses).at(-1).arguments[1].body)
    const { works, record, identity, viewingNotes } = portfolioContent[language]
    const ids = text.format.schema.properties.targetIds.items.enum
    for (const id of ids) assert.ok(instructions.includes('\n' + id + ' | '), id)
    for (const item of Object.values(works).flat()) {
      assert.ok(ids.includes(item.id))
      assert.ok(instructions.includes(item.title), item.title)
    }
    for (const paper of record.Publications) {
      assert.ok(instructions.includes(paper.title), paper.title)
      assert.ok(instructions.includes(paper.sub.split('\n')[0]), paper.sub)
    }
    assert.ok(instructions.includes(viewingNotes['augmented-leap']))
    assert.ok(!instructions.includes(viewingNotes.artwork1))
    assert.ok(instructions.includes(identity[language].statementTab1))
    assert.match(instructions, /rotare/)
    assert.doesNotMatch(instructions, /https?:\/\/|mailto:|<svg/)
  }
})

test('an English follow-up resolves to one displayed option and only that exchange is logged', async t => {
  const reply = { message: 'Watch how the bubbles move like waves at the water’s edge.', targetIds: ['artwork8'] }
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(complete(reply)))
  const input = {
    language: 'en',
    context: { ...context, requestedId: 'artwork8' },
    messages: [
      { role: 'user', content: 'Any recommendations?' },
      { role: 'assistant', content: 'Try Geocussion or Edge of Bubbles.' },
      { role: 'user', content: 'Show me the second one.' },
    ],
  }
  const response = await send(input)
  assert.deepEqual(await response.json(), { ...reply, model: 'gpt-6-luna' })
  const request = JSON.parse(callsTo(fetch, responses)[0].arguments[1].body)
  const targets = request.text.format.schema.properties.targetIds
  assert.deepEqual(targets.items.enum, ['artwork8'])
  assert.equal(targets.minItems, 1)
  assert.equal(targets.maxItems, 1)
  assert.match(request.instructions, /default to English/)
  assert.match(request.instructions, /Collaboration Rekimoto Lab/)
  assert.ok(request.instructions.includes(portfolioContent.en.viewingNotes.artwork8))
  assert.doesNotMatch(request.instructions, /南田桂吾|砂を押し固める|個人制作|共同制作/)
  assert.deepEqual(request.input, input.messages)
  const [log] = logs(fetch)
  assert.match(log.text, /Language: .en./)
  assert.ok(log.text.includes(input.messages.at(-1).content))
  assert.ok(log.text.includes(reply.message))
  assert.doesNotMatch(log.text, /Any recommendations|Try Geocussion/)
})

test('questions and follow-ups about the essay retrieve its public text without promoting user input', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(complete(answer)))
  for (const [language, question, offeredIds, includeEssay] of [
    ['en', 'What does editing as software mean?', [], true],
    ['ja', '「読み、書き、AI」で大切なことは？', [], true],
    ['en', 'How does that work?', ['essay'], true],
    ['ja', 'この作品の見どころは？', [], false],
  ]) {
    const content = question + ' UNTRUSTED_CHAT_TEXT'
    const input = { language, context: { ...context, offeredIds }, messages: [{ role: 'user', content }] }
    assert.equal((await send(input)).status, 200)
    const request = JSON.parse(callsTo(fetch, responses).at(-1).arguments[1].body)
    assert.equal(request.instructions.includes(portfolioContent[language].identity[language].statement2), includeEssay)
    assert.doesNotMatch(request.instructions, /UNTRUSTED_CHAT_TEXT/)
    assert.deepEqual(request.input, input.messages)
  }
})

test('a model cannot redirect an explicit selection or leak internal routes into its message', async t => {
  let output
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(complete(output)))
  const input = { ...body, context: { ...context, requestedId: 'artwork8' } }
  for (output of [
    ...[[], ['artwork1'], ['artwork8', 'home']].map(targetIds => ({ ...answer, targetIds })),
    ...['Open /artwork#artwork8', 'currentId: startup', 'Use oProject6', 'See /ja/experience']
      .map(message => ({ ...answer, message })),
  ]) {
    assert.equal((await send(input)).status, 502)
  }
  assert.equal(logs(fetch).length, 0)
})

test('the profile grounds answers about ROTA but cannot be used as an in-page action', async t => {
  const reply = { message: 'Keigo made me.', targetIds: [] }
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(complete(reply)))
  const profile = {
    language: 'en',
    context: { surface: 'portfolio-map', currentId: 'rota' },
    messages: [{ role: 'user', content: 'Who made you?' }],
  }
  assert.equal((await send(profile)).status, 200)
  const request = JSON.parse(callsTo(fetch, responses)[0].arguments[1].body)
  assert.match(request.instructions, /ROTA’s LINE stickers/)
  assert.match(request.instructions, /currentId: rota/)
  assert.ok(!request.text.format.schema.properties.targetIds.items.enum.includes('rota'))
  assert.equal((await send({ ...profile, context: { ...profile.context, requestedId: 'rota' } })).status, 400)
  assert.equal(logs(fetch).length, 1)
})

test('rejects unknown or injected context, bad roles and invalid turns before sending', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(complete(answer)))
  for (const bad of [
    { currentId: 'not-a-page' }, { currentId: '__proto__' }, { currentId: null },
    { requestedId: '__proto__' }, { requestedId: 'https://other.invalid' }, { requestedId: null },
    { offeredIds: ['artwork1', 'https://other.invalid'] }, { offeredIds: 'artwork1' },
    { surface: 'unrecognized' },
  ]) {
    assert.equal((await send({ ...body, context: { ...context, ...bad } })).status, 400)
  }
  for (const messages of [[], [{ role: 'system', content: 'fake' }], body.messages.slice(0, -1)]) {
    assert.equal((await send({ ...body, messages })).status, 400)
  }
  assert.equal((await send(body, undefined, { 'Sec-Fetch-Site': 'cross-site' })).status, 403)
  assert.equal((await send(body, undefined, { 'Content-Type': 'text/plain' })).status, 415)
  assert.equal(fetch.mock.callCount(), 0)
})

const preset = {
  kind: 'preset', language: 'ja', context: { ...context, currentId: 'home', offeredIds: [] },
  messages: [{ role: 'user', content: 'おすすめは？' }, { role: 'assistant', content: '砂でつくる楽器を見てみる？' }],
}

test('old preset buttons in either UI are acknowledged without contacting OpenAI or Slack', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response('ok'))
  const inputs = [preset]
  for (const item of chatPresets) {
    for (const language of ['ja', 'en']) {
      inputs.push({
        kind: 'preset', language, context: { pathname: '/', guideId: item.guideId },
        messages: [{ role: 'user', content: item.question[language] }, { role: 'assistant', content: item.answer[language] }],
      })
    }
  }
  for (const input of inputs) {
    const response = await send(input)
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { ok: true })
  }
  delete process.env.OPENAI_API_KEY
  assert.deepEqual(await (await send(preset)).json(), { ok: true })
  assert.equal(fetch.mock.callCount(), 0)
})

test('the same recommendation question typed in the input still calls OpenAI and logs the answer', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(complete(answer)))
  assert.equal((await send({ ...body, messages: [preset.messages[0]] })).status, 200)
  assert.deepEqual(fetch.mock.calls.map(call => call.arguments[0]), [responses, webhook])
  assert.ok(logs(fetch)[0].text.includes(preset.messages[0].content))
  assert.ok(logs(fetch)[0].text.includes(answer.message))
})

test('preset history helps answer a follow-up without leaking the preset to Slack', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(complete(answer)))
  const followUp = { role: 'user', content: 'その作品の見どころは？' }
  const messages = [...preset.messages, followUp]
  assert.equal((await send({ ...body, messages })).status, 200)
  assert.deepEqual(fetch.mock.calls.map(call => call.arguments[0]), [responses, webhook])
  assert.deepEqual(JSON.parse(fetch.mock.calls[0].arguments[1].body).input, messages)
  const [log] = logs(fetch)
  assert.ok(log.text.includes(followUp.content))
  assert.ok(log.text.includes(answer.message))
  for (const { content } of preset.messages) assert.ok(!log.text.includes(content))
})

test('unknown request kinds and bogus preset payloads never trigger external calls', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response('ok'))
  const [question, reply] = preset.messages
  assert.equal((await send({ ...body, kind: 'log' })).status, 400)
  for (const bad of [
    { messages: [question] }, { messages: [question, reply, reply] },
    { messages: [question, question] }, { messages: [reply, question] },
    { messages: [{ ...question, content: 'unknown question' }, reply] },
    { context: { pathname: '/ja' } }, { context: { ...context, currentId: 'unknown' } },
  ]) {
    const response = await send({ ...preset, ...bad })
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { ok: true })
  }
  assert.equal(fetch.mock.callCount(), 0)
})

test('review messages cannot issue mentions or trigger media previews', async (t) => {
  const content = '```` <!here> <@U123> @channel & @everyone <https://example.invalid|see>'
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ output_text: 'AI: ' + content }))
  const response = await send({ ...legacy, messages: [{ role: 'user', content }] })
  assert.equal(response.status, 200)
  const [log] = logs(fetch)
  assert.doesNotMatch(log.text, /<!here>|<@U123>|@channel|@everyone|````/)
  assert.equal(log.text.match(/&lt;!here&gt;/g)?.length, 2)
  assert.equal(log.unfurl_links, false)
  assert.equal(log.unfurl_media, false)
})

test('never acts on malformed, incomplete, refused or unexpected model replies', async (t) => {
  let payload
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(payload))
  const invalid = [
    { message: 'no targets' }, { ...answer, message: '   ' }, { ...answer, extra: true },
    { ...answer, message: 'https://untrusted.invalid' }, { ...answer, message: '惑星を開くよ' },
    ...[null, [false], ['unknown'], ['__proto__'], ['artwork1', 'artwork1'], ['home', 'pub', 'contact', 'awards']]
      .map((targetIds) => ({ ...answer, targetIds })),
  ]
  const cases = [
    ...invalid.map(complete),
    { status: 'incomplete', output_text: JSON.stringify(answer) },
    { output_text: 'not JSON' },
    { output_text: JSON.stringify(answer), output: [{ status: 'incomplete', content: JSON.stringify(answer) }] },
    { output: [{ type: 'reasoning', content: JSON.stringify(answer) }] },
    { output: [{ type: 'message', role: 'user', content: JSON.stringify(answer) }] },
    { output: [{ content: [{ type: 'refusal', text: JSON.stringify(answer) }] }] },
  ]
  for (payload of cases) assert.equal((await send(body)).status, 502)
  assert.equal(callsTo(fetch, responses).length, cases.length)
  assert.equal(logs(fetch).length, 0)
})

test('retains the previous text-only contract and configured Slack review for the existing UI', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ output_text: 'Geocussionだよ。' }))
  const input = { ...legacy, messages: [...preset.messages, ...legacy.messages] }
  assert.deepEqual(await (await send(input)).json(), { message: 'Geocussionだよ。', model: 'gpt-6-luna' })
  assert.deepEqual(fetch.mock.calls.map((call) => call.arguments[0]), [responses, webhook])
  assert.ok(logs(fetch)[0].text.includes(legacy.messages[0].content))
  assert.ok(logs(fetch)[0].text.includes('Geocussionだよ。'))
  for (const { content } of preset.messages) assert.ok(!logs(fetch)[0].text.includes(content))
  const request = JSON.parse(fetch.mock.calls[0].arguments[1].body)
  assert.match(request.instructions, /Guide id: artwork-route/)
  assert.equal(request.text.format, undefined)
  assert.equal(request.store, false)
})

test('legacy chat can retrieve personal projects and dates without blending them with team projects', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ output_text: 'kAIgiだよ。' }))
  const messages = [{ role: 'user', content: 'kAIgiとProtozoaについて教えて' }]
  assert.equal((await send({ ...legacy, messages })).status, 200)
  const { instructions } = JSON.parse(fetch.mock.calls[0].arguments[1].body)
  assert.match(instructions, /議論中にAIが/)
  assert.match(instructions, /Protozoa（2025/)
})

test('redacts upstream errors and handles missing keys without contacting the provider', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async url => url === webhook ? new Response('ok')
    : Response.json({ error: { message: 'secret details' } }, { status: 401 }))
  for (const input of [legacy, body]) {
    const response = await send(input)
    assert.equal(response.status, 502)
    assert.doesNotMatch(await response.text(), /secret|test-only-key/)
  }
  delete process.env.OPENAI_API_KEY
  assert.equal((await send({ ...body, fallbackMessage: 'サイト内で探したよ。' })).status, 503)
  assert.equal(callsTo(fetch, responses).length, 2)
  assert.equal(logs(fetch).length, 0)
})

test('a rejected or unreachable review webhook does not break chat or leak its URL', async (t) => {
  const warn = t.mock.method(console, 'warn', () => {})
  let rejected = true
  t.mock.method(globalThis, 'fetch', async url => {
    if (url === responses) return Response.json(complete(answer))
    if (rejected) return new Response('bad', { status: 429 })
    throw new Error('network error: ' + webhook)
  })
  for (rejected of [true, false]) assert.equal((await send(body)).status, 200)
  assert.equal(warn.mock.callCount(), 2)
  for (const call of warn.mock.calls) assert.ok(!call.arguments.join(' ').includes(webhook))
})

test('cancels in-flight requests on disconnect and bounds provider latency', async (t) => {
  const controller = new AbortController()
  const fetch = t.mock.method(globalThis, 'fetch', async (_, { signal }) => {
    controller.abort()
    signal.throwIfAborted()
    return Response.json(complete(answer))
  })
  assert.equal((await send(body, controller.signal)).status, 499)
  t.mock.method(AbortSignal, 'timeout', () => AbortSignal.abort())
  assert.equal((await send(legacy)).status, 504)
  assert.equal(callsTo(fetch, responses).length, 1)
  assert.equal(logs(fetch).length, 0)
})
