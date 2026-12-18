import { request } from '../../api/request'
import type { Presence } from '../../ui/Presence'

export const MAX_LENGTH = 500

export type Message = { id: number; mine: boolean; text: string; date: string }
export type Correspondent = { pseudo: string; avatar: string | null; status: Presence }
export type Conversation = Correspondent & { unread: number; last: Omit<Message, 'id'> }
export type Thread = { player: Correspondent; messages: Message[] }

export const conversationsPath = '/api/chat'
export const threadPath = (pseudo: string) => `/api/chat/${encodeURIComponent(pseudo)}`
export const chatPagePath = (pseudo?: string) => (pseudo ? `/messages/${encodeURIComponent(pseudo)}` : '/messages')

export const sendMessage = (pseudo: string, text: string) => request<Thread>(threadPath(pseudo), { text })

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString()

// The time alone today, the day alone before.
export function messageTime(iso: string) {
  const date = new Date(iso)
  return sameDay(date, new Date())
    ? date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
}

export const fullTime = (iso: string) => new Date(iso).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })
