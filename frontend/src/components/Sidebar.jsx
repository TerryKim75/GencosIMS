import React, { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import styles from './Sidebar.module.css'

export default function Sidebar({
  user, teams, activeTeam, channels, activeChannel,
  onSelectTeam, onSelectChannel, onCreateTeam, onJoinTeam, onAddChannel, onLogout,
}) {
  const navigate = useNavigate()
  const location = useLocation()
  const [newChannel, setNewChannel] = useState('')
  const [showChannelInput, setShowChannelInput] = useState(false)

  function handleAddChannel(e) {
    e.preventDefault()
    if (!newChannel.trim()) return
    onAddChannel(newChannel.trim())
    setNewChannel('')
    setShowChannelInput(false)
    navigate('/')
  }

  return (
    <aside className={styles.sidebar}>
      {/* Teams rail */}
      <div className={styles.rail}>
        {teams.map(t => (
          <button
            key={t.id}
            className={`${styles.teamBtn} ${activeTeam?.id === t.id ? styles.teamActive : ''}`}
            onClick={() => { onSelectTeam(t); navigate('/') }}
            title={t.name}
          >
            {t.name.charAt(0).toUpperCase()}
          </button>
        ))}
        <button className={styles.addTeamBtn} onClick={onCreateTeam} title="새 팀 만들기">+</button>
        <button className={styles.joinTeamBtn} onClick={onJoinTeam} title="팀 참여하기">↗</button>
      </div>

      {/* Channel list */}
      <div className={styles.panel}>
        {activeTeam ? (
          <>
            <div className={styles.teamHeader}>
              <span className={styles.teamName}>{activeTeam.name}</span>
            </div>

            {/* Nav links */}
            <div className={styles.navSection}>
              <button
                className={`${styles.navBtn} ${location.pathname === '/' ? styles.navActive : ''}`}
                onClick={() => navigate('/')}
              >
                💬 채팅
              </button>
              <button
                className={`${styles.navBtn} ${location.pathname === '/tasks' ? styles.navActive : ''}`}
                onClick={() => navigate('/tasks')}
              >
                ✅ 태스크
              </button>
              <button
                className={`${styles.navBtn} ${location.pathname === '/members' ? styles.navActive : ''}`}
                onClick={() => navigate('/members')}
              >
                👥 멤버
              </button>
            </div>

            <div className={styles.sectionHeader}>
              <span>채널</span>
              <button className={styles.addBtn} onClick={() => setShowChannelInput(v => !v)} title="채널 추가">+</button>
            </div>

            {showChannelInput && (
              <form onSubmit={handleAddChannel} className={styles.channelForm}>
                <input
                  className={styles.channelInput}
                  value={newChannel}
                  onChange={e => setNewChannel(e.target.value)}
                  placeholder="채널 이름"
                  autoFocus
                />
              </form>
            )}

            <div className={styles.channels}>
              {channels.map(ch => (
                <button
                  key={ch.id}
                  className={`${styles.channelBtn} ${activeChannel?.id === ch.id ? styles.channelActive : ''}`}
                  onClick={() => { onSelectChannel(ch); navigate('/') }}
                >
                  # {ch.name}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className={styles.noTeam}>팀을 선택하세요</div>
        )}

        {/* User info at bottom */}
        <div className={styles.userArea}>
          <div className={styles.avatar} style={{ background: user?.avatar_color }}>
            {user?.username?.charAt(0).toUpperCase()}
          </div>
          <div className={styles.userInfo}>
            <span className={styles.username}>{user?.username}</span>
          </div>
          <button className={styles.logoutBtn} onClick={onLogout} title="로그아웃">⏻</button>
        </div>
      </div>
    </aside>
  )
}
