import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import {
  conversationMessagesKey,
  conversationQuery,
  continueConversation,
  listConversationMessages,
} from '../../api/conversations'
import { actionButton } from '../../components/actionButton'
import { Composer, focusRing, When } from '../../components/DashShell'
import FormError from '../../components/FormError'
import Thread, { type Line } from '../../components/Thread'
import { addConversationReply, CONVERSATION_PAGE_SIZE, earlierConversationPage, orderConversationPages, type Transcript } from '../aiData'
import { reconcileAiEffects } from './effects'

function ThreadSkeleton() {
  return (
    <div role="status" className="mx-auto flex min-h-0 w-full flex-1 flex-col justify-end gap-6 py-8">
      <span className="sr-only">Loading conversation…</span>
      <div aria-hidden className="flex w-3/4 flex-col gap-2 motion-safe:animate-pulse">
        <span className="h-5 w-full bg-stone-900" />
        <span className="h-5 w-2/3 bg-stone-900" />
      </div>
      <div aria-hidden className="flex w-2/3 flex-col items-end gap-2 self-end motion-safe:animate-pulse">
        <span className="h-5 w-full bg-stone-900" />
        <span className="h-4 w-16 bg-stone-900/70" />
      </div>
    </div>
  )
}

type Props = {
  userId: string | null
  conversationId: string
  back: ReactNode
  sidebarHidden: boolean
  onToggleSidebar: () => void
}

export default function AiConversation({ userId, conversationId, back, sidebarHidden, onToggleSidebar }: Props) {
  const client = useQueryClient()
  const details = useQuery(conversationQuery(client, userId, conversationId))
  const [draft, setDraft] = useState('')
  const [submittedAt, setSubmittedAt] = useState('')
  const title = details.data?.title ?? 'AI conversation'

  const messages = useInfiniteQuery({
    queryKey: conversationMessagesKey(userId, conversationId),
    queryFn: ({ pageParam }) =>
      listConversationMessages(userId!, conversationId, { order: 'desc', page: pageParam, size: CONVERSATION_PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: earlierConversationPage,
    enabled: !!userId,
  })

  const reply = useMutation({
    mutationFn: ({ content }: { content: string; submittedAt: string }) => continueConversation(conversationId, content),
    onSuccess: (agent, { content, submittedAt: sentAt }) => {
      client.setQueryData<Transcript | undefined>(conversationMessagesKey(userId, conversationId), (current) =>
        addConversationReply(current, content, agent, sentAt),
      )
    },
    onSettled: () => reconcileAiEffects(client, userId),
  })

  async function send(content: string) {
    const submittedAt = new Date().toISOString()
    setSubmittedAt(submittedAt)
    await reply.mutateAsync({ content, submittedAt })
  }

  const turns = orderConversationPages(messages.data?.pages ?? [])
  const lines: Line[] = turns.map((turn) => ({
    id: turn.id,
    mine: turn.issuer === 'human',
    ai: turn.issuer === 'agent',
    content: turn.content,
    at: turn.createdAt,
  }))
  if (reply.isPending) {
    lines.push({
      id: `pending-${submittedAt}`,
      mine: true,
      ai: false,
      content: reply.variables.content,
      at: submittedAt,
    })
  }

  const top = messages.hasNextPage ? (
    <li className="self-center">
      <button
        type="button"
        disabled={messages.isFetchingNextPage}
        onClick={() => messages.fetchNextPage()}
        className={`min-h-11 cursor-pointer px-4 py-2 text-sm text-stone-400 transition-colors hover:text-gold disabled:cursor-wait disabled:text-stone-600 ${focusRing}`}
      >
        {messages.isFetchingNextPage ? 'Loading earlier messages…' : 'Load earlier messages'}
      </button>
    </li>
  ) : undefined

  const backgroundError = messages.isError && messages.data ? messages.error : null

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="grid min-h-14 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2 border-b border-stone-800 pb-4 max-sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex items-center gap-2 justify-self-start max-sm:col-start-1 max-sm:row-start-1">
          {back}
          <button
            type="button"
            aria-label={sidebarHidden ? 'Show sidebar' : 'Hide sidebar'}
            title={sidebarHidden ? 'Show sidebar' : 'Hide sidebar'}
            aria-pressed={sidebarHidden}
            onClick={onToggleSidebar}
            className={`hidden min-h-11 min-w-11 cursor-pointer place-items-center text-stone-400 transition-colors hover:text-gold lg:inline-grid ${focusRing}`}
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
              <path d="M4 5h16v14H4zM9 5v14" />
              {sidebarHidden ? <path d="M12.5 9.5 15 12l-2.5 2.5" /> : <path d="M15 9.5 12.5 12l2.5 2.5" />}
            </svg>
          </button>
        </div>
        <h1
          title={title}
          className="min-w-0 truncate text-center text-2xl font-bold italic max-sm:col-span-2 max-sm:row-start-2"
        >
          {title}
        </h1>
        <div className="justify-self-end text-sm max-sm:col-start-2 max-sm:row-start-1">
          {details.data && <When iso={details.data.createdAt} className="text-stone-400" />}
        </div>
      </div>
      {backgroundError && (
        <div className="mx-auto w-full">
          <FormError message={backgroundError.message} compact />
          <button
            type="button"
            onClick={() => (messages.isFetchNextPageError ? messages.fetchNextPage() : messages.refetch())}
            className={`my-2 ${actionButton}`}
          >
            Try again
          </button>
        </div>
      )}
      {messages.isPending ? (
        <ThreadSkeleton />
      ) : messages.isError && !messages.data ? (
        <div className="m-auto w-full max-w-xl py-8">
          <FormError message={messages.error.message} compact focus />
          <button type="button" onClick={() => messages.refetch()} className={`mt-4 ${actionButton}`}>
            Try again
          </button>
        </div>
      ) : (
        <>
          <Thread
            label={`Messages in ${title}`}
            lines={lines}
            writing={reply.isPending}
            top={top}
            wide
            onLoadEarlier={
              messages.hasNextPage && !messages.isFetchNextPageError ? () => void messages.fetchNextPage() : undefined
            }
            loadingEarlier={messages.isFetchingNextPage}
          />
          <Composer
            autoFocus
            wide
            disabled={reply.isPending}
            value={draft}
            onValueChange={(value) => {
              setDraft(value)
              reply.reset()
            }}
            error={reply.error?.message}
            label="Ask a follow-up"
            placeholder="Ask a follow-up…"
            onSend={send}
          />
        </>
      )}
    </div>
  )
}
