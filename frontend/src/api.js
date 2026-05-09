const BASE = '/api'

function token() {
  return localStorage.getItem('token')
}

async function req(method, path, body) {
  const headers = { 'Content-Type': 'application/json' }
  if (token()) headers['Authorization'] = `Bearer ${token()}`
  const res = await fetch(BASE + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail || 'Request failed')
  }
  return res.json()
}

export const api = {
  // auth
  register: (data) => req('POST', '/auth/register', data),
  login: async (username, password) => {
    const form = new URLSearchParams({ username, password })
    const res = await fetch(BASE + '/auth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }))
      throw new Error(err.detail || 'Login failed')
    }
    return res.json()
  },
  me: () => req('GET', '/auth/me'),

  // teams
  createTeam: (data) => req('POST', '/teams', data),
  listTeams: () => req('GET', '/teams'),
  getTeam: (id) => req('GET', `/teams/${id}`),
  joinTeam: (code) => req('POST', `/teams/join?invite_code=${encodeURIComponent(code)}`),
  removeMember: (teamId, userId) => req('DELETE', `/teams/${teamId}/members/${userId}`),

  // channels
  createChannel: (data) => req('POST', '/channels', data),
  listChannels: (teamId) => req('GET', `/channels/team/${teamId}`),
  getMessages: (channelId) => req('GET', `/channels/${channelId}/messages`),

  // tasks
  createTask: (data) => req('POST', '/tasks', data),
  listTasks: (teamId) => req('GET', `/tasks/team/${teamId}`),
  updateTask: (id, data) => req('PATCH', `/tasks/${id}`, data),
  deleteTask: (id) => req('DELETE', `/tasks/${id}`),
}
