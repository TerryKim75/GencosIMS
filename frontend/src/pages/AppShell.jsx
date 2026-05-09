import React, { useState, useEffect } from 'react'
import { Routes, Route, useNavigate } from 'react-router-dom'
import { useAuth } from '../App'
import { api } from '../api'
import Sidebar from '../components/Sidebar'
import ChatPage from './ChatPage'
import TasksPage from './TasksPage'
import MembersPage from './MembersPage'
import styles from './AppShell.module.css'

export const TeamContext = React.createContext(null)

export default function AppShell() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [teams, setTeams] = useState([])
  const [activeTeam, setActiveTeam] = useState(null)
  const [activeChannel, setActiveChannel] = useState(null)
  const [channels, setChannels] = useState([])
  const [showCreateTeam, setShowCreateTeam] = useState(false)
  const [showJoinTeam, setShowJoinTeam] = useState(false)
  const [teamName, setTeamName] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    api.listTeams().then(setTeams).catch(console.error)
  }, [])

  useEffect(() => {
    if (!activeTeam) { setChannels([]); setActiveChannel(null); return }
    api.listChannels(activeTeam.id).then(chs => {
      setChannels(chs)
      if (chs.length > 0) setActiveChannel(chs[0])
    }).catch(console.error)
  }, [activeTeam])

  async function handleCreateTeam(e) {
    e.preventDefault()
    setError('')
    try {
      const team = await api.createTeam({ name: teamName, description: '' })
      // create default channel
      const ch = await api.createChannel({ name: '일반', team_id: team.id })
      setTeams(prev => [...prev, team])
      setActiveTeam(team)
      setShowCreateTeam(false)
      setTeamName('')
    } catch (err) { setError(err.message) }
  }

  async function handleJoinTeam(e) {
    e.preventDefault()
    setError('')
    try {
      const team = await api.joinTeam(inviteCode.trim())
      setTeams(prev => [...prev, team])
      setActiveTeam(team)
      setShowJoinTeam(false)
      setInviteCode('')
    } catch (err) { setError(err.message) }
  }

  async function handleAddChannel(name) {
    if (!activeTeam) return
    const ch = await api.createChannel({ name, team_id: activeTeam.id })
    setChannels(prev => [...prev, ch])
    setActiveChannel(ch)
  }

  return (
    <TeamContext.Provider value={{ activeTeam, activeChannel, channels, setChannels, setActiveChannel, teams, setTeams, setActiveTeam }}>
      <div className={styles.shell}>
        <Sidebar
          user={user}
          teams={teams}
          activeTeam={activeTeam}
          channels={channels}
          activeChannel={activeChannel}
          onSelectTeam={setActiveTeam}
          onSelectChannel={setActiveChannel}
          onCreateTeam={() => { setShowCreateTeam(true); setError('') }}
          onJoinTeam={() => { setShowJoinTeam(true); setError('') }}
          onAddChannel={handleAddChannel}
          onLogout={logout}
          navigate={navigate}
        />
        <main className={styles.main}>
          {!activeTeam ? (
            <div className={styles.empty}>
              <div className={styles.emptyIcon}>💬</div>
              <h2>팀을 선택하거나 생성하세요</h2>
              <p>왼쪽 패널에서 팀을 선택하거나 새 팀을 만드세요.</p>
            </div>
          ) : (
            <Routes>
              <Route path="/" element={activeChannel ? <ChatPage channel={activeChannel} user={user} /> : <div className={styles.empty}><p>채널을 선택하세요</p></div>} />
              <Route path="/tasks" element={<TasksPage team={activeTeam} user={user} />} />
              <Route path="/members" element={<MembersPage team={activeTeam} user={user} />} />
            </Routes>
          )}
        </main>

        {/* Modals */}
        {showCreateTeam && (
          <div className={styles.overlay} onClick={() => setShowCreateTeam(false)}>
            <div className={styles.modal} onClick={e => e.stopPropagation()}>
              <h3>새 팀 만들기</h3>
              <form onSubmit={handleCreateTeam}>
                <input className={styles.modalInput} value={teamName} onChange={e => setTeamName(e.target.value)} placeholder="팀 이름" required autoFocus />
                {error && <p className={styles.modalError}>{error}</p>}
                <div className={styles.modalActions}>
                  <button type="button" className={styles.cancelBtn} onClick={() => setShowCreateTeam(false)}>취소</button>
                  <button type="submit" className={styles.submitBtn}>만들기</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {showJoinTeam && (
          <div className={styles.overlay} onClick={() => setShowJoinTeam(false)}>
            <div className={styles.modal} onClick={e => e.stopPropagation()}>
              <h3>팀 참여하기</h3>
              <form onSubmit={handleJoinTeam}>
                <input className={styles.modalInput} value={inviteCode} onChange={e => setInviteCode(e.target.value)} placeholder="초대 코드 입력" required autoFocus />
                {error && <p className={styles.modalError}>{error}</p>}
                <div className={styles.modalActions}>
                  <button type="button" className={styles.cancelBtn} onClick={() => setShowJoinTeam(false)}>취소</button>
                  <button type="submit" className={styles.submitBtn}>참여</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </TeamContext.Provider>
  )
}
