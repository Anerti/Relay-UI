import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const fetchMock = vi.fn<(req: Request) => Promise<Response>>()
let cachedConversation: typeof import('../src/api/conversations').cachedConversation
let conversationAccountKey: typeof import('../src/api/conversations').conversationAccountKey
let conversationDetailKey: typeof import('../src/api/conversations').conversationDetailKey
let conversationKey: typeof import('../src/api/conversations').conversationKey
let conversationListKey: typeof import('../src/api/conversations').conversationListKey
let conversationMessagesKey: typeof import('../src/api/conversations').conversationMessagesKey
let conversationQuery: typeof import('../src/api/conversations').conversationQuery
let conversationsKey: typeof import('../src/api/conversations').conversationsKey
let conversationsQuery: typeof import('../src/api/conversations').conversationsQuery
let continueConversation: typeof import('../src/api/conversations').continueConversation
let createConversation: typeof import('../src/api/conversations').createConversation
let deleteConversation: typeof import('../src/api/conversations').deleteConversation
let deleteConversationMessage: typeof import('../src/api/conversations').deleteConversationMessage
let getConversation: typeof import('../src/api/conversations').getConversation
let listConversationMessages: typeof import('../src/api/conversations').listConversationMessages
let listConversations: typeof import('../src/api/conversations').listConversations
let renameConversation: typeof import('../src/api/conversations').renameConversation
const stored = new Map<string, string>()

beforeAll(async () => {
  vi.stubEnv('VITE_API_URL', 'http://api.test')
  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
    removeItem: (key: string) => stored.delete(key),
  })
  ;({
    cachedConversation,
    conversationAccountKey,
    conversationDetailKey,
    conversationKey,
    conversationListKey,
    conversationMessagesKey,
    conversationQuery,
    conversationsKey,
    conversationsQuery,
    continueConversation,
    createConversation,
    deleteConversation,
    deleteConversationMessage,
    getConversation,
    listConversationMessages,
    listConversations,
    renameConversation,
  } = await import('../src/api/conversations'))
})

beforeEach(() => {
  fetchMock.mockReset()
  stored.clear()
})

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const conversation = { id: 'c1', title: 'A trip to Delphi', createdAt: '2026-07-20T14:00:00Z', updatedAt: null }
const message = {
  id: 'm1',
  conversationId: 'c1',
  issuer: 'agent',
  content: 'Take the morning bus.',
  createdAt: '2026-07-20T14:00:03Z',
  updatedAt: null,
}
const meta = { page: 1, size: 20, total: 1 }

async function errorCases(run: () => Promise<unknown>, fallback: string) {
  fetchMock.mockResolvedValueOnce(json(500, { message: 'The server wording wins' }))
  await expect(run()).rejects.toThrow('The server wording wins')
  fetchMock.mockResolvedValueOnce(new Response(null, { status: 502, headers: { 'Content-Length': '0' } }))
  await expect(run()).rejects.toThrow(fallback)
  fetchMock.mockImplementationOnce(async () => {
    throw new TypeError('fetch failed')
  })
  await expect(run()).rejects.toThrow('Cannot reach the server. Try again.')
}

describe('query keys', () => {
  it('scopes list and message caches to the account and spells out list paging', () => {
    expect(conversationsKey('u1')).toEqual(['conversations', 'u1'])
    expect(conversationListKey('u1', { search: 'trip', order: 'asc', page: 2, size: 10 })).toEqual([
      'conversations',
      'u1',
      'trip',
      'asc',
      2,
      10,
    ])
    expect(conversationListKey('u1')).toEqual(['conversations', 'u1', '', 'desc', 1, 10])
    expect(conversationAccountKey('u1')).toEqual(['conversation', 'u1'])
    expect(conversationKey('u1', 'c1')).toEqual(['conversation', 'u1', 'c1'])
    expect(conversationDetailKey('u1', 'c1')).toEqual(['conversation', 'u1', 'c1', 'details'])
    expect(conversationMessagesKey('u1', 'c1')).toEqual(['conversation', 'u1', 'c1', 'messages'])
  })

  it('loads conversations only for a signed-in account', async () => {
    const query = conversationsQuery('u1', { search: 'trip', page: 2, size: 10 })
    expect(query.queryKey).toEqual(conversationListKey('u1', { search: 'trip', page: 2, size: 10 }))
    expect(query.enabled).toBe(true)
    expect(conversationsQuery(null).enabled).toBe(false)
    fetchMock.mockResolvedValue(json(200, { data: [conversation], meta }))
    await query.queryFn()
    const [req] = fetchMock.mock.calls[0]
    expect(req.url).toBe('http://api.test/conversations?search=trip&page=2&size=10&userId=u1')
  })

  it('builds a detail query that stays disabled without an account', async () => {
    const { QueryClient } = await import('@tanstack/react-query')
    const client = new QueryClient()
    expect(conversationQuery(client, 'u1', 'c1').queryKey).toEqual(conversationDetailKey('u1', 'c1'))
    expect(conversationQuery(client, 'u1', 'c1').enabled).toBe(true)
    expect(conversationQuery(client, null, 'c1').enabled).toBe(false)
  })
})

describe('cachedConversation', () => {
  it('finds a conversation in the cached list pages', async () => {
    const { QueryClient } = await import('@tanstack/react-query')
    const client = new QueryClient()
    client.setQueryData(conversationListKey('u1', { page: 2 }), {
      data: [conversation],
      meta: { page: 2, size: 10, total: 11 },
    })
    expect(cachedConversation(client, 'u1', 'c1')).toEqual(conversation)
    expect(cachedConversation(client, 'u1', 'missing')).toBeUndefined()
    expect(cachedConversation(client, 'u2', 'c1')).toBeUndefined()
  })
})

describe('listConversations', () => {
  it('lists and searches conversations newest first', async () => {
    fetchMock.mockResolvedValue(json(200, { data: [conversation], meta }))
    await expect(listConversations('u1', { search: 'Delphi', order: 'desc', page: 1, size: 20 })).resolves.toEqual({
      data: [conversation],
      meta,
    })
    const [req] = fetchMock.mock.calls[0]
    expect(req.method).toBe('GET')
    expect(req.url).toBe('http://api.test/conversations?search=Delphi&order=desc&page=1&size=20&userId=u1')
  })

  it('turns a null page into an empty list and defaults missing meta', async () => {
    fetchMock.mockResolvedValueOnce(json(200, { data: null, meta }))
    await expect(listConversations('u1')).resolves.toEqual({ data: [], meta })
    fetchMock.mockResolvedValueOnce(json(200, { data: [conversation] }))
    await expect(listConversations('u1')).resolves.toEqual({ data: [conversation], meta: { page: 1, size: 1, total: 1 } })
  })

  it('handles server, empty-body and network errors', async () => {
    await errorCases(() => listConversations('u1'), 'Could not load your conversations. Try again.')
  })
})

describe('getConversation', () => {
  it('finds a deep-linked conversation on a later list page', async () => {
    fetchMock
      .mockResolvedValueOnce(json(200, { data: null, meta: { page: 1, size: 100, total: 101 } }))
      .mockResolvedValueOnce(json(200, { data: [conversation], meta: { page: 2, size: 100, total: 101 } }))
    await expect(getConversation('u1', 'c1')).resolves.toEqual(conversation)
    expect(fetchMock.mock.calls.map(([req]) => req.url)).toEqual([
      'http://api.test/conversations?page=1&size=100&userId=u1',
      'http://api.test/conversations?page=2&size=100&userId=u1',
    ])
  })

  it('returns null when no listed conversation has the ID', async () => {
    fetchMock.mockResolvedValue(json(200, { data: [conversation], meta: { page: 1, size: 100, total: 1 } }))
    await expect(getConversation('u1', 'missing')).resolves.toBeNull()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('handles server, empty-body and network errors', async () => {
    await errorCases(() => getConversation('u1', 'c1'), 'Could not load your conversations. Try again.')
  })
})

describe('listConversationMessages', () => {
  it('reads one page of messages oldest first', async () => {
    fetchMock.mockResolvedValue(json(200, { data: [message], meta }))
    await expect(listConversationMessages('u1', 'c1', { order: 'asc', page: 3, size: 50 })).resolves.toEqual({
      data: [message],
      meta,
    })
    const [req] = fetchMock.mock.calls[0]
    expect(req.method).toBe('GET')
    expect(req.url).toBe('http://api.test/conversations/c1?order=asc&page=3&size=50&userId=u1')
  })

  it('turns a null page into an empty list', async () => {
    fetchMock.mockResolvedValue(json(200, { data: null, meta }))
    await expect(listConversationMessages('u1', 'c1')).resolves.toEqual({ data: [], meta })
  })

  it('handles server, empty-body and network errors', async () => {
    await errorCases(() => listConversationMessages('u1', 'c1'), 'Could not load this conversation. Try again.')
  })
})

describe('createConversation', () => {
  it('sends the prompt unchanged and returns the AI reply', async () => {
    fetchMock.mockResolvedValue(json(201, message))
    await expect(createConversation('  Plan Delphi\n')).resolves.toEqual(message)
    const [req] = fetchMock.mock.calls[0]
    expect(req.method).toBe('POST')
    expect(req.url).toBe('http://api.test/conversations')
    expect(await req.json()).toEqual({ content: '  Plan Delphi\n' })
  })

  it('handles server, empty-body and network errors', async () => {
    await errorCases(() => createConversation('Plan Delphi'), 'Could not start the conversation. Try again.')
  })
})

describe('continueConversation', () => {
  it('sends a follow-up unchanged and returns the AI reply', async () => {
    fetchMock.mockResolvedValue(json(201, message))
    await expect(continueConversation('c1', '  Where should I eat?\n')).resolves.toEqual(message)
    const [req] = fetchMock.mock.calls[0]
    expect(req.method).toBe('POST')
    expect(req.url).toBe('http://api.test/conversations/c1')
    expect(await req.json()).toEqual({ content: '  Where should I eat?\n' })
  })

  it('handles server, empty-body and network errors', async () => {
    await errorCases(() => continueConversation('c1', 'Where should I eat?'), 'Could not send your message. Try again.')
  })
})

describe('renameConversation', () => {
  it('sends the title unchanged and returns the stored conversation', async () => {
    const renamed = { ...conversation, title: '  Delphi in spring  ', updatedAt: '2026-07-20T15:00:00Z' }
    fetchMock.mockResolvedValue(json(200, renamed))
    await expect(renameConversation('c1', '  Delphi in spring  ')).resolves.toEqual(renamed)
    const [req] = fetchMock.mock.calls[0]
    expect(req.method).toBe('PATCH')
    expect(req.url).toBe('http://api.test/conversations/c1')
    expect(await req.json()).toEqual({ title: '  Delphi in spring  ' })
  })

  it('handles server, empty-body and network errors', async () => {
    await errorCases(() => renameConversation('c1', 'Delphi'), 'Could not rename this conversation. Try again.')
  })
})

describe('deleteConversation', () => {
  it('deletes the conversation', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    await expect(deleteConversation('c1')).resolves.toBeUndefined()
    const [req] = fetchMock.mock.calls[0]
    expect(req.method).toBe('DELETE')
    expect(req.url).toBe('http://api.test/conversations/c1')
  })

  it('handles server, empty-body and network errors', async () => {
    await errorCases(() => deleteConversation('c1'), 'Could not delete this conversation. Try again.')
  })
})

describe('deleteConversationMessage', () => {
  it('deletes one message from the conversation', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    await expect(deleteConversationMessage('c1', 'm1')).resolves.toBeUndefined()
    const [req] = fetchMock.mock.calls[0]
    expect(req.method).toBe('DELETE')
    expect(req.url).toBe('http://api.test/conversations/c1/messages/m1')
  })

  it('handles server, empty-body and network errors', async () => {
    await errorCases(() => deleteConversationMessage('c1', 'm1'), 'Could not delete this message. Try again.')
  })
})
