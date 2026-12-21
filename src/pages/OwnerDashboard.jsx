import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { getUser } from '../api'

const ROOM_TYPES = ['SINGLE', 'DOUBLE', 'DELUXE', 'SUITE']

const inputClass =
  'w-full rounded-xl bg-slate-950/70 border border-white/15 px-3 py-2.5 text-white placeholder-slate-500 outline-none focus:border-amber-400 focus:ring-4 focus:ring-amber-400/20 transition'

const goldButton =
  'rounded-xl bg-amber-400 px-4 py-2.5 font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-60 transition'

const errorBox =
  'rounded-xl bg-red-950/60 border border-red-500/40 text-red-300 text-sm px-4 py-3'

const STATUS_STYLE = {
  BOOKED: 'bg-blue-500/15 text-blue-300 border-blue-400/30',
  CHECKED_IN: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  CHECKED_OUT: 'bg-slate-500/20 text-slate-300 border-slate-400/30',
  CANCELLED: 'bg-red-500/15 text-red-300 border-red-400/30',
}

// Rooms of one hotel: list + add form
function RoomsPanel({ hotel }) {
  const [rooms, setRooms] = useState(null)
  const [form, setForm] = useState({
    roomNumber: '',
    type: 'SINGLE',
    pricePerNight: '',
    capacity: 1,
    description: '',
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api
      .get(`/api/hotels/${hotel.id}/rooms`)
      .then((res) => setRooms(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Could not load rooms'))
  }, [hotel.id])

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleAdd(e) {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      const res = await api.post(`/api/hotels/${hotel.id}/rooms`, {
        roomNumber: form.roomNumber,
        type: form.type,
        pricePerNight: Number(form.pricePerNight),
        capacity: Number(form.capacity),
        description: form.description,
        active: true,
      })
      setRooms([...rooms, res.data])
      setForm({ ...form, roomNumber: '', pricePerNight: '', description: '' })
    } catch (err) {
      setError(err.response?.data?.message || 'Could not add the room')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mt-4 border-t border-white/10 pt-4">
      {!rooms && !error && <p className="text-sm text-slate-400">Loading rooms...</p>}

      {rooms && rooms.length === 0 && (
        <p className="text-sm text-slate-400">No rooms yet. Add the first one below.</p>
      )}

      {rooms && rooms.length > 0 && (
        <ul className="mb-4 divide-y divide-white/5 rounded-xl border border-white/10 bg-slate-950/50">
          {rooms.map((r) => (
            <li key={r.id} className="flex justify-between gap-4 px-4 py-2.5 text-sm">
              <span className="text-slate-200">
                Room {r.roomNumber} · {r.type} · sleeps {r.capacity}
              </span>
              <span className="font-semibold text-white whitespace-nowrap">
                ₹{Number(r.pricePerNight).toLocaleString()} / night
              </span>
            </li>
          ))}
        </ul>
      )}

      <h4 className="mb-2 text-sm font-semibold text-slate-300">Add a room</h4>
      <form onSubmit={handleAdd} className="grid grid-cols-2 gap-3">
        <input
          name="roomNumber"
          placeholder="Room number"
          className={inputClass}
          value={form.roomNumber}
          onChange={handleChange}
          required
        />
        <select name="type" className={inputClass} value={form.type} onChange={handleChange}>
          {ROOM_TYPES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <input
          name="pricePerNight"
          type="number"
          min="1"
          step="0.01"
          placeholder="Price per night"
          className={inputClass}
          value={form.pricePerNight}
          onChange={handleChange}
          required
        />
        <input
          name="capacity"
          type="number"
          min="1"
          max="10"
          placeholder="Capacity"
          className={inputClass}
          value={form.capacity}
          onChange={handleChange}
          required
        />
        <input
          name="description"
          placeholder="Description (optional)"
          className={`${inputClass} col-span-2`}
          value={form.description}
          onChange={handleChange}
        />
        <button type="submit" disabled={saving} className={`${goldButton} col-span-2`}>
          {saving ? 'Adding...' : 'Add room'}
        </button>
      </form>

      {error && <p className={`${errorBox} mt-3`}>{error}</p>}
    </div>
  )
}

// Bookings of one hotel: list + check-in / check-out
function BookingsPanel({ hotel }) {
  const [bookings, setBookings] = useState(null)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [extra, setExtra] = useState({}) // extra charges typed per booking
  const [invoices, setInvoices] = useState({}) // invoice per booking after check-out

  const today = new Date().toLocaleDateString('en-CA')

  useEffect(() => {
    api
      .get(`/api/hotels/${hotel.id}/bookings`)
      .then((res) => setBookings(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Could not load bookings'))
  }, [hotel.id])

  async function handleCheckIn(b) {
    setError('')
    setBusyId(b.id)
    try {
      const res = await api.post(`/api/bookings/${b.id}/check-in`)
      setBookings((list) => list.map((x) => (x.id === b.id ? res.data : x)))
    } catch (err) {
      setError(err.response?.data?.message || 'Could not check in')
    } finally {
      setBusyId(null)
    }
  }

  async function handleCheckOut(b) {
    setError('')
    setBusyId(b.id)
    try {
      const amount = extra[b.id]
      const body = amount ? { extraCharges: Number(amount) } : {}
      const res = await api.post(`/api/bookings/${b.id}/check-out`, body)
      setInvoices((inv) => ({ ...inv, [b.id]: res.data }))
      setBookings((list) =>
        list.map((x) => (x.id === b.id ? { ...x, status: 'CHECKED_OUT' } : x))
      )
    } catch (err) {
      setError(err.response?.data?.message || 'Could not check out')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="mt-4 border-t border-white/10 pt-4">
      {!bookings && !error && <p className="text-sm text-slate-400">Loading bookings...</p>}

      {bookings && bookings.length === 0 && (
        <p className="text-sm text-slate-400">No bookings for this hotel yet.</p>
      )}

      {bookings && bookings.length > 0 && (
        <ul className="space-y-3">
          {bookings.map((b) => {
            const inv = invoices[b.id]
            return (
              <li key={b.id} className="rounded-xl border border-white/10 bg-slate-950/50 p-4 text-sm">
                <div className="flex flex-wrap justify-between gap-4">
                  <div>
                    <p className="font-bold text-white">
                      #{b.id} · {b.customerName}
                    </p>
                    <p className="text-slate-400 mt-0.5">
                      Room {b.roomNumber} · {b.numberOfGuests} guest
                      {b.numberOfGuests === 1 ? '' : 's'}
                    </p>
                    <p className="text-slate-300 mt-0.5">
                      {b.checkInDate} → {b.checkOutDate} ({b.nights} night
                      {b.nights === 1 ? '' : 's'})
                    </p>
                  </div>
                  <div className="text-right">
                    <span
                      className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full border ${STATUS_STYLE[b.status] || ''}`}
                    >
                      {b.status.replace('_', ' ')}
                    </span>
                    <p className="text-lg font-extrabold text-white mt-2">
                      ₹{Number(b.totalPrice).toLocaleString()}
                    </p>
                  </div>
                </div>

                {b.status === 'BOOKED' && b.checkInDate <= today && (
                  <button
                    onClick={() => handleCheckIn(b)}
                    disabled={busyId === b.id}
                    className="mt-3 rounded-lg bg-blue-500 px-4 py-1.5 font-semibold text-white hover:bg-blue-400 disabled:opacity-60 transition"
                  >
                    {busyId === b.id ? 'Checking in...' : 'Check in'}
                  </button>
                )}

                {b.status === 'CHECKED_IN' && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Extra charges (optional)"
                      className={`${inputClass} !w-56 !py-1.5`}
                      value={extra[b.id] || ''}
                      onChange={(e) => setExtra({ ...extra, [b.id]: e.target.value })}
                    />
                    <button
                      onClick={() => handleCheckOut(b)}
                      disabled={busyId === b.id}
                      className="rounded-lg bg-emerald-500 px-4 py-1.5 font-semibold text-white hover:bg-emerald-400 disabled:opacity-60 transition"
                    >
                      {busyId === b.id ? 'Checking out...' : 'Check out'}
                    </button>
                  </div>
                )}

                {inv && (
                  <div className="mt-3 rounded-xl border border-emerald-500/40 bg-emerald-950/50 p-3">
                    <p className="font-bold text-emerald-300">Invoice {inv.invoiceNumber}</p>
                    <p className="text-slate-300 mt-1">
                      Room ₹{Number(inv.roomCharges).toLocaleString()} + extra ₹
                      {Number(inv.extraCharges).toLocaleString()} + tax ₹
                      {Number(inv.taxAmount).toLocaleString()}
                    </p>
                    <p className="font-extrabold text-white mt-1">
                      Total: ₹{Number(inv.totalAmount).toLocaleString()}
                    </p>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {error && <p className={`${errorBox} mt-3`}>{error}</p>}
    </div>
  )
}

export default function OwnerDashboard() {
  const user = getUser()
  const [hotels, setHotels] = useState(null)
  const [error, setError] = useState('')
  const [panel, setPanel] = useState(null) // { id, type } of the open panel

  function togglePanel(id, type) {
    setPanel(panel && panel.id === id && panel.type === type ? null : { id, type })
  }

  const [form, setForm] = useState({
    name: '',
    city: '',
    address: '',
    description: '',
    starRating: 3,
  })
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const allowed = user && (user.role === 'HOTEL_OWNER' || user.role === 'ADMIN')

  useEffect(() => {
    if (!allowed) return
    api
      .get('/api/hotels/mine')
      .then((res) => setHotels(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Could not load your hotels'))
  }, [])

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleAddHotel(e) {
    e.preventDefault()
    setFormError('')
    setSaving(true)
    try {
      const res = await api.post('/api/hotels', {
        name: form.name,
        city: form.city,
        address: form.address,
        description: form.description,
        starRating: Number(form.starRating),
      })
      setHotels([...hotels, res.data])
      setForm({ name: '', city: '', address: '', description: '', starRating: 3 })
    } catch (err) {
      setFormError(err.response?.data?.message || 'Could not add the hotel')
    } finally {
      setSaving(false)
    }
  }

  if (!allowed) {
    return (
      <p className="text-slate-300">
        This page is for hotel owners.{' '}
        <Link to="/login" className="font-semibold text-amber-400 hover:underline">Log in</Link>{' '}
        with an owner account.
      </p>
    )
  }

  if (error) return <p className={errorBox}>{error}</p>
  if (!hotels) return <div className="h-40 rounded-2xl bg-slate-900 animate-pulse" />

  const tabClass = (active) =>
    `rounded-lg px-3 py-1.5 text-sm font-semibold border transition ${
      active
        ? 'bg-amber-400 text-slate-950 border-amber-400'
        : 'border-white/15 text-slate-300 hover:bg-white/10'
    }`

  return (
    <div>
      <h1 className="text-3xl font-extrabold text-white">My hotels</h1>
      <p className="text-sm text-slate-400 mb-6">Manage your rooms, bookings and guests.</p>

      {hotels.length === 0 && (
        <p className="text-slate-400 mb-6">You have no hotels yet. Add one below.</p>
      )}

      <ul className="space-y-4 mb-10">
        {hotels.map((h) => (
          <li key={h.id} className="rounded-2xl bg-slate-900 border border-white/10 p-5">
            <div className="flex flex-wrap justify-between gap-4">
              <div>
                <Link
                  to={`/hotels/${h.id}`}
                  className="text-lg font-bold text-white hover:text-amber-400 transition"
                >
                  {h.name}
                </Link>
                <p className="text-sm text-slate-400 mt-1">
                  {h.city} · <span className="text-amber-400">{'★'.repeat(h.starRating || 0)}</span>
                </p>
                <p className="text-sm text-slate-500">{h.address}</p>
              </div>
              <div className="flex gap-2 self-start">
                <button
                  onClick={() => togglePanel(h.id, 'rooms')}
                  className={tabClass(panel?.id === h.id && panel.type === 'rooms')}
                >
                  Rooms
                </button>
                <button
                  onClick={() => togglePanel(h.id, 'bookings')}
                  className={tabClass(panel?.id === h.id && panel.type === 'bookings')}
                >
                  Bookings
                </button>
              </div>
            </div>

            {panel?.id === h.id && panel.type === 'rooms' && <RoomsPanel hotel={h} />}
            {panel?.id === h.id && panel.type === 'bookings' && <BookingsPanel hotel={h} />}
          </li>
        ))}
      </ul>

      <div className="rounded-2xl bg-slate-900 border border-white/10 p-6">
        <h2 className="text-xl font-bold text-white mb-4">Add a hotel</h2>
        <form onSubmit={handleAddHotel} className="grid grid-cols-2 gap-3">
          <input
            name="name"
            placeholder="Hotel name"
            className={inputClass}
            value={form.name}
            onChange={handleChange}
            required
          />
          <input
            name="city"
            placeholder="City"
            className={inputClass}
            value={form.city}
            onChange={handleChange}
            required
          />
          <input
            name="address"
            placeholder="Address"
            className={`${inputClass} col-span-2`}
            value={form.address}
            onChange={handleChange}
            required
          />
          <input
            name="description"
            placeholder="Description (optional)"
            className={`${inputClass} col-span-2`}
            value={form.description}
            onChange={handleChange}
          />
          <select
            name="starRating"
            className={inputClass}
            value={form.starRating}
            onChange={handleChange}
          >
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>{n} star</option>
            ))}
          </select>
          <button type="submit" disabled={saving} className={goldButton}>
            {saving ? 'Adding...' : 'Add hotel'}
          </button>
        </form>
        {formError && <p className={`${errorBox} mt-3`}>{formError}</p>}
      </div>
    </div>
  )
}