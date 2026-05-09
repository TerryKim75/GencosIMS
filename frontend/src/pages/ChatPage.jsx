import React, { useState, useEffect, useRef, useCallback } from 'react'
import { api } from '../api'
import styles from './ChatPage.module.css'

export default function ChatPage({ channel, user }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [wsStatus, setWsStatus] = useState('connecting')
  const [typing, setTyping] = useState([])
  const wsRef = useRef(null)
  const bottomRef = useRef(null)
  const typingTimerRef = useRef({})

  // Load history
  useEffect(() => {
    api.getMessages(channel.id).then(setMessages).catch(console.error)
  }, [channel.id])

  // WebSocket
  useEffect(() => {
    const token = localStorage.getItem('token')
    const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/channel/${channel.id}?token=${token}`)
    wsRef.current = ws
    setWsStatus('connecting')

    ws.onopen = () => setWsStatus('connected')
    ws.onclose = () => setWsStatus('disconnected')
    ws.onerror = () => setWsStatus('error')

    ws.onmessage = (e) => {
      const data = JSON.parse(e.data)
      if (data.type === 'message') {
        setMessages(prev => [...prev, data])
      } else if (data.type === 'typing') {
        if (data.user_id === user.id) return
        setTyping(prev => {
          if (prev.includes(data.username)) return prev
          return [...prev, data.username]
        })
        clearTimeout(typingTimerRef.current[data.username])
        typingTimerRef.current[data.username] = setTimeout(() => {
          setTyping(prev => prev.filter(u => u !== data.username))
        }, 2500)
      }
    }

    return () => { ws.close(); wsRef.current = null }
  }, [channel.id])

  // Auto scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  function sendMessage(e) {
    e.preventDefault()
    if (!input.trim() || wsRef.current?.readyState !== WebSocket.OPEN) return
    wsRef.current.send(JSON.stringify({ type: 'message', content: input.trim() }))
    setInput('')
  }

  function sendTyping() {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'typing' }))
    }
  }

  function formatTime(iso) {
    const d = new Date(iso)
    return d.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
  }

  function formatDate(iso) {
    const d = new Date(iso)
    return d.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })
  }

  // Group messages by date
  const grouped = []
  let lastDate = null
  for (const m of messages) {
    const day = new Date(m.created_at).toDateString()
    if (day !== lastDate) {
      grouped.push({ type: 'date', label: formatDate(m.created_at), key: `d-${day}` })
      lastDate = day
    }
    grouped.push({ type: 'message', ...m, key: `m-${m.id}` })
  }

  return (
    <div className={styles.chat}>
      <header className={styles.header}>
        <span className={styles.channelName}># {channel.name}</span>
        <span className={`${styles.status} ${styles[wsStatus]}`}>
          {wsStatus === 'connected' ? '연결됨' : wsStatus === 'connecting' ? '연결 중...' : '연결 끊김'}
        </span>
      </header>

      <div className={styles.messages}>
        {grouped.map(item =>
          item.type === 'date' ? (
            <div key={item.key} className={styles.dateDivider}>
              <span>{item.label}</span>
            </div>
          ) : (
            <div key={item.key} className={`${styles.msg} ${item.author_id === user.id ? styles.mine : ''}`}>
              <div className={styles.avatar} style={{ background: item.author_color }}>
                {item.author_username?.charAt(0).toUpperCase()}
              </div>
              <div className={styles.msgBody}>
                <div className={styles.msgMeta}>
                  <span className={styles.msgAuthor}>{item.author_username}</span>
                  <span className={styles.msgTime}>{formatTime(item.created_at)}</span>
                </div>
                <div className={styles.msgContent}>{item.content}</div>
              </div>
            </div>
          )
        )}
        {typing.length > 0 && (
          <div className={styles.typing}>
            {typing.join(', ')}님이 입력 중...
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form className={styles.inputArea} onSubmit={sendMessage}>
        <input
          className={styles.input}
          value={input}
          onChange={e => { setInput(e.target.value); sendTyping() }}
          placeholder={`# ${channel.name} 채널에 메시지 보내기`}
          disabled={wsStatus !== 'connected'}
        />
        <button className={styles.sendBtn} type="submit" disabled={!input.trim() || wsStatus !== 'connected'}>
          전송
        </button>
      </form>
    </div>
  )
}
