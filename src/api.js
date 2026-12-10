import axios from 'axios'

const TOKEN_KEY = 'stayswift_token'
const USER_KEY = 'stayswift_user'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
})

// Before every request: attach the token (not for login/register)
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token && !config.url.startsWith('/api/auth/')) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// After every response: if the token is rejected, log out and go to the login page
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || ''
    if (error.response?.status === 401 && !url.startsWith('/api/auth/')) {
      logout()
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export function saveLogin(data) {
  localStorage.setItem(TOKEN_KEY, data.accessToken)
  localStorage.setItem(USER_KEY, JSON.stringify(data.user))
}

export function getUser() {
  const raw = localStorage.getItem(USER_KEY)
  return raw ? JSON.parse(raw) : null
}

export function logout() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export default api