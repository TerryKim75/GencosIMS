import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../App'
import { api } from '../api'
import styles from './Auth.module.css'

export default function RegisterPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const data = await api.register(form)
      login(data.access_token, data.user)
      navigate('/')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.logo}>
          <span className={styles.logoIcon}>G</span>
          <span>GencosIMS</span>
        </div>
        <h2 className={styles.title}>회원가입</h2>
        <form onSubmit={handleSubmit} className={styles.form}>
          <label className={styles.label}>아이디</label>
          <input
            className={styles.input}
            value={form.username}
            onChange={e => setForm({ ...form, username: e.target.value })}
            placeholder="사용할 아이디"
            required
          />
          <label className={styles.label}>이메일</label>
          <input
            className={styles.input}
            type="email"
            value={form.email}
            onChange={e => setForm({ ...form, email: e.target.value })}
            placeholder="이메일 주소"
            required
          />
          <label className={styles.label}>비밀번호</label>
          <input
            className={styles.input}
            type="password"
            value={form.password}
            onChange={e => setForm({ ...form, password: e.target.value })}
            placeholder="비밀번호 (6자 이상)"
            minLength={6}
            required
          />
          {error && <p className={styles.error}>{error}</p>}
          <button className={styles.btn} disabled={loading}>
            {loading ? '처리 중...' : '계정 만들기'}
          </button>
        </form>
        <p className={styles.footer}>
          이미 계정이 있으신가요? <Link to="/login" className={styles.link}>로그인</Link>
        </p>
      </div>
    </div>
  )
}
