import React, { useState, useEffect } from 'react'
import { api } from '../api'
import styles from './TasksPage.module.css'

const COLUMNS = [
  { key: 'todo', label: '할 일', color: '#8892b0' },
  { key: 'in_progress', label: '진행 중', color: '#f59e0b' },
  { key: 'done', label: '완료', color: '#10b981' },
]

export default function TasksPage({ team, user }) {
  const [tasks, setTasks] = useState([])
  const [members, setMembers] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ title: '', description: '', assignee_id: '', due_date: '' })
  const [dragging, setDragging] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.listTasks(team.id).then(setTasks).catch(console.error)
    api.getTeam(team.id).then(t => setMembers(t.members)).catch(console.error)
  }, [team.id])

  async function handleCreate(e) {
    e.preventDefault()
    setError('')
    try {
      const task = await api.createTask({
        title: form.title,
        description: form.description,
        team_id: team.id,
        assignee_id: form.assignee_id ? parseInt(form.assignee_id) : null,
        due_date: form.due_date || null,
      })
      setTasks(prev => [task, ...prev])
      setForm({ title: '', description: '', assignee_id: '', due_date: '' })
      setShowForm(false)
    } catch (err) { setError(err.message) }
  }

  async function handleStatusChange(task, newStatus) {
    try {
      const updated = await api.updateTask(task.id, { status: newStatus })
      setTasks(prev => prev.map(t => t.id === updated.id ? updated : t))
    } catch (err) { console.error(err) }
  }

  async function handleDelete(taskId) {
    if (!confirm('태스크를 삭제하시겠습니까?')) return
    try {
      await api.deleteTask(taskId)
      setTasks(prev => prev.filter(t => t.id !== taskId))
    } catch (err) { console.error(err) }
  }

  function onDragStart(e, task) {
    setDragging(task)
    e.dataTransfer.effectAllowed = 'move'
  }

  function onDragOver(e) {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }

  function onDrop(e, status) {
    e.preventDefault()
    if (dragging && dragging.status !== status) {
      handleStatusChange(dragging, status)
    }
    setDragging(null)
  }

  function formatDate(iso) {
    if (!iso) return null
    return new Date(iso).toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' })
  }

  const byStatus = (status) => tasks.filter(t => t.status === status)

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <h2 className={styles.title}>태스크 보드</h2>
        <button className={styles.addBtn} onClick={() => setShowForm(v => !v)}>
          + 태스크 추가
        </button>
      </div>

      {showForm && (
        <form className={styles.form} onSubmit={handleCreate}>
          <div className={styles.formRow}>
            <input
              className={styles.formInput}
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              placeholder="태스크 제목 *"
              required
              autoFocus
            />
            <select
              className={styles.formSelect}
              value={form.assignee_id}
              onChange={e => setForm({ ...form, assignee_id: e.target.value })}
            >
              <option value="">담당자 없음</option>
              {members.map(m => (
                <option key={m.id} value={m.id}>{m.username}</option>
              ))}
            </select>
            <input
              className={styles.formInput}
              type="date"
              value={form.due_date}
              onChange={e => setForm({ ...form, due_date: e.target.value })}
            />
          </div>
          <textarea
            className={styles.formTextarea}
            value={form.description}
            onChange={e => setForm({ ...form, description: e.target.value })}
            placeholder="설명 (선택 사항)"
            rows={2}
          />
          {error && <p className={styles.error}>{error}</p>}
          <div className={styles.formActions}>
            <button type="button" className={styles.cancelBtn} onClick={() => setShowForm(false)}>취소</button>
            <button type="submit" className={styles.submitBtn}>추가</button>
          </div>
        </form>
      )}

      <div className={styles.board}>
        {COLUMNS.map(col => (
          <div
            key={col.key}
            className={styles.column}
            onDragOver={onDragOver}
            onDrop={e => onDrop(e, col.key)}
          >
            <div className={styles.colHeader}>
              <span className={styles.colDot} style={{ background: col.color }} />
              <span className={styles.colLabel}>{col.label}</span>
              <span className={styles.colCount}>{byStatus(col.key).length}</span>
            </div>
            <div className={styles.cards}>
              {byStatus(col.key).map(task => (
                <div
                  key={task.id}
                  className={styles.card}
                  draggable
                  onDragStart={e => onDragStart(e, task)}
                >
                  <div className={styles.cardTitle}>{task.title}</div>
                  {task.description && (
                    <div className={styles.cardDesc}>{task.description}</div>
                  )}
                  <div className={styles.cardMeta}>
                    {task.assignee && (
                      <div className={styles.cardAssignee} style={{ background: task.assignee.avatar_color }}>
                        {task.assignee.username.charAt(0).toUpperCase()}
                      </div>
                    )}
                    {task.due_date && (
                      <span className={styles.cardDue}>📅 {formatDate(task.due_date)}</span>
                    )}
                    <span className={styles.cardCreator}>by {task.creator_username}</span>
                  </div>
                  <div className={styles.cardActions}>
                    {COLUMNS.filter(c => c.key !== col.key).map(c => (
                      <button
                        key={c.key}
                        className={styles.moveBtn}
                        onClick={() => handleStatusChange(task, c.key)}
                        title={`${c.label}으로 이동`}
                        style={{ color: c.color }}
                      >
                        → {c.label}
                      </button>
                    ))}
                    <button className={styles.deleteBtn} onClick={() => handleDelete(task.id)} title="삭제">✕</button>
                  </div>
                </div>
              ))}
              {byStatus(col.key).length === 0 && (
                <div className={styles.emptyCol}>여기에 드롭하세요</div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
