import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api, { saveLogin } from '../api'

function Login({ onLogin }) {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const res = await api.post('/api/auth/login', { email, password })
      saveLogin(res.data)
      onLogin(res.data.user)
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reach the server')
    } finally {
      setSubmitting(false)
    }
  }

  const inputClass =
    'w-full rounded-xl bg-slate-950/70 border border-white/15 px-4 py-3 text-white placeholder-slate-500 outline-none focus:border-amber-400 focus:ring-4 focus:ring-amber-400/20 transition'

  return (
    <div className="max-w-sm mx-auto mt-10 rounded-2xl bg-slate-900 border border-white/10 p-8">
      <h1 className="text-2xl font-extrabold text-white">Log in</h1>
      <p className="mt-1 text-sm text-slate-400">Welcome back to StaySwift.</p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="block mb-1.5 text-sm font-medium text-slate-300">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label className="block mb-1.5 text-sm font-medium text-slate-300">Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-amber-400 py-3 font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-60 transition"
        >
          {submitting ? 'Logging in...' : 'Log in'}
        </button>
      </form>

      <p className="mt-5 text-sm text-slate-400">
        New here?{' '}
        <Link to="/register" className="font-semibold text-amber-400 hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  )
}

export default Login