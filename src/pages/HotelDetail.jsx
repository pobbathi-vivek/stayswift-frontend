import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api, { getUser } from '../api'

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

  if (loadError) return <p className="text-red-600">{loadError}</p>
  if (!hotel) return <p>Loading...</p>

  return (
    <div>
      <Link to="/" className="text-blue-600 underline text-sm">← All hotels</Link>

      <div className="bg-white rounded-lg shadow p-6 mt-3">
        <h1 className="text-2xl font-bold">{hotel.name}</h1>
        <p className="text-gray-600">
          {hotel.city}
          {hotel.starRating ? ` · ${hotel.starRating} star` : ''}
        </p>
        <p className="text-gray-600">{hotel.address}</p>
        {hotel.description && <p className="mt-2">{hotel.description}</p>}
        {hotel.mapsUrl && (
          <a
            href={hotel.mapsUrl}
            target="_blank"
            rel="noreferrer"
            className="text-blue-600 underline text-sm inline-block mt-2"
          >
            View on map
          </a>
        )}
      </div>

      <div className="bg-white rounded-lg shadow p-6 mt-6">
        <h2 className="text-lg font-semibold mb-3">Check availability</h2>

        {!user ? (
          <p>
            Please{' '}
            <Link to="/login" className="text-blue-600 underline">log in</Link>{' '}
            to check available rooms.
          </p>
        ) : (
          <form onSubmit={handleSearch} className="flex flex-wrap gap-3 items-end">
            <label className="text-sm">
              Check-in
              <input
                type="date"
                className="block border rounded px-3 py-2"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                required
              />
            </label>
            <label className="text-sm">
              Check-out
              <input
                type="date"
                className="block border rounded px-3 py-2"
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                required
              />
            </label>
            <label className="text-sm">
              Guests
              <input
                type="number"
                min="1"
                className="block border rounded px-3 py-2 w-24"
                value={guests}
                onChange={(e) => setGuests(e.target.value)}
                required
              />
            </label>
            <button
              type="submit"
              disabled={searching}
              className="bg-blue-600 text-white rounded px-4 py-2 disabled:opacity-50"
            >
              {searching ? 'Checking...' : 'Search'}
            </button>
          </form>
        )}

        {searchError && <p className="text-red-600 text-sm mt-3">{searchError}</p>}

        {confirmation && (
          <div className="mt-4 border border-green-300 bg-green-50 rounded p-4">
            <p className="font-semibold text-green-800">Booking confirmed!</p>
            <p className="text-sm">
              Booking #{confirmation.id} · {confirmation.hotelName}, room{' '}
              {confirmation.roomNumber}
            </p>
            <p className="text-sm">
              {confirmation.checkInDate} to {confirmation.checkOutDate} (
              {confirmation.nights} night{confirmation.nights === 1 ? '' : 's'})
            </p>
            <p className="text-sm font-semibold">
              Total: ₹{Number(confirmation.totalPrice).toLocaleString()}
            </p>
          </div>
        )}

        {rooms && rooms.length === 0 && (
          <p className="mt-4 text-gray-600">No rooms are free for these dates.</p>
        )}

        {rooms && rooms.length > 0 && (
          <ul className="mt-4 space-y-3">
            {rooms.map((room) => (
              <li key={room.id} className="border rounded p-4">
                <div className="flex justify-between gap-4">
                  <div>
                    <p className="font-semibold">
                      Room {room.roomNumber} · {room.type}
                    </p>
                    <p className="text-sm text-gray-600">Sleeps {room.capacity}</p>
                    {room.description && <p className="text-sm">{room.description}</p>}
                  </div>
                  <div className="text-right">
                    <p className="font-semibold whitespace-nowrap">
                      ₹{Number(room.pricePerNight).toLocaleString()} / night
                    </p>
                    {user?.role === 'CUSTOMER' && (
                      <button
                        onClick={() => handleBook(room)}
                        disabled={bookingBusy}
                        className="mt-2 bg-green-600 text-white rounded px-4 py-1 disabled:opacity-50"
                      >
                        Book
                      </button>
                    )}
                  </div>
                </div>

                {pendingRoom?.id === room.id && (
                  <form
                    onSubmit={handlePhoneSubmit}
                    className="mt-3 flex flex-wrap gap-3 items-end border-t pt-3"
                  >
                    <label className="text-sm">
                      Your phone number (needed once)
                      <input
                        className="block border rounded px-3 py-2"
                        placeholder="9876543210"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        required
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={bookingBusy}
                      className="bg-green-600 text-white rounded px-4 py-2 disabled:opacity-50"
                    >
                      Confirm booking
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}

        {bookError && <p className="text-red-600 text-sm mt-3">{bookError}</p>}
      </div>
    </div>
  )
}