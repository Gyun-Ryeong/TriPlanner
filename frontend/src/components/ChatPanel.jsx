import { Fragment, useEffect, useRef, useState } from 'react'
import Markdown from 'react-markdown'
import { Link } from 'react-router-dom'
import {
  cancelMessage,
  newConversation,
  saveChatPlan,
  sendMessage,
  startChat,
  useRagChat,
} from '../chat/chatStore.js'
import { getChatProgress } from '../api/chat.js'
import { BotIcon, CheckIcon, CopyIcon, SendIcon } from './Icons.jsx'
import { Busy } from './Loading.jsx'
import './ChatPanel.css'

// RAG 서버는 모든 답변 끝에 '---' 와 고정 안내문(🛠 개발자 정보)을 붙인다 → 접어서 보여준다
const FOOTER_SEPARATOR = '\n---\n🛠'

const EXAMPLES = ['이번 주말 부산 2박 3일 일정 짜줘', '성남 맛집 알려줘', '제주 축제 알려줘']

function MarkdownLink({ node: _node, ...props }) {
  return <a {...props} target="_blank" rel="noreferrer" />
}

const MARKDOWN_COMPONENTS = { a: MarkdownLink }

// 챗봇이 만든 일정을 '내 여행'에 저장하는 버튼. 저장 후에는 일정 화면에서 직접 고칠 수 있다
function PlanSaveBar({ messageIndex, plans, saved }) {
  const [busyIndex, setBusyIndex] = useState(null)
  const [error, setError] = useState('')

  async function handleSave(planIndex) {
    if (busyIndex !== null) return
    setBusyIndex(planIndex)
    setError('')
    try {
      await saveChatPlan(messageIndex, planIndex)
    } catch (err) {
      setError(err.message ?? '일정을 저장하지 못했습니다.')
    } finally {
      setBusyIndex(null)
    }
  }

  return (
    <div className="chat-panel__save">
      {plans.map((plan, planIndex) =>
        saved?.[planIndex] ? (
          <Link key={planIndex} to={`/schedule/${saved[planIndex]}`} className="chat-panel__saved-link">
            ✅ {plan.request.title} 저장됨 · 보기/수정하기 →
          </Link>
        ) : (
          <button
            key={planIndex}
            type="button"
            className="btn btn-primary chat-panel__save-button"
            disabled={busyIndex !== null}
            onClick={() => handleSave(planIndex)}
          >
            <Busy busy={busyIndex === planIndex} text="저장 중...">
              {`💾 ${plans.length > 1 ? `${plan.label} ` : ''}일정 내 여행에 저장`}
            </Busy>
          </button>
        ),
      )}
      {error && <p className="chat-panel__save-error">{error}</p>}
    </div>
  )
}

function BotAvatar() {
  return (
    <span className="chat-panel__avatar" aria-hidden="true">
      <BotIcon size={16} />
    </span>
  )
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // 클립보드를 못 쓰는 환경(http 등)에서는 조용히 넘어간다
    }
  }

  return (
    <button type="button" className="chat-panel__copy" onClick={handleCopy}>
      {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />} {copied ? '복사됨' : '복사'}
    </button>
  )
}

function AssistantMessage({ content, copyable }) {
  const footerIndex = content.indexOf(FOOTER_SEPARATOR)
  const body = footerIndex === -1 ? content : content.slice(0, footerIndex)
  const footer = footerIndex === -1 ? '' : content.slice(footerIndex + '\n---\n'.length)
  const [footerTitle, ...footerLines] = footer.split('\n')

  return (
    <div className="chat-panel__assistant">
      <BotAvatar />
      <div className="chat-panel__assistant-body">
        <div className="chat-panel__markdown">
          <Markdown components={MARKDOWN_COMPONENTS}>{body}</Markdown>
        </div>
        {footer && (
          <details className="chat-panel__footer">
            <summary>{footerTitle}</summary>
            <div className="chat-panel__markdown">
              <Markdown components={MARKDOWN_COMPONENTS}>{footerLines.join('\n')}</Markdown>
            </div>
          </details>
        )}
        {copyable && <CopyButton text={body} />}
      </div>
    </div>
  )
}

const PROGRESS_POLL_MS = 1500

// 답변을 기다리는 동안 챗봇이 지금 하는 일을 1.5초마다 물어본다 ("날씨를 모으고 있어요" 등). 실패하면 조용히 넘어간다
function useChatProgress(sessionId) {
  const [step, setStep] = useState('')

  useEffect(() => {
    setStep('')
    if (!sessionId) return undefined
    let stopped = false
    let controller = null
    async function poll() {
      controller = new AbortController()
      try {
        const progress = await getChatProgress(sessionId, controller.signal)
        if (!stopped) setStep(progress?.busy ? (progress.step ?? '') : '')
      } catch {
        // 진행 상황은 보여주기용이라 실패해도 기본 문구를 보여준다
      }
    }
    poll()
    const timer = setInterval(poll, PROGRESS_POLL_MS)
    return () => {
      stopped = true
      clearInterval(timer)
      controller?.abort()
    }
  }, [sessionId])

  return step
}

// 답변을 기다리는 동안 점 애니메이션, 지금 하는 일, 경과 시간을 보여 준다.
// 경과 시간은 요청을 보낸 시각(since)에서 계산한다. 다른 대화에 갔다 와서 이 컴포넌트가 새로 만들어져도 이어서 센다
function PendingMessage({ since, sessionId, onCancel }) {
  const [now, setNow] = useState(() => Date.now())
  const step = useChatProgress(sessionId)

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  const seconds = since ? Math.max(0, Math.floor((now - since) / 1000)) : 0

  return (
    <div className="chat-panel__assistant">
      <BotAvatar />
      <div className="chat-panel__assistant-body chat-panel__pending">
        <span className="chat-panel__dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span>{step || '답변을 준비하고 있어요'} · {seconds}초</span>
        <p>일정을 만들 때는 1~3분 정도 걸릴 수 있어요.</p>
        {onCancel && (
          <button type="button" className="chat-panel__cancel" onClick={onCancel}>
            보내기 취소
          </button>
        )}
      </div>
    </div>
  )
}

export default function ChatPanel({ compact = false }) {
  const chatState = useRagChat()
  const { messages, pending, pendingSince, activeId, sessionId } = chatState
  const [input, setInput] = useState('')
  const listRef = useRef(null)
  const inputRef = useRef(null)

  // 입력 내용 길이에 맞춰 입력창 높이를 늘린다 (기본 줄 수보다 작아지지 않고, 최대 높이는 CSS 가 막는다)
  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [input])

  // 열려 있는 대화가 없을 때(처음 열었거나 24시간이 지나 지워졌을 때) 새 대화를 시작하고, 다른 대화로 옮기면 쓰던 입력은 비운다
  useEffect(() => {
    startChat()
    setInput('')
  }, [activeId])

  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [messages, pending])

  function submit(text) {
    if (!text.trim() || pending) return
    sendMessage(text)
    setInput('')
  }

  // 보낸 말을 취소하고, 그 말을 입력창에 되돌려 놓아 고쳐서 다시 보낼 수 있게 한다
  function handleCancel() {
    const text = cancelMessage()
    if (text) {
      setInput(text)
      inputRef.current?.focus()
    }
  }

  function handleKeyDown(event) {
    // 한글 입력 중(조합 중) Enter 는 글자 확정용이라 전송하지 않는다
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      submit(input)
    }
  }

  const showExamples = !pending && messages.length === 1 && messages[0].role === 'assistant'

  return (
    <div className={`chat-panel${compact ? ' chat-panel--compact' : ''}`}>
      <div className="chat-panel__toolbar">
        <button type="button" className="chat-panel__reset" onClick={newConversation}>
          새 대화
        </button>
      </div>

      <div className="chat-panel__messages" ref={listRef} aria-live="polite">
        {showExamples && (
          <div className="chat-panel__welcome">
            <span className="chat-panel__welcome-icon" aria-hidden="true">
              <BotIcon size={compact ? 22 : 28} />
            </span>
            <h2>어디로 떠나볼까요?</h2>
            <p>일정부터 맛집·숙소·축제까지 편하게 물어보세요.</p>
          </div>
        )}

        {messages.map((message, index) =>
          message.role === 'assistant' ? (
            <Fragment key={index}>
              {/* 맨 처음 인사말은 복사할 내용이 아니라서 버튼을 두지 않는다 */}
              <AssistantMessage content={message.content} copyable={index > 0} />
              {message.plans?.length > 0 && (
                <PlanSaveBar messageIndex={index} plans={message.plans} saved={message.saved} />
              )}
            </Fragment>
          ) : (
            <div key={index} className={`chat-panel__bubble chat-panel__bubble--${message.role}`}>
              {message.content}
            </div>
          ),
        )}

        {pending && (
          <PendingMessage
            since={pendingSince}
            sessionId={sessionId}
            onCancel={messages[messages.length - 1]?.role === 'user' ? handleCancel : null}
          />
        )}

        {showExamples && (
          <div className="chat-panel__examples">
            {EXAMPLES.map((example) => (
              <button key={example} type="button" className="chat-panel__example" onClick={() => submit(example)}>
                {example}
              </button>
            ))}
          </div>
        )}
      </div>

      <form
        className="chat-panel__form"
        onSubmit={(event) => {
          event.preventDefault()
          submit(input)
        }}
      >
        <textarea
          ref={inputRef}
          className="chat-panel__input"
          rows={compact ? 3 : 2}
          maxLength={1000}
          placeholder="예: 다음 주 강릉 1박 2일, 바다 보면서 쉬고 싶어요"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button
          type="submit"
          className="chat-panel__send"
          aria-label="전송"
          disabled={pending || !input.trim()}
        >
          <SendIcon size={18} />
        </button>
      </form>
    </div>
  )
}
