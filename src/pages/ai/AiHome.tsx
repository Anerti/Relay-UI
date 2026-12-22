import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type ReactNode, type RefObject } from 'react'
import { useNavigate } from 'react-router'
import { conversationMessagesKey, createConversation } from '../../api/conversations'
import type { S } from '../../api/types'
import { Composer, focusRing } from '../../components/DashShell'
import Thread from '../../components/Thread'
import { addConversationReply } from '../aiData'
import { reconcileAiEffects } from './effects'

const SUGGESTIONS = ['Who is waiting on my reply?', 'Summarize my week', 'Any suspicious sign-ins?']

type Props = {
  userId: string | null
  isNew: boolean
  back: ReactNode
  slot: RefObject<HTMLDivElement | null>
}

export default function AiHome({ userId, isNew, back, slot }: Props) {
  const [draft, setDraft] = useState('')
  const [submittedAt, setSubmittedAt] = useState('')
  const client = useQueryClient()
  const navigate = useNavigate()
  const create = useMutation({
    mutationFn: ({ content }: { content: string; submittedAt: string }) => createConversation(content),
    onSuccess: (reply, { content, submittedAt: sentAt }) => {
      client.setQueryData(
        conversationMessagesKey(userId, reply.conversationId),
        addConversationReply(undefined, content, reply, sentAt),
      )
      navigate(`/dashboard/ai/${reply.conversationId}`, { replace: isNew })
    },
    onSettled: () => reconcileAiEffects(client, userId),
  })

  async function ask(content: string) {
    const submittedAt = new Date().toISOString()
    setSubmittedAt(submittedAt)
    await create.mutateAsync({ content, submittedAt })
  }

  const creating = create.isPending
  const prompt: S['ConversationMessage'] = {
    id: `pending-${submittedAt}`,
    conversationId: 'new',
    issuer: 'human',
    content: create.variables?.content ?? draft,
    createdAt: submittedAt,
    updatedAt: null,
  }

  return (
    <div className={`relative flex min-h-0 flex-1 flex-col ${creating ? '' : 'justify-end'}`}>
      {isNew && !creating && <div className="flex">{back}</div>}
      <div aria-hidden ref={slot} className={creating ? 'hidden' : 'min-h-0 flex-1'} />
      {creating ? (
        <>
          <div className="flex items-center gap-4 border-b border-stone-800 pb-4">
            {back}
            <h1 className="text-2xl font-bold italic">New conversation</h1>
          </div>
          <Thread
            label="New AI conversation"
            writing
            wide
            lines={[{ id: prompt.id, mine: true, ai: false, content: prompt.content, at: prompt.createdAt }]}
          />
          <Composer
            value={draft}
            onValueChange={setDraft}
            disabled
            wide
            label="Ask the AI"
            placeholder="Ask Relay anything…"
            onSend={ask}
            large
          />
        </>
      ) : (
        <div data-no-motes className="relative mx-auto w-full max-w-xl pt-4">
          <h1 className="text-center text-3xl text-balance">
            <span className="font-title">Ask </span>
            <span className="font-bold italic">anything.</span>
          </h1>
          <p className="mt-2 text-center text-pretty text-stone-400">The AI can read your messages, hosts and activity to answer.</p>
          <ul className="my-6 flex flex-wrap justify-center gap-2" aria-label="Suggested prompts">
            {SUGGESTIONS.map((suggestion) => (
              <li key={suggestion}>
                <button
                  type="button"
                  onClick={() => {
                    setDraft(suggestion)
                    create.reset()
                  }}
                  className={`min-h-11 cursor-pointer border border-stone-700 px-3 py-2 text-sm text-stone-300 transition-colors hover:border-gold hover:text-gold ${focusRing}`}
                >
                  {suggestion}
                </button>
              </li>
            ))}
          </ul>
          <Composer
            autoFocus={isNew}
            value={draft}
            onValueChange={(value) => {
              setDraft(value)
              create.reset()
            }}
            error={create.error?.message}
            label="Ask the AI"
            placeholder="Plan my week, summarize my inbox…"
            onSend={ask}
            large
          />
          <p className="mt-4 text-center text-sm text-stone-500">AI-generated answers can be wrong. Check important details.</p>
        </div>
      )}
    </div>
  )
}
