import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import {
  conversationDetailKey,
  conversationKey,
  conversationsKey,
  conversationsQuery,
  deleteConversation,
  renameConversation,
} from '../../api/conversations'
import { actionButton } from '../../components/actionButton'
import { focusRing, heading } from '../../components/DashShell'
import FormError from '../../components/FormError'
import Pager from '../../components/Pager'
import { lastPage, requestedPage } from '../paging'
import { validateSearch } from '../searchRule'
import DeleteDialog from './DeleteDialog'

const SEARCH_DELAY_MS = 300
const PAGE_SIZE = 20

const rowClass = (active: boolean) =>
  `border-l-2 transition-colors ${
    active ? 'border-gold bg-stone-900 text-stone-100' : 'border-transparent text-stone-300 hover:bg-stone-900/60'
  }`

const filtered = (key: string, value: string) => (params: URLSearchParams) => {
  if (value) params.set(key, value)
  else params.delete(key)
  params.delete('page')
  return params
}

function Skeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading conversations…</span>
      <ul aria-hidden className="mt-6 space-y-2 px-4">
        {Array.from({ length: 6 }, (_, index) => (
          <li key={index} className="flex items-center gap-4 py-2 motion-safe:animate-pulse">
            <span className="h-5 flex-1 bg-stone-900" />
            <span className="h-4 w-12 bg-stone-900/70" />
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function AiList({ userId, selected }: { userId: string | null; selected?: string }) {
  const client = useQueryClient()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const search = params.get('q') ?? ''
  const page = requestedPage(params.get('page'), PAGE_SIZE)
  const [input, setInput] = useState(search)
  const [seen, setSeen] = useState(search)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameDraft, setRenameDraft] = useState('')
  const [confirmDelete, setConfirmDelete] = useState<{ id: string; title: string } | null>(null)
  const renameTriggers = useRef(new Map<string, HTMLButtonElement>())
  const previousRenaming = useRef<string | null>(null)
  if (search !== seen) {
    setSeen(search)
    if (search !== input.trim()) setInput(search)
  }
  const problem = validateSearch(input.trim())
  const conversations = useQuery({
    ...conversationsQuery(userId, { search: search || undefined, page, size: PAGE_SIZE, order: 'desc' }),
    placeholderData: keepPreviousData,
  })
  const pages = lastPage(conversations.data?.meta)
  const aiHome = `/dashboard/ai${params.toString() ? `?${params}` : ''}`
  const rename = useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) => renameConversation(id, title),
    onSuccess: (updated, { id }) => {
      client.setQueryData(conversationDetailKey(userId, id), updated)
      client.invalidateQueries({ queryKey: conversationsKey(userId) })
      setRenamingId(null)
      setRenameDraft('')
    },
  })
  const remove = useMutation({
    mutationFn: (id: string) => deleteConversation(id),
    onSuccess: (_, id) => {
      client.removeQueries({ queryKey: conversationKey(userId, id) })
      client.invalidateQueries({ queryKey: conversationsKey(userId) })
      setConfirmDelete(null)
      if (selected === id) navigate(aiHome, { replace: true })
    },
  })

  useEffect(() => {
    const previous = previousRenaming.current
    previousRenaming.current = renamingId
    if (previous && !renamingId) renameTriggers.current.get(previous)?.focus()
  }, [renamingId])

  useEffect(() => {
    for (const conversation of conversations.data?.data ?? []) {
      client.setQueryData(conversationDetailKey(userId, conversation.id), conversation)
    }
  }, [client, conversations.data, userId])

  useEffect(() => {
    if (conversations.isPlaceholderData || !conversations.data || page <= pages) return
    setParams(
      (current) => {
        if (pages > 1) current.set('page', String(pages))
        else current.delete('page')
        return current
      },
      { replace: true },
    )
  }, [conversations.data, conversations.isPlaceholderData, page, pages, setParams])

  const update = (key: string, value: string) => setParams(filtered(key, value), { replace: true })

  useEffect(() => {
    const next = input.trim()
    if (next === search || validateSearch(next)) return
    const timer = setTimeout(() => setParams(filtered('q', next), { replace: true }), SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [input, search, setParams])

  const go = (next: number) =>
    setParams(
      (current) => {
        if (next > 1) current.set('page', String(next))
        else current.delete('page')
        return current
      },
      { replace: true },
    )

  const clear = () => {
    setInput('')
    update('q', '')
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Link
        to="/dashboard/ai/new"
        className={`mx-4 border border-gold/40 py-2 text-center text-lg font-bold italic transition-colors hover:border-gold hover:text-gold ${focusRing}`}
      >
        New AI chat
      </Link>
      <div role="search" className="mx-4 mt-4">
        <label className="relative block">
          <span className="sr-only">Search AI chats</span>
          <input
            type="search"
            name="conversation-search"
            autoComplete="off"
            value={input}
            maxLength={100}
            placeholder="Search AI chats…"
            aria-invalid={!!problem}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => event.key === 'Escape' && clear()}
            className="w-full border-b border-stone-800 bg-transparent py-1.5 pr-8 caret-gold outline-none placeholder:text-stone-600 focus:border-gold [&::-webkit-search-cancel-button]:hidden"
          />
          {input && (
            <button
              type="button"
              onClick={clear}
              aria-label="Clear conversation search"
              className={`absolute right-0 -bottom-1 size-11 cursor-pointer text-stone-400 transition-colors hover:text-gold ${focusRing}`}
            >
              <span aria-hidden>✕</span>
            </button>
          )}
        </label>
        <FormError message={problem} compact />
      </div>

      <div className="mt-2 min-h-0 flex-1 overflow-y-auto" aria-busy={conversations.isPlaceholderData}>
        <h2 className={`mt-6 mb-2 px-4 ${heading}`}>Conversations</h2>
        {conversations.isPending ? (
          <Skeleton />
        ) : conversations.isError ? (
          <div className="px-4">
            <FormError message={conversations.error.message} compact focus />
            <button type="button" onClick={() => conversations.refetch()} className={`mt-3 ${actionButton}`}>
              Try again
            </button>
          </div>
        ) : conversations.data.data.length === 0 ? (
          <div className="px-4 py-2 text-sm text-stone-500">
            <p>{conversations.data.meta.total > 0 ? 'Nothing on this page.' : search ? `No chats match “${search}”.` : 'No AI conversations yet.'}</p>
            {conversations.data.meta.total > 0 ? (
              <button type="button" onClick={() => go(pages)} className={`mt-3 ${actionButton}`}>
                Last page
              </button>
            ) : (
              search && (
                <button type="button" onClick={clear} className={`mt-3 ${actionButton}`}>
                  Clear search
                </button>
              )
            )}
          </div>
        ) : (
          <ul className={`px-4 transition-opacity ${conversations.isPlaceholderData ? 'opacity-50' : ''}`}>
            {conversations.data.data.map((conversation) => {
              const active = selected === conversation.id
              const isRenaming = renamingId === conversation.id
              return (
                <li key={conversation.id} className={rowClass(active)}>
                  {isRenaming ? (
                    <form
                      className="flex flex-col gap-2 px-4 py-2"
                      onSubmit={(event) => {
                        event.preventDefault()
                        if (renameDraft.trim()) rename.mutate({ id: conversation.id, title: renameDraft })
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <label htmlFor={`rename-${conversation.id}`} className="sr-only">
                          Conversation title
                        </label>
                        <input
                          id={`rename-${conversation.id}`}
                          name="title"
                          autoComplete="off"
                          autoFocus
                          readOnly={rename.isPending}
                          value={renameDraft}
                          onChange={(event) => {
                            setRenameDraft(event.target.value)
                            rename.reset()
                          }}
                          className="min-h-11 min-w-0 flex-1 border-b border-gold bg-transparent caret-gold outline-none"
                        />
                        <button
                          type="submit"
                          disabled={rename.isPending || !renameDraft.trim()}
                          className={`min-h-11 cursor-pointer px-1 text-sm text-gold disabled:cursor-wait disabled:text-stone-600 ${focusRing}`}
                        >
                          {rename.isPending ? 'Saving…' : 'Save'}
                        </button>
                        <button
                          type="button"
                          disabled={rename.isPending}
                          onClick={() => {
                            setRenamingId(null)
                            setRenameDraft('')
                            rename.reset()
                          }}
                          className={`min-h-11 cursor-pointer px-1 text-sm text-stone-400 hover:text-stone-100 disabled:cursor-wait ${focusRing}`}
                        >
                          Cancel
                        </button>
                      </div>
                      {rename.isError && <FormError message={rename.error.message} compact focus />}
                    </form>
                  ) : (
                    <div className="flex items-center">
                      <Link
                        to={{ pathname: `/dashboard/ai/${conversation.id}`, search: params.toString() }}
                        aria-current={active ? 'page' : undefined}
                        title={conversation.title}
                        className={`flex min-h-11 min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left ${focusRing}`}
                      >
                        <span className="min-w-0 flex-1 truncate italic">{conversation.title}</span>
                      </Link>
                      <div className="flex shrink-0 items-center pr-1">
                        <button
                          type="button"
                          ref={(element) => {
                            if (element) renameTriggers.current.set(conversation.id, element)
                            else renameTriggers.current.delete(conversation.id)
                          }}
                          aria-label={`Rename ${conversation.title}`}
                          title="Rename"
                          disabled={remove.isPending}
                          onClick={() => {
                            setRenamingId(conversation.id)
                            setRenameDraft(conversation.title)
                            rename.reset()
                          }}
                          className={`grid size-9 cursor-pointer place-items-center text-stone-500 transition-colors hover:text-gold disabled:cursor-wait disabled:opacity-50 ${focusRing}`}
                        >
                          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden>
                            <path d="M4 20h4l10-10-4-4L4 16zM13.5 6.5l4 4" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${conversation.title}`}
                          title="Delete"
                          disabled={remove.isPending}
                          onClick={() => {
                            setConfirmDelete({ id: conversation.id, title: conversation.title })
                            remove.reset()
                          }}
                          className={`grid size-9 cursor-pointer place-items-center text-stone-500 transition-colors hover:text-red-300 disabled:cursor-wait disabled:opacity-50 ${focusRing}`}
                        >
                          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden>
                            <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>
      <div className="shrink-0 px-2 pb-2">
        <Pager page={page} pages={pages} onGo={go} label="AI conversation pages" />
      </div>
      <DeleteDialog
        open={confirmDelete !== null}
        title={confirmDelete?.title ?? ''}
        pending={remove.isPending}
        error={remove.error?.message}
        onCancel={() => {
          setConfirmDelete(null)
          remove.reset()
        }}
        onDelete={() => {
          if (confirmDelete) remove.mutate(confirmDelete.id)
        }}
      />
    </div>
  )
}
