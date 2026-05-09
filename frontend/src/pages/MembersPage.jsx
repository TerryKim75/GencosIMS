import React, { useState, useEffect } from 'react'
import { api } from '../api'
import styles from './MembersPage.module.css'

export default function MembersPage({ team, user }) {
  const [members, setMembers] = useState([])
  const [inviteCode, setInviteCode] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    api.getTeam(team.id).then(t => {
      setMembers(t.members)
      setInviteCode(t.invite_code)
    }).catch(console.error)
  }, [team.id])

  const isOwner = members.find(m => m.id === user.id)?.role === 'owner'

  async function handleRemove(memberId) {
    if (!confirm('해당 멤버를 팀에서 제거하시겠습니까?')) return
    try {
      await api.removeMember(team.id, memberId)
      setMembers(prev => prev.filter(m => m.id !== memberId))
    } catch (err) { alert(err.message) }
  }

  function copyCode() {
    navigator.clipboard.writeText(inviteCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <h2 className={styles.title}>팀 멤버</h2>
      </div>

      {/* Invite section */}
      <div className={styles.inviteSection}>
        <div className={styles.inviteLabel}>초대 코드</div>
        <div className={styles.inviteRow}>
          <code className={styles.code}>{inviteCode}</code>
          <button className={`${styles.copyBtn} ${copied ? styles.copied : ''}`} onClick={copyCode}>
            {copied ? '복사됨!' : '복사'}
          </button>
        </div>
        <p className={styles.inviteHint}>이 코드를 팀원에게 공유하면 팀에 참여할 수 있습니다.</p>
      </div>

      {/* Member list */}
      <div className={styles.list}>
        {members.map(m => (
          <div key={m.id} className={styles.member}>
            <div className={styles.avatar} style={{ background: m.avatar_color }}>
              {m.username.charAt(0).toUpperCase()}
            </div>
            <div className={styles.info}>
              <span className={styles.name}>{m.username}</span>
              <span className={styles.email}>{m.email}</span>
            </div>
            <span className={`${styles.role} ${m.role === 'owner' ? styles.owner : ''}`}>
              {m.role === 'owner' ? '소유자' : '멤버'}
            </span>
            {isOwner && m.id !== user.id && (
              <button className={styles.removeBtn} onClick={() => handleRemove(m.id)}>
                제거
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
