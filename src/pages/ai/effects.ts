import type { QueryClient } from '@tanstack/react-query'
import { conversationAccountKey, conversationsKey } from '../../api/conversations'
import { hostsKey, logKey, logsKey } from '../../api/hosts'

export function reconcileAiEffects(client: QueryClient, userId: string | null) {
  client.invalidateQueries({ queryKey: conversationsKey(userId) })
  client.invalidateQueries({ queryKey: conversationAccountKey(userId) })
  client.invalidateQueries({ queryKey: hostsKey(userId) })
  client.invalidateQueries({ queryKey: logsKey(userId) })
  client.invalidateQueries({ queryKey: logKey(userId) })
  client.invalidateQueries({ queryKey: ['user', userId] })
  client.invalidateQueries({ queryKey: ['users', userId] })
}
