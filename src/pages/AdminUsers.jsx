import { useState } from 'react'
import { Link } from 'react-router-dom'
import api, { getUser } from '../api'

const inputClass =
  'w-full rounded-xl bg-slate-950/70 border border-white/15 px-4 py-3 text-white placeholder-slate-500 outline-none focus:border-amber-400 focus:ring-4 focus:ring-amber-400/20 transition'

export default function AdminUsers() {
  const user = getUser()
  const [form, setForm] = useState({ fullName: '', email: '', password: '', role: 'HOTEL_OWNER' })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  if (!user || user.role !== 'ADMIN') {
    return (
      <p className="text-slate-300">
        Only admins can open this page.{' '}
        <Link to="/login" className="font-semibold text-amber-400 hover:underline">Log in</Link>
      </p>
    )
  }

  function update(field, value) {
    setForm({ ...form, [field]: value })
  }

  function handleSubmit(e) {
    e.preventDefault()
    setMessage('')
    setError('')
    setSaving(true)
    api
      .post('/api/admin/users', form)
      .then((res) => {
        setMessage(`Created ${res.data.role} account for ${res.data.email}`)
        setForm({ fullName: '', email: '', password: '', role: form.role })
      })
      .catch((err) => {
        const data = err.response?.data
        const firstField = data?.fieldErrors ? Object.values(data.fieldErrors)[0] : null
        setError(firstField || data?.message || 'Could not create the user')
      })
      .finally(() => setSaving(false))
  }

  return (
    <div className="max-w-lg mx-auto">
      <h1 className="text-3xl font-extrabold text-white">Create user</h1>
      <p className="text-sm text-slate-400 mb-6">
        Add a hotel owner or another admin. Public sign-up always creates a customer.
      </p>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-slate-900 border border-white/10 p-6 space-y-4"
      >
        <div>
          <label className="block mb-1.5 text-sm font-medium text-slate-300">Full name</label>
          <input
            className={inputClass}
            placeholder="Full name"
            value={form.fullName}
            onChange={(e) => update('fullName', e.target.value)}
            required
          />
        </div>
        <div>
          <label className="block mb-1.5 text-sm font-medium text-slate-300">Email</label>
          <input
            type="email"
            className={inputClass}
            placeholder="owner@example.com"
            value={form.email}
            onChange={(e) => update('email', e.target.value)}
            required
          />
        </div>
        <div>
          <label className="block mb-1.5 text-sm font-medium text-slate-300">Password</label>
          <input
            type="password"
            className={inputClass}
            placeholder="8 to 72 characters"
            value={form.password}
            onChange={(e) => update('password', e.target.value)}
            required
          />
        </div>
        <div>
          <label className="block mb-1.5 text-sm font-medium text-slate-300">Role</label>
          <select
            className={inputClass}
            value={form.role}
            onChange={(e) => update('role', e.target.value)}
          >
            <option value="HOTEL_OWNER">HOTEL_OWNER</option>
            <option value="ADMIN">ADMIN</option>
            <option value="CUSTOMER">CUSTOMER</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-xl bg-amber-400 py-3 font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-60 transition"
        >
          {saving ? 'Creating...' : 'Create user'}
        </button>

        {message && (
          <p className="rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-emerald-300 text-sm px-4 py-3">
            {message}
          </p>
        )}
        {error && (
          <p className="rounded-xl bg-red-950/60 border border-red-500/40 text-red-300 text-sm px-4 py-3">
            {error}
          </p>
        )}
      </form>
    </div>
  )
}