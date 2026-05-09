import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../App'
import { api } from '../api'
import styles from './Auth.module.css'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const data = await api.login(form.username, form.password)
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
        <h2 className={styles.title}>로그인</h2>
        <form onSubmit={handleSubmit} className={styles.form}>
          <label className={styles.label}>아이디</label>
          <input
            className={styles.input}
            value={form.username}
            onChange={e => setForm({ ...form, username: e.target.value })}
            placeholder="아이디를 입력하세요"
            required
          />
          <label className={styles.label}>비밀번호</label>
          <input
            className={styles.input}
            type="password"
            value={form.password}
            onChange={e => setForm({ ...form, password: e.target.value })}
            placeholder="비밀번호를 입력하세요"
            required
          />
          {error && <p className={styles.error}>{error}</p>}
          <button className={styles.btn} disabled={loading}>
            {loading ? '로그인 중...' : '로그인'}
          </button>
        </form>
        <p className={styles.footer}>
          계정이 없으신가요? <Link to="/register" className={styles.link}>회원가입</Link>
        </p>
      </div>
    </div>
  )
}
