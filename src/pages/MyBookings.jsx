import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { getUser } from '../api'

const STATUS_STYLE = {
  BOOKED: 'bg-blue-500/15 text-blue-300 border-blue-400/30',
  CHECKED_IN: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  CHECKED_OUT: 'bg-slate-500/20 text-slate-300 border-slate-400/30',
  CANCELLED: 'bg-red-500/15 text-red-300 border-red-400/30',
}

export default function MyBookings() {
  const user = getUser()
  const [bookings, setBookings] = useState(null)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)

  // today as YYYY-MM-DD in the user's own time zone
  const today = new Date().toLocaleDateString('en-CA')

  useEffect(() => {
    if (!user) return

    async function load() {
      try {
        const me = await api.get('/api/customers/me')
        const res = await api.get(`/api/customers/${me.data.id}/bookings`)
        setBookings(res.data)
      } catch (err) {
        if (err.response?.status === 404) {
          setBookings([]) // no customer profile yet, so no bookings
        } else {
          setError(err.response?.data?.message || 'Could not load your bookings')
        }
      }
    }

    load()
  }, [])

  async function handleCancel(booking) {
    if (!window.confirm(`Cancel booking #${booking.id} at ${booking.hotelName}?`)) return

    setError('')
    setBusyId(booking.id)
    try {
      const res = await api.post(`/api/bookings/${booking.id}/cancel`)
      // replace the old booking in the list with the updated one
      setBookings((list) => list.map((b) => (b.id === booking.id ? res.data : b)))
    } catch (err) {
      setError(err.response?.data?.message || 'Could not cancel this booking')
    } finally {
      setBusyId(null)
    }
  }

  if (!user) {
    return (
      <p className="text-slate-300">
        Please{' '}
        <Link to="/login" className="font-semibold text-amber-400 hover:underline">log in</Link>{' '}
        to see your bookings.
      </p>
    )
  }

  if (error && !bookings)
    return (
      <p className="rounded-xl bg-red-950/60 border border-red-500/40 text-red-300 px-4 py-3">
        {error}
      </p>
    )
  if (!bookings) return <div className="h-40 rounded-2xl bg-slate-900 animate-pulse" />

  return (
    <div>
      <h1 className="text-3xl font-extrabold text-white">My bookings</h1>
      <p className="text-sm text-slate-400 mb-6">Your upcoming and past stays.</p>

      {error && (
        <p className="mb-4 rounded-xl bg-red-950/60 border border-red-500/40 text-red-300 text-sm px-4 py-3">
          {error}
        </p>
      )}

      {bookings.length === 0 ? (
        <div className="rounded-2xl bg-slate-900 border border-white/10 p-8 text-center">
          <p className="text-slate-300">You have no bookings yet.</p>
          <Link
            to="/"
            className="inline-block mt-4 rounded-xl bg-amber-400 px-5 py-2.5 font-bold text-slate-950 hover:bg-amber-300 transition"
          >
            Browse hotels
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {bookings.map((b) => {
            const canCancel = b.status === 'BOOKED' && b.checkInDate > today
            return (
              <li
                key={b.id}
                className="rounded-2xl bg-slate-900 border border-white/10 p-5 hover:border-white/20 transition"
              >
                <div className="flex flex-wrap justify-between gap-4">
                  <div>
                    <Link
                      to={`/hotels/${b.hotelId}`}
                      className="text-lg font-bold text-white hover:text-amber-400 transition"
                    >
                      {b.hotelName}
                    </Link>
                    <p className="text-sm text-slate-400 mt-1">
                      Room {b.roomNumber} · {b.roomType} · {b.numberOfGuests} guest
                      {b.numberOfGuests === 1 ? '' : 's'}
                    </p>
                    <p className="text-sm text-slate-300 mt-1">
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
                    <p className="text-xl font-extrabold text-white mt-2">
                      ₹{Number(b.totalPrice).toLocaleString()}
                    </p>
                    {canCancel && (
                      <button
                        onClick={() => handleCancel(b)}
                        disabled={busyId === b.id}
                        className="mt-2 text-sm font-semibold text-red-400 hover:text-red-300 hover:underline disabled:opacity-50"
                      >
                        {busyId === b.id ? 'Cancelling...' : 'Cancel booking'}
                      </button>
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}