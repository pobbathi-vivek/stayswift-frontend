import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api, { getUser } from '../api'

const BANNERS = [
  'from-amber-600/80 to-rose-900',
  'from-teal-600/80 to-slate-900',
  'from-indigo-600/80 to-slate-900',
  'from-fuchsia-600/70 to-slate-900',
  'from-emerald-600/70 to-slate-900',
  'from-sky-600/80 to-slate-900',
]

const inputClass =
  'block w-full rounded-xl bg-slate-950/70 border border-white/15 px-3 py-2.5 text-white placeholder-slate-500 outline-none focus:border-amber-400 focus:ring-4 focus:ring-amber-400/20 transition'

export default function HotelDetail() {
  const { id } = useParams()
  const user = getUser()

  const [hotel, setHotel] = useState(null)
  const [loadError, setLoadError] = useState('')

  // search form
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [guests, setGuests] = useState(1)
  const [rooms, setRooms] = useState(null)
  const [searched, setSearched] = useState(null) // the dates/guests used for the search
  const [searchError, setSearchError] = useState('')
  const [searching, setSearching] = useState(false)

  // booking
  const [pendingRoom, setPendingRoom] = useState(null) // room waiting for a phone number
  const [phone, setPhone] = useState('')
  const [bookError, setBookError] = useState('')
  const [bookingBusy, setBookingBusy] = useState(false)
  const [confirmation, setConfirmation] = useState(null)

  useEffect(() => {
    api
      .get(`/api/hotels/${id}`)
      .then((res) => setHotel(res.data))
      .catch((err) =>
        setLoadError(err.response?.data?.message || 'Could not load this hotel')
      )
  }, [id])

  async function handleSearch(e) {
    e.preventDefault()
    setSearchError('')
    setBookError('')
    setConfirmation(null)
    setPendingRoom(null)
    setRooms(null)

    if (checkOut <= checkIn) {
      setSearchError('Check-out must be after check-in')
      return
    }

    setSearching(true)
    try {
      const res = await api.get(`/api/hotels/${id}/available-rooms`, {
        params: { checkIn, checkOut, guests },
      })
      setRooms(res.data)
      setSearched({ checkIn, checkOut, guests })
    } catch (err) {
      setSearchError(err.response?.data?.message || 'Could not check availability')
    } finally {
      setSearching(false)
    }
  }

  // Sends the booking to the backend
  async function createBooking(room, customerId) {
    const res = await api.post('/api/bookings', {
      roomId: room.id,
      customerId,
      checkInDate: searched.checkIn,
      checkOutDate: searched.checkOut,
      numberOfGuests: Number(searched.guests),
    })
    setConfirmation(res.data)
    setRooms(null)
    setPendingRoom(null)
  }

  // Click on "Book": find my customer profile, or ask for a phone number
  async function handleBook(room) {
    setBookError('')
    setBookingBusy(true)
    try {
      let customer
      try {
        const res = await api.get('/api/customers/me')
        customer = res.data
      } catch (err) {
        if (err.response?.status === 404) {
          setPendingRoom(room) // no profile yet, show the phone form
          return
        }
        throw err
      }
      await createBooking(room, customer.id)
    } catch (err) {
      setBookError(err.response?.data?.message || 'Could not complete the booking')
    } finally {
      setBookingBusy(false)
    }
  }

  // Phone form: create my profile, then book
  async function handlePhoneSubmit(e) {
    e.preventDefault()
    setBookError('')
    setBookingBusy(true)
    try {
      const res = await api.post('/api/customers/me', { phone })
      await createBooking(pendingRoom, res.data.id)
    } catch (err) {
      setBookError(err.response?.data?.message || 'Could not complete the booking')
    } finally {
      setBookingBusy(false)
    }
  }

  if (loadError)
    return (
      <p className="rounded-xl bg-red-950/60 border border-red-500/40 text-red-300 px-4 py-3">
        {loadError}
      </p>
    )
  if (!hotel) return <div className="h-64 rounded-3xl bg-slate-900 animate-pulse" />

  const banner = BANNERS[hotel.id % BANNERS.length]

  return (
    <div>
      <Link to="/" className="text-sm font-medium text-amber-400 hover:underline">
        ← All hotels
      </Link>

      {/* Hotel header */}
      <div
        className={`relative mt-3 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br ${banner} px-6 py-10 sm:px-10 sm:py-14`}
      >
        <span className="absolute -bottom-6 right-6 text-white/10 text-[10rem] font-extrabold leading-none select-none">
          {hotel.name.charAt(0)}
        </span>
        <div className="relative">
          <span className="inline-block bg-slate-950/60 backdrop-blur text-amber-300 text-xs font-semibold px-3 py-1 rounded-full border border-white/10">
            {hotel.city}
          </span>
          <h1 className="mt-3 text-3xl sm:text-5xl font-extrabold text-white">{hotel.name}</h1>
          {hotel.starRating ? (
            <p className="mt-2 text-amber-300">
              {'★'.repeat(hotel.starRating)}
              <span className="text-white/30">{'★'.repeat(Math.max(0, 5 - hotel.starRating))}</span>
            </p>
          ) : null}
          <p className="mt-3 text-white/80">{hotel.address}</p>
          {hotel.description && <p className="mt-3 text-white/80 max-w-2xl">{hotel.description}</p>}
          {hotel.mapsUrl && (
            <a
              href={hotel.mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-block mt-4 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2 text-sm font-semibold text-white transition"
            >
              View on map ↗
            </a>
          )}
        </div>
      </div>

      {/* Availability */}
      <div className="mt-6 rounded-2xl bg-slate-900 border border-white/10 p-6">
        <h2 className="text-xl font-bold text-white">Check availability</h2>
        <p className="text-sm text-slate-400">Choose your dates to see the rooms that are free.</p>

        {!user ? (
          <p className="mt-4 text-slate-300">
            Please{' '}
            <Link to="/login" className="font-semibold text-amber-400 hover:underline">
              log in
            </Link>{' '}
            to check available rooms.
          </p>
        ) : (
          <form onSubmit={handleSearch} className="mt-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <label className="text-sm font-medium text-slate-300">
              Check-in
              <input
                type="date"
                className={`${inputClass} mt-1.5`}
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                required
              />
            </label>
            <label className="text-sm font-medium text-slate-300">
              Check-out
              <input
                type="date"
                className={`${inputClass} mt-1.5`}
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                required
              />
            </label>
            <label className="text-sm font-medium text-slate-300">
              Guests
              <input
                type="number"
                min="1"
                className={`${inputClass} mt-1.5`}
                value={guests}
                onChange={(e) => setGuests(e.target.value)}
                required
              />
            </label>
            <button
              type="submit"
              disabled={searching}
              className="rounded-xl bg-amber-400 px-4 py-2.5 font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-60 transition"
            >
              {searching ? 'Checking...' : 'Search'}
            </button>
          </form>
        )}

        {searchError && (
          <p className="mt-4 rounded-xl bg-red-950/60 border border-red-500/40 text-red-300 text-sm px-4 py-3">
            {searchError}
          </p>
        )}

        {confirmation && (
          <div className="mt-5 rounded-xl border border-emerald-500/40 bg-emerald-950/50 p-5">
            <p className="text-lg font-bold text-emerald-300">✓ Booking confirmed!</p>
            <p className="mt-1 text-sm text-slate-300">
              Booking #{confirmation.id} · {confirmation.hotelName}, room {confirmation.roomNumber}
            </p>
            <p className="text-sm text-slate-300">
              {confirmation.checkInDate} to {confirmation.checkOutDate} ({confirmation.nights} night
              {confirmation.nights === 1 ? '' : 's'})
            </p>
            <p className="mt-2 text-lg font-bold text-white">
              Total: ₹{Number(confirmation.totalPrice).toLocaleString()}
            </p>
            <Link to="/my-bookings" className="inline-block mt-2 text-sm font-semibold text-amber-400 hover:underline">
              See my bookings →
            </Link>
          </div>
        )}

        {rooms && rooms.length === 0 && (
          <p className="mt-5 text-slate-400">No rooms are free for these dates. Try different dates.</p>
        )}

        {rooms && rooms.length > 0 && (
          <ul className="mt-5 space-y-3">
            {rooms.map((room) => (
              <li key={room.id} className="rounded-xl border border-white/10 bg-slate-950/50 p-4">
                <div className="flex flex-wrap justify-between gap-4">
                  <div>
                    <p className="font-bold text-white">
                      Room {room.roomNumber}{' '}
                      <span className="ml-1 text-xs font-semibold text-amber-300 bg-amber-400/10 border border-amber-400/30 rounded-full px-2 py-0.5">
                        {room.type}
                      </span>
                    </p>
                    <p className="text-sm text-slate-400 mt-1">Sleeps {room.capacity}</p>
                    {room.description && (
                      <p className="text-sm text-slate-300 mt-1">{room.description}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-extrabold text-white whitespace-nowrap">
                      ₹{Number(room.pricePerNight).toLocaleString()}
                      <span className="text-sm font-medium text-slate-400"> / night</span>
                    </p>
                    {user?.role === 'CUSTOMER' && (
                      <button
                        onClick={() => handleBook(room)}
                        disabled={bookingBusy}
                        className="mt-2 rounded-lg bg-amber-400 px-5 py-1.5 font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-60 transition"
                      >
                        Book
                      </button>
                    )}
                  </div>
                </div>

                {pendingRoom?.id === room.id && (
                  <form
                    onSubmit={handlePhoneSubmit}
                    className="mt-4 flex flex-wrap gap-3 items-end border-t border-white/10 pt-4"
                  >
                    <label className="text-sm font-medium text-slate-300">
                      Your phone number (needed once)
                      <input
                        className={`${inputClass} mt-1.5`}
                        placeholder="9876543210"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        required
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={bookingBusy}
                      className="rounded-xl bg-amber-400 px-5 py-2.5 font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-60 transition"
                    >
                      Confirm booking
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}

        {bookError && (
          <p className="mt-4 rounded-xl bg-red-950/60 border border-red-500/40 text-red-300 text-sm px-4 py-3">
            {bookError}
          </p>
        )}
      </div>
    </div>
  )
}