'use client'

import React, { useState, useEffect, useRef } from 'react'
import type { RequestType } from '@/types'
import { encodeImage, type ImageAttachment } from '@/lib/utils/image'
import { stripFieldMarkers } from '@/lib/agent/parse-field-markers'

type Message = {
  role: 'user' | 'assistant'
  content: string
  images?: ImageAttachment[]
}

interface Props {
  requestType: RequestType
  onTextUpdate?: (fullText: string) => void
  onSidebarToggle?: () => void
  sidebarOpen?: boolean
}

const ACCEPTED_IMAGE_TYPES = 'image/png,image/jpeg,image/jpg,image/webp,image/gif,image/svg+xml'

export default function ChatWindow({ requestType, onTextUpdate, onSidebarToggle, sidebarOpen }: Props) {
  const [messages, setMessages]       = useState<Message[]>([])
  const fullHistoryRef                = useRef<Message[]>([])
  const [input, setInput]             = useState('')
  const [pendingImages, setPendingImages] = useState<ImageAttachment[]>([])
  const [streaming, setStreaming]     = useState(false)
  const [briefReady, setBriefReady]   = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [notionStatus, setNotionStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [notionUrl, setNotionUrl]     = useState<string | null>(null)
  const bottomRef  = useRef<HTMLDivElement>(null)
  const inputRef   = useRef<HTMLTextAreaElement>(null)
  const fileRef    = useRef<HTMLInputElement>(null)

  useEffect(() => { startConversation() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  async function startConversation() {
    const trigger: Message[] = [{ role: 'user', content: '__start__' }]
    fullHistoryRef.current = trigger
    await sendToAgent(trigger, true)
  }

  async function sendToAgent(history: Message[], hiddenTrigger = false) {
    setStreaming(true)
    const visibleHistory = hiddenTrigger ? [] : history.filter((m) => m.content !== '__start__')
    const assistantIndex = visibleHistory.length
    setMessages([...visibleHistory, { role: 'assistant', content: '' }])

    try {
      const res = await fetch('/api/conversation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: requestType, messages: history }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Unknown error' }))
        setMessages((prev) => {
          const updated = [...prev]
          updated[assistantIndex] = { role: 'assistant', content: `Something went wrong: ${err.error}` }
          return updated
        })
        return
      }

      const reader  = res.body?.getReader()
      const decoder = new TextDecoder()
      let fullText  = ''

      if (reader) {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          fullText += decoder.decode(value, { stream: true })
          const captured = fullText
          onTextUpdate?.(captured)
          setMessages((prev) => {
            const updated = [...prev]
            updated[assistantIndex] = { role: 'assistant', content: captured }
            return updated
          })
        }
      }

      if (fullText.includes('---BRIEF_START---') && !briefReady) {
        setBriefReady(true)
        // Auto-push to Notion
        const briefMatch = fullText.match(/---BRIEF_START---([\s\S]*?)---BRIEF_END---/)
        if (briefMatch) {
          publishToNotion(briefMatch[1].trim())
        }
      }
    } finally {
      setStreaming(false)
      inputRef.current?.focus()
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    if (!files.length) return
    setUploadError(null)

    const encoded: ImageAttachment[] = []
    for (const file of files) {
      if (file.size > 20_000_000) {
        setUploadError(`${file.name} is too large (max 20MB)`)
        continue
      }
      try {
        encoded.push(await encodeImage(file))
      } catch {
        setUploadError(`Couldn't read ${file.name} — try a PNG or JPEG`)
      }
    }

    setPendingImages((prev) => [...prev, ...encoded])
    // Reset so the same file can be re-selected if needed
    e.target.value = ''
  }

  function removePendingImage(index: number) {
    setPendingImages((prev) => prev.filter((_, i) => i !== index))
  }

  async function handleSend() {
    const text   = input.trim()
    const images = pendingImages
    if ((!text && !images.length) || streaming) return

    setInput('')
    setPendingImages([])
    setUploadError(null)

    // Append last assistant message to full history
    const lastAssistant = messages[messages.length - 1]
    if (lastAssistant?.role === 'assistant' && lastAssistant.content) {
      fullHistoryRef.current = [...fullHistoryRef.current, lastAssistant]
    }

    const userMsg: Message = {
      role: 'user',
      content: text || (images.length ? 'Here are my brand assets — please analyse them.' : ''),
      ...(images.length ? { images } : {}),
    }
    fullHistoryRef.current = [...fullHistoryRef.current, userMsg]

    await sendToAgent(fullHistoryRef.current)
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() }
  }

  function collectAllImages(): { name: string; mediaType: string; data: string }[] {
    // Gather every image uploaded during the conversation
    const allImages: { name: string; mediaType: string; data: string }[] = []
    for (const msg of fullHistoryRef.current) {
      if (msg.images) {
        for (const img of msg.images) {
          allImages.push({ name: img.name, mediaType: img.mediaType, data: img.data })
        }
      }
    }
    // Also include any visible messages (in case fullHistoryRef is incomplete)
    for (const msg of messages) {
      if (msg.images) {
        for (const img of msg.images) {
          if (!allImages.some((a) => a.name === img.name && a.data === img.data)) {
            allImages.push({ name: img.name, mediaType: img.mediaType, data: img.data })
          }
        }
      }
    }
    return allImages
  }

  async function publishToNotion(briefContent: string) {
    setNotionStatus('sending')
    try {
      const images = collectAllImages()
      const res = await fetch('/api/brief/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ briefContent, requestType, images }),
      })
      if (!res.ok) throw new Error('Failed')
      const data = await res.json()
      setNotionStatus('sent')
      setNotionUrl(data.url ?? null)
    } catch {
      setNotionStatus('error')
    }
  }

  const canSend = (input.trim().length > 0 || pendingImages.length > 0) && !streaming

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
        {messages.map((msg, i) => <MessageBubble key={i} message={msg} />)}
        {streaming && messages[messages.length - 1]?.role !== 'assistant' && <TypingIndicator />}
        <div ref={bottomRef} />
      </div>

      {/* Brief ready banner with Notion status */}
      {briefReady && (
        <div className={`mx-4 mb-2 px-4 py-3 rounded-lg border text-sm flex items-center gap-2 ${
          notionStatus === 'error'
            ? 'bg-red-900/40 border-red-700 text-red-300'
            : 'bg-green-900/40 border-green-700 text-green-300'
          }`}>
          {notionStatus === 'sending' && (
            <>
              <span className="animate-pulse">↗</span>
              <span>Pushing brief to Notion...</span>
            </>
          )}
          {notionStatus === 'sent' && (
            <>
              <span>✓</span>
              <span>Brief saved to Notion</span>
              {notionUrl && (
                <a href={notionUrl} target="_blank" rel="noopener noreferrer"
                  className="ml-auto text-xs underline opacity-70 hover:opacity-100">
                  Open in Notion
                </a>
              )}
            </>
          )}
          {notionStatus === 'error' && (
            <>
              <span>✗</span>
              <span>Failed to push to Notion</span>
              <button
                onClick={() => {
                  const last = messages.findLast(m => m.role === 'assistant')
                  if (last) {
                    const match = last.content.match(/---BRIEF_START---([\s\S]*?)---BRIEF_END---/)
                    if (match) publishToNotion(match[1].trim())
                  }
                }}
                className="ml-auto text-xs underline opacity-70 hover:opacity-100"
              >Retry</button>
            </>
          )}
          {notionStatus === 'idle' && (
            <>
              <span>✓</span>
              <span>Brief generated</span>
            </>
          )}
        </div>
      )}

      {/* Input area */}
      <div className="px-4 pb-6 flex-shrink-0">

        {/* Pending image previews */}
        {pendingImages.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2">
            {pendingImages.map((img, i) => (
              <div key={i} className="relative group">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.preview}
                  alt={img.name}
                  className="h-16 w-16 object-cover rounded-lg border border-gray-700"
                />
                <button
                  onClick={() => removePendingImage(i)}
                  className="absolute -top-1.5 -right-1.5 bg-gray-900 border border-gray-700 text-gray-400 hover:text-white rounded-full w-5 h-5 flex items-center justify-center text-xs leading-none"
                  title="Remove"
                >×</button>
                <div className="absolute bottom-0 left-0 right-0 bg-black/60 rounded-b-lg px-1 py-0.5 text-[10px] text-gray-300 truncate">
                  {img.name}
                </div>
              </div>
            ))}
          </div>
        )}

        {uploadError && (
          <p className="text-xs text-red-400 mb-2 ml-1">{uploadError}</p>
        )}

        <div className="flex gap-2 items-end bg-gray-900 border border-gray-700 rounded-xl px-3 py-3 focus-within:border-blue-500 transition-colors">
          {/* Upload button */}
          <button
            onClick={() => fileRef.current?.click()}
            disabled={streaming}
            title="Attach brand assets (logo, guidelines, moodboard…)"
            className="flex-shrink-0 text-gray-500 hover:text-gray-300 disabled:opacity-40 p-1 rounded transition-colors"
          >
            <PaperclipIcon />
          </button>
          <input
            ref={fileRef}
            type="file"
            accept={ACCEPTED_IMAGE_TYPES}
            multiple
            className="hidden"
            onChange={handleFileChange}
          />

          <textarea
            ref={inputRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={streaming}
            placeholder={pendingImages.length ? 'Add a note, or just hit Send…' : 'Type your reply…'}
            className="flex-1 bg-transparent resize-none outline-none text-gray-100 placeholder-gray-600 text-sm leading-relaxed max-h-32 overflow-y-auto"
          />

          <button
            onClick={handleSend}
            disabled={!canSend}
            className="flex-shrink-0 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:cursor-not-allowed text-white text-sm px-4 py-1.5 rounded-lg transition-colors"
          >
            {streaming ? '…' : 'Send'}
          </button>
        </div>

        <div className="flex items-center justify-between mt-1.5 ml-1">
          <p className="text-xs text-gray-700">
            Enter to send · Shift+Enter for new line · 📎 attach logos &amp; brand assets
          </p>
          {onSidebarToggle && (
            <button
              onClick={onSidebarToggle}
              className="md:hidden text-xs text-gray-600 hover:text-gray-400 transition-colors"
            >
              {sidebarOpen ? 'Hide checklist' : 'Show checklist'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// Split text on hex color codes and render a swatch + code inline for each one.
// Only applied to assistant messages so user messages stay plain.
const HEX_RE = /(#[0-9A-Fa-f]{6})/g

function renderWithSwatches(text: string): React.ReactNode {
  const parts = text.split(HEX_RE)
  return parts.map((part, i) => {
    if (HEX_RE.test(part)) {
      // Reset lastIndex after the test
      HEX_RE.lastIndex = 0
      return (
        <span key={i} className="inline-flex items-center gap-1 mx-0.5 align-middle">
          <span
            className="inline-block w-4 h-4 rounded-sm border border-white/20 flex-shrink-0"
            style={{ backgroundColor: part }}
            title={part}
          />
          <span className="font-mono text-xs">{part}</span>
        </span>
      )
    }
    HEX_RE.lastIndex = 0
    return part
  })
}

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === 'user'
  const displayContent = isUser ? message.content : stripFieldMarkers(message.content)
  const briefMatch  = displayContent.match(/---BRIEF_START---([\s\S]*?)---BRIEF_END---/)
  const beforeBrief = briefMatch
    ? displayContent.slice(0, displayContent.indexOf('---BRIEF_START---'))
    : displayContent
  const briefContent = briefMatch?.[1]?.trim()

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-2xl w-full ${isUser ? 'ml-16' : 'mr-4'}`}>
        {!isUser && <div className="text-xs text-gray-600 mb-1 ml-1">The Brief Lebowski</div>}

        {/* Image attachments */}
        {isUser && message.images && message.images.length > 0 && (
          <div className="flex flex-wrap gap-2 justify-end mb-2">
            {message.images.map((img, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={i}
                src={img.preview}
                alt={img.name}
                title={img.name}
                className="h-24 w-24 object-cover rounded-xl border border-gray-700"
              />
            ))}
          </div>
        )}

        {(beforeBrief || !briefContent) && (
          <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap
            ${isUser
              ? 'bg-blue-600 text-white rounded-br-sm ml-auto max-w-lg'
              : 'bg-gray-800 text-gray-100 rounded-bl-sm'
            }`}>
            {isUser
              ? (beforeBrief || displayContent)
              : renderWithSwatches(beforeBrief || displayContent)
            }
          </div>
        )}

        {briefContent && (
          <div className="mt-3 rounded-xl border border-gray-700 bg-gray-900 overflow-hidden">
            <div className="px-4 py-2 border-b border-gray-700 bg-gray-800/50 flex items-center justify-between">
              <span className="text-xs font-medium text-gray-300">Generated Brief</span>
              <button
                onClick={() => navigator.clipboard.writeText(briefContent)}
                className="text-xs text-gray-500 hover:text-gray-300"
              >Copy</button>
            </div>
            <div className="px-4 py-4 text-sm text-gray-200 whitespace-pre-wrap font-mono leading-relaxed max-h-96 overflow-y-auto">
              {briefContent}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="bg-gray-800 rounded-2xl rounded-bl-sm px-4 py-3">
        <div className="flex gap-1 items-center h-4">
          {[0, 1, 2].map((i) => (
            <span key={i} className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce"
              style={{ animationDelay: `${i * 150}ms` }} />
          ))}
        </div>
      </div>
    </div>
  )
}

function PaperclipIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
    </svg>
  )
}
