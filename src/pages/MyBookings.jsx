import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { getUser } from '../api'

const STATUS_STYLE = {
  BOOKED: 'bg-blue-100 text-blue-800',
  CHECKED_IN: 'bg-green-100 text-green-800',
  CHECKED_OUT: 'bg-gray-100 text-gray-700',
  CANCELLED: 'bg-red-100 text-red-800',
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
      <p>
        Please <Link to="/login" className="text-blue-600 underline">log in</Link> to see
        your bookings.
      </p>
    )
  }

  if (error && !bookings) return <p className="text-red-600">{error}</p>
  if (!bookings) return <p>Loading...</p>

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">My bookings</h1>

      {error && <p className="text-red-600 text-sm mb-3">{error}</p>}

      {bookings.length === 0 ? (
        <p className="text-gray-600">
          You have no bookings yet.{' '}
          <Link to="/" className="text-blue-600 underline">Browse hotels</Link>
        </p>
      ) : (
        <ul className="space-y-3">
          {bookings.map((b) => {
            const canCancel = b.status === 'BOOKED' && b.checkInDate > today
            return (
              <li key={b.id} className="bg-white rounded-lg shadow p-4">
                <div className="flex justify-between gap-4">
                  <div>
                    <Link
                      to={`/hotels/${b.hotelId}`}
                      className="font-semibold text-blue-600"
                    >
                      {b.hotelName}
                    </Link>
                    <p className="text-sm text-gray-600">
                      Room {b.roomNumber} · {b.roomType} · {b.numberOfGuests} guest
                      {b.numberOfGuests === 1 ? '' : 's'}
                    </p>
                    <p className="text-sm">
                      {b.checkInDate} to {b.checkOutDate} ({b.nights} night
                      {b.nights === 1 ? '' : 's'})
                    </p>
                  </div>

                  <div className="text-right">
                    <span
                      className={`text-xs px-2 py-1 rounded ${STATUS_STYLE[b.status] || ''}`}
                    >
                      {b.status}
                    </span>
                    <p className="font-semibold mt-2">
                      ₹{Number(b.totalPrice).toLocaleString()}
                    </p>
                    {canCancel && (
                      <button
                        onClick={() => handleCancel(b)}
                        disabled={busyId === b.id}
                        className="mt-2 text-sm text-red-600 underline disabled:opacity-50"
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