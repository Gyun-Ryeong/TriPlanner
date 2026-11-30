import { useSyncExternalStore } from 'react'
import { AUTH_CHANGED_EVENT, getAuth } from '../api/authStorage.js'
import { cancelChatMessage, resetChat, sendChatMessage } from '../api/chat.js'
import { importChatPlan } from '../api/trips.js'
import { toSavablePlans } from './planExport.js'

// 챗봇 페이지와 플로팅 위젯이 같은 대화 목록을 보도록 대화 상태를 한 곳에서 관리한다.
// 대화는 이 브라우저(localStorage)에 계정별로 저장하고, 고정(핀)하지 않은 대화는 만든 지 24시간 뒤에 지운다.
// 고정했다가 푼 대화는 고정을 푼 때부터 다시 24시간을 센다.
const STORAGE_PREFIX = 'triplanner_chats_'

export const CHAT_TTL_MS = 24 * 60 * 60 * 1000
export const MAX_CHATS = 10
export const MAX_PINNED = 5
const NEW_CHAT_TITLE = '새 대화'
export const TITLE_MAX_LENGTH = 20

const listeners = new Set()
// 응답을 기다리는 대화 id → 요청을 보낸 시각(ms). 다른 대화로 옮겨도 응답은 원래 대화에 붙고,
// 경과 시간은 이 시작 시각에서 계산하므로 대화를 오가도 0초로 돌아가지 않는다
const pendingSince = new Map()
// 응답을 기다리는 대화 id → 그 요청의 AbortController (취소할 때 쓴다)
const pendingControllers = new Map()
let data = load(currentUserId())
// 저장해 둔 대화 중 이미 24시간이 지난 것은 처음부터 지운다
purgeExpired()
let state = buildState()

function currentUserId() {
  return getAuth()?.userId ?? null
}

function storageKey(userId) {
  return `${STORAGE_PREFIX}${userId ?? 'anonymous'}`
}

function emptyData(userId) {
  return { userId, activeId: null, conversations: [] }
}

function load(userId) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(userId)))
    if (saved && Array.isArray(saved.conversations)) {
      return { userId, activeId: saved.activeId ?? null, conversations: saved.conversations }
    }
  } catch {
    // 저장된 값이 없거나 깨졌으면 새로 시작
  }
  return emptyData(userId)
}

function persist() {
  try {
    const { activeId, conversations } = data
    localStorage.setItem(storageKey(data.userId), JSON.stringify({ activeId, conversations }))
  } catch {
    // 저장소를 못 써도 화면의 대화는 유지된다
  }
}

function newId() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

function hasUserMessage(conversation) {
  return conversation.messages.some((message) => message.role === 'user')
}

function findConversation(id) {
  return data.conversations.find((conversation) => conversation.id === id) ?? null
}

// 24시간을 세기 시작한 때: 고정을 푼 적이 있으면 마지막으로 푼 때, 없으면 만든 때
function countStartedAt(conversation) {
  return conversation.unpinnedAt ?? conversation.createdAt
}

export function expiresAt(conversation) {
  return countStartedAt(conversation) + CHAT_TTL_MS
}

function isExpired(conversation, now) {
  return !conversation.pinned && now >= expiresAt(conversation)
}

// 서버(RAG)에 남은 대화 기억도 함께 정리한다
function discard(conversations) {
  conversations.forEach((conversation) => {
    pendingSince.delete(conversation.id)
    pendingControllers.delete(conversation.id)
    if (conversation.sessionId) resetChat(conversation.sessionId).catch(() => {})
  })
}

// 고정하지 않은 채 24시간이 지난 대화를 지운다. 지운 게 있으면 true
function purgeExpired() {
  const now = Date.now()
  const expired = data.conversations.filter((conversation) => isExpired(conversation, now))
  if (expired.length === 0) return false
  data = { ...data, conversations: data.conversations.filter((conversation) => !expired.includes(conversation)) }
  if (!findConversation(data.activeId)) data = { ...data, activeId: null }
  discard(expired)
  return true
}

function buildState() {
  const active = findConversation(data.activeId)
  // 목록에는 사용자가 한 번이라도 말을 건 대화만 보여준다 (인사말만 있는 새 대화는 제외). 고정 먼저, 그 안에서는 최신순
  const conversations = data.conversations
    .filter(hasUserMessage)
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt - a.createdAt)
  return {
    userId: data.userId,
    activeId: data.activeId,
    conversations,
    pinnedCount: conversations.filter((conversation) => conversation.pinned).length,
    sessionId: active?.sessionId ?? null,
    messages: active?.messages ?? [],
    pending: active ? pendingSince.has(active.id) : false,
    pendingSince: active ? (pendingSince.get(active.id) ?? null) : null,
  }
}

function commit() {
  purgeExpired()
  state = buildState()
  persist()
  listeners.forEach((listener) => listener())
}

function patchConversation(id, update) {
  data = {
    ...data,
    conversations: data.conversations.map((conversation) => (conversation.id === id ? update(conversation) : conversation)),
  }
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

window.addEventListener(AUTH_CHANGED_EVENT, () => {
  if (data.userId !== currentUserId()) {
    pendingSince.clear()
    pendingControllers.clear()
    data = load(currentUserId())
    commit()
  }
})

// 다른 탭에서 대화를 바꾸면 이 탭도 같은 내용을 보여준다
window.addEventListener('storage', (event) => {
  if (event.key !== storageKey(data.userId)) return
  const active = data.activeId
  data = load(data.userId)
  if (!findConversation(data.activeId) && findConversation(active)) data = { ...data, activeId: active }
  state = buildState()
  listeners.forEach((listener) => listener())
})

// 탭을 열어 둔 채 24시간이 지나는 대화도 지운다
setInterval(() => {
  if (purgeExpired()) commit()
}, 60 * 1000)

async function request(id, message) {
  const conversation = findConversation(id)
  if (!conversation) return
  const controller = new AbortController()
  pendingSince.set(id, Date.now())
  pendingControllers.set(id, controller)
  commit()
  try {
    const response = await sendChatMessage(conversation.sessionId, message, controller.signal)
    // 사용자가 취소했거나, 응답을 기다리는 사이 지워진 대화면 버린다
    if (controller.signal.aborted || !findConversation(id)) return
    patchConversation(id, (c) => ({
      ...c,
      // RAG 서버가 재시작돼 세션이 사라졌으면 새 session_id 가 오므로 항상 갱신한다
      sessionId: response.session_id,
      messages: [
        ...c.messages,
        // plans: '내 여행에 저장'할 수 있는 일정, saved: 저장된 일정의 tripId (plans 순서 기준)
        { role: 'assistant', content: response.reply, plans: toSavablePlans(response), saved: {} },
      ],
    }))
  } catch (error) {
    if (!controller.signal.aborted && findConversation(id)) {
      patchConversation(id, (c) => ({ ...c, messages: [...c.messages, { role: 'error', content: error.message }] }))
    }
  } finally {
    // 취소한 요청은 cancelMessage 가 이미 정리했다 (그 사이 같은 대화에서 새 요청을 보냈을 수 있어 건드리지 않는다)
    if (!controller.signal.aborted) {
      pendingSince.delete(id)
      pendingControllers.delete(id)
      commit()
    }
  }
}

// 답변을 기다리는 중인 말을 취소한다: 요청을 끊고, 보낸 말을 대화에서 지우고, 서버의 대화 기억도 그 말을 보내기 전으로 되돌린다.
// 지운 말(입력창에 다시 채워 고쳐 쓸 수 있게)을 돌려준다. 취소할 게 없으면 null
export function cancelMessage() {
  const active = findConversation(data.activeId)
  const controller = active ? pendingControllers.get(active.id) : null
  if (!active || !controller) return null
  const last = active.messages[active.messages.length - 1]
  if (last?.role !== 'user') return null // 인사말을 기다리는 중이면 취소할 말이 없다

  controller.abort()
  pendingControllers.delete(active.id)
  pendingSince.delete(active.id)
  patchConversation(active.id, (c) => {
    const messages = c.messages.slice(0, -1)
    // 이 말이 첫 질문이라 대화 제목이 됐다면 제목도 되돌린다
    return { ...c, messages, title: messages.some((m) => m.role === 'user') ? c.title : NEW_CHAT_TITLE }
  })
  commit()
  if (active.sessionId) cancelChatMessage(active.sessionId).catch(() => {})
  return last.content
}

// 사용자가 말을 걸지 않은(인사말뿐인) 대화는 목록에 남기지 않고 정리한다
function dropIfUnused(id) {
  const conversation = findConversation(id)
  if (!conversation || hasUserMessage(conversation)) return
  data = { ...data, conversations: data.conversations.filter((c) => c.id !== id) }
  discard([conversation])
}

function createConversation() {
  dropIfUnused(data.activeId)

  // 10개를 넘기지 않도록 고정하지 않은 대화 중 곧 사라질 것부터 지운다 (고정은 최대 5개라 지울 대화가 항상 있다)
  while (data.conversations.length >= MAX_CHATS) {
    const oldest = data.conversations.filter((c) => !c.pinned).sort((a, b) => countStartedAt(a) - countStartedAt(b))[0]
    if (!oldest) break
    data = { ...data, conversations: data.conversations.filter((c) => c !== oldest) }
    discard([oldest])
  }

  const conversation = { id: newId(), sessionId: null, title: NEW_CHAT_TITLE, createdAt: Date.now(), pinned: false, messages: [] }
  data = { ...data, activeId: conversation.id, conversations: [...data.conversations, conversation] }
  request(conversation.id, '')
}

// 처음 열었을 때 열려 있는 대화가 없으면 새로 만들고, 인사말이 없으면 받아온다
export function startChat() {
  purgeExpired()
  const active = findConversation(data.activeId)
  if (!active) createConversation()
  else if (active.messages.length === 0 && !pendingSince.has(active.id)) request(active.id, '')
}

export function sendMessage(text) {
  const message = text.trim()
  const active = findConversation(data.activeId)
  if (!message || !active || pendingSince.has(active.id)) return
  patchConversation(active.id, (c) => ({
    ...c,
    // 대화 제목은 첫 질문의 앞부분
    title: hasUserMessage(c) ? c.title : message.length > TITLE_MAX_LENGTH ? `${message.slice(0, TITLE_MAX_LENGTH)}…` : message,
    messages: [...c.messages, { role: 'user', content: message }],
  }))
  commit()
  request(active.id, message)
}

// 지금 대화를 목록에 남겨 두고 새 대화를 시작한다. 이미 새 대화(말을 걸기 전)면 그대로 둔다
export function newConversation() {
  const active = findConversation(data.activeId)
  if (active && !hasUserMessage(active)) return
  createConversation()
}

export function selectConversation(id) {
  if (!findConversation(id) || id === data.activeId) return
  dropIfUnused(data.activeId)
  data = { ...data, activeId: id }
  commit()
}

// 대화 제목을 바꾼다 (앞뒤 공백 제거, 최대 TITLE_MAX_LENGTH 자). 'renamed' | 'unchanged' | 'empty'(빈 제목은 저장 안 함) | 'missing'
export function renameConversation(id, title) {
  const conversation = findConversation(id)
  if (!conversation) return 'missing'
  const next = title.trim().slice(0, TITLE_MAX_LENGTH)
  if (!next) return 'empty'
  if (next === conversation.title) return 'unchanged'
  patchConversation(id, (c) => ({ ...c, title: next }))
  commit()
  return 'renamed'
}

// 'pinned' | 'unpinned' | 'limit'(고정 개수 초과) | 'missing'. 고정을 풀면 그때부터 다시 24시간을 센다
export function togglePin(id) {
  const conversation = findConversation(id)
  if (!conversation) return 'missing'
  if (!conversation.pinned && state.pinnedCount >= MAX_PINNED) return 'limit'
  patchConversation(id, (c) => (c.pinned ? { ...c, pinned: false, unpinnedAt: Date.now() } : { ...c, pinned: true }))
  commit()
  return conversation.pinned ? 'unpinned' : 'pinned'
}

// 대화 하나를 바로 지운다 (서버의 대화 기억도 함께). 고정된 대화는 지우지 않고 'pinned' 를 돌려준다.
// 열려 있던 대화를 지우면 열린 대화가 없는 상태가 되고, 챗봇 화면이 열려 있으면 새 대화를 시작한다
// 'deleted' | 'pinned' | 'missing'
export function deleteConversation(id) {
  const conversation = findConversation(id)
  if (!conversation) return 'missing'
  if (conversation.pinned) return 'pinned'
  data = { ...data, conversations: data.conversations.filter((c) => c.id !== id) }
  if (data.activeId === id) data = { ...data, activeId: null }
  discard([conversation])
  commit()
  return 'deleted'
}

// 회원 탈퇴: 이 브라우저에 저장한 그 계정의 대화를 고정한 것까지 모두 지운다.
// 탈퇴한 계정은 서버가 요청을 받지 않으므로 서버(RAG)의 대화 기억은 만료되도록 둔다.
// 곧 로그인 화면으로 넘어가므로 listener 는 부르지 않는다 (챗봇 창이 열려 있으면 새 대화를 만들어 다시 저장한다)
export function removeChatsOfUser(userId) {
  if (data.userId === userId) {
    pendingControllers.forEach((controller) => controller.abort())
    pendingControllers.clear()
    pendingSince.clear()
    data = emptyData(null)
    state = buildState()
  }
  localStorage.removeItem(storageKey(userId))
}

// 답변에 담긴 일정을 '내 여행'으로 저장하고 저장된 여행 정보를 돌려준다
export async function saveChatPlan(messageIndex, planIndex) {
  const conversationId = data.activeId
  const message = findConversation(conversationId)?.messages[messageIndex]
  const plan = message?.plans?.[planIndex]
  if (!plan) throw new Error('저장할 일정을 찾지 못했습니다.')

  const trip = await importChatPlan(plan.request)
  // 저장하는 사이 대화가 지워졌으면 표시만 건너뛴다 (여행은 이미 저장됨)
  if (findConversation(conversationId)?.messages[messageIndex] === message) {
    const updated = { ...message, saved: { ...message.saved, [planIndex]: trip.tripId } }
    patchConversation(conversationId, (c) => ({ ...c, messages: c.messages.map((m, i) => (i === messageIndex ? updated : m)) }))
    commit()
  }
  return trip
}

export function useRagChat() {
  return useSyncExternalStore(subscribe, () => state)
}
