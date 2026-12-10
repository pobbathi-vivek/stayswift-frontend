import { useState } from 'react'
import { Link } from 'react-router-dom'
import api, { getUser } from '../api'

export default function AdminUsers() {
  const user = getUser()
  const [form, setForm] = useState({ fullName: '', email: '', password: '', role: 'HOTEL_OWNER' })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  if (!user || user.role !== 'ADMIN') {
    return (
      <p className="text-gray-600">
        Only admins can open this page. <Link to="/login" className="text-blue-600 underline">Log in</Link>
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
    <div className="max-w-md">
      <h1 className="text-2xl font-bold mb-4">Create user</h1>

      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-4 space-y-3">
        <input
          className="w-full border rounded px-3 py-2"
          placeholder="Full name"
          value={form.fullName}
          onChange={(e) => update('fullName', e.target.value)}
          required
        />
        <input
          type="email"
          className="w-full border rounded px-3 py-2"
          placeholder="Email"
          value={form.email}
          onChange={(e) => update('email', e.target.value)}
          required
        />
        <input
          type="password"
          className="w-full border rounded px-3 py-2"
          placeholder="Password (8 to 72 characters)"
          value={form.password}
          onChange={(e) => update('password', e.target.value)}
          required
        />
        <select
          className="w-full border rounded px-3 py-2"
          value={form.role}
          onChange={(e) => update('role', e.target.value)}
        >
          <option value="HOTEL_OWNER">HOTEL_OWNER</option>
          <option value="ADMIN">ADMIN</option>
          <option value="CUSTOMER">CUSTOMER</option>
        </select>

        <button
          type="submit"
          disabled={saving}
          className="w-full bg-blue-600 text-white rounded px-3 py-2 disabled:opacity-50"
        >
          {saving ? 'Creating...' : 'Create user'}
        </button>

        {message && <p className="text-green-700 text-sm">{message}</p>}
        {error && <p className="text-red-600 text-sm">{error}</p>}
      </form>
    </div>
  )
}