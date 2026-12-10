import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { getUser } from '../api'

const ROOM_TYPES = ['SINGLE', 'DOUBLE', 'DELUXE', 'SUITE']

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
        <div className="mt-3 border-t pt-3">
            {!rooms && !error && <p className="text-sm">Loading rooms...</p>}

            {rooms && rooms.length === 0 && (
                <p className="text-sm text-gray-600">No rooms yet. Add the first one below.</p>
            )}

            {rooms && rooms.length > 0 && (
                <ul className="space-y-1 mb-3">
                    {rooms.map((r) => (
                        <li key={r.id} className="text-sm flex justify-between">
                            <span>
                                Room {r.roomNumber} · {r.type} · sleeps {r.capacity}
                            </span>
                            <span>₹{Number(r.pricePerNight).toLocaleString()} / night</span>
                        </li>
                    ))}
                </ul>
            )}

            <form onSubmit={handleAdd} className="grid grid-cols-2 gap-2">
                <input
                    name="roomNumber"
                    placeholder="Room number"
                    className="border rounded px-3 py-2"
                    value={form.roomNumber}
                    onChange={handleChange}
                    required
                />
                <select
                    name="type"
                    className="border rounded px-3 py-2"
                    value={form.type}
                    onChange={handleChange}
                >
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
                    className="border rounded px-3 py-2"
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
                    className="border rounded px-3 py-2"
                    value={form.capacity}
                    onChange={handleChange}
                    required
                />
                <input
                    name="description"
                    placeholder="Description (optional)"
                    className="border rounded px-3 py-2 col-span-2"
                    value={form.description}
                    onChange={handleChange}
                />
                <button
                    type="submit"
                    disabled={saving}
                    className="col-span-2 bg-green-600 text-white rounded py-2 disabled:opacity-50"
                >
                    {saving ? 'Adding...' : 'Add room'}
                </button>
            </form>

            {error && <p className="text-red-600 text-sm mt-2">{error}</p>}
        </div>
    )
}

const STATUS_STYLE = {
    BOOKED: 'bg-blue-100 text-blue-800',
    CHECKED_IN: 'bg-green-100 text-green-800',
    CHECKED_OUT: 'bg-gray-100 text-gray-700',
    CANCELLED: 'bg-red-100 text-red-800',
}

// Bookings of one hotel: list + check-in / check-out
function BookingsPanel({ hotel }) {
    const [bookings, setBookings] = useState(null)
    const [error, setError] = useState('')
    const [busyId, setBusyId] = useState(null)
    const [extra, setExtra] = useState({})       // extra charges typed per booking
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
        <div className="mt-3 border-t pt-3">
            {!bookings && !error && <p className="text-sm">Loading bookings...</p>}

            {bookings && bookings.length === 0 && (
                <p className="text-sm text-gray-600">No bookings for this hotel yet.</p>
            )}

            {bookings && bookings.length > 0 && (
                <ul className="space-y-3">
                    {bookings.map((b) => {
                        const inv = invoices[b.id]
                        return (
                            <li key={b.id} className="border rounded p-3 text-sm">
                                <div className="flex justify-between gap-4">
                                    <div>
                                        <p className="font-semibold">
                                            #{b.id} · {b.customerName}
                                        </p>
                                        <p className="text-gray-600">
                                            Room {b.roomNumber} · {b.numberOfGuests} guest
                                            {b.numberOfGuests === 1 ? '' : 's'}
                                        </p>
                                        <p>
                                            {b.checkInDate} to {b.checkOutDate} ({b.nights} night
                                            {b.nights === 1 ? '' : 's'})
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <span className={`text-xs px-2 py-1 rounded ${STATUS_STYLE[b.status] || ''}`}>
                                            {b.status}
                                        </span>
                                        <p className="font-semibold mt-2">
                                            ₹{Number(b.totalPrice).toLocaleString()}
                                        </p>
                                    </div>
                                </div>

                                {b.status === 'BOOKED' && b.checkInDate <= today && (
                                    <button
                                        onClick={() => handleCheckIn(b)}
                                        disabled={busyId === b.id}
                                        className="mt-2 bg-blue-600 text-white rounded px-3 py-1 disabled:opacity-50"
                                    >
                                        {busyId === b.id ? 'Checking in...' : 'Check in'}
                                    </button>
                                )}

                                {b.status === 'CHECKED_IN' && (
                                    <div className="mt-2 flex flex-wrap items-center gap-2">
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            placeholder="Extra charges (optional)"
                                            className="border rounded px-3 py-1"
                                            value={extra[b.id] || ''}
                                            onChange={(e) => setExtra({ ...extra, [b.id]: e.target.value })}
                                        />
                                        <button
                                            onClick={() => handleCheckOut(b)}
                                            disabled={busyId === b.id}
                                            className="bg-green-600 text-white rounded px-3 py-1 disabled:opacity-50"
                                        >
                                            {busyId === b.id ? 'Checking out...' : 'Check out'}
                                        </button>
                                    </div>
                                )}

                                {inv && (
                                    <div className="mt-2 border border-green-300 bg-green-50 rounded p-2">
                                        <p className="font-semibold">Invoice {inv.invoiceNumber}</p>
                                        <p>
                                            Room ₹{Number(inv.roomCharges).toLocaleString()} + extra ₹
                                            {Number(inv.extraCharges).toLocaleString()} + tax ₹
                                            {Number(inv.taxAmount).toLocaleString()}
                                        </p>
                                        <p className="font-semibold">
                                            Total: ₹{Number(inv.totalAmount).toLocaleString()}
                                        </p>
                                    </div>
                                )}
                            </li>
                        )
                    })}
                </ul>
            )}

            {error && <p className="text-red-600 text-sm mt-2">{error}</p>}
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
            <p>
                This page is for hotel owners.{' '}
                <Link to="/login" className="text-blue-600 underline">Log in</Link> with an owner
                account.
            </p>
        )
    }

    if (error) return <p className="text-red-600">{error}</p>
    if (!hotels) return <p>Loading...</p>

    return (
        <div>
            <h1 className="text-2xl font-bold mb-4">My hotels</h1>

            {hotels.length === 0 && (
                <p className="text-gray-600 mb-4">You have no hotels yet. Add one below.</p>
            )}

            <ul className="space-y-3 mb-8">
                {hotels.map((h) => (
                    <li key={h.id} className="bg-white rounded-lg shadow p-4">
                        <div className="flex justify-between gap-4">
                            <div>
                                <Link to={`/hotels/${h.id}`} className="font-semibold text-blue-600">
                                    {h.name}
                                </Link>
                                <p className="text-sm text-gray-600">
                                    {h.city} · {h.starRating} star
                                </p>
                                <p className="text-sm text-gray-600">{h.address}</p>
                            </div>
                            <div className="flex gap-3 self-start text-sm">
                                <button
                                    onClick={() => togglePanel(h.id, 'rooms')}
                                    className="text-blue-600 underline"
                                >
                                    Rooms
                                </button>
                                <button
                                    onClick={() => togglePanel(h.id, 'bookings')}
                                    className="text-blue-600 underline"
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

            <div className="bg-white rounded-lg shadow p-4">
                <h2 className="text-lg font-semibold mb-3">Add a hotel</h2>
                <form onSubmit={handleAddHotel} className="grid grid-cols-2 gap-2">
                    <input
                        name="name"
                        placeholder="Hotel name"
                        className="border rounded px-3 py-2"
                        value={form.name}
                        onChange={handleChange}
                        required
                    />
                    <input
                        name="city"
                        placeholder="City"
                        className="border rounded px-3 py-2"
                        value={form.city}
                        onChange={handleChange}
                        required
                    />
                    <input
                        name="address"
                        placeholder="Address"
                        className="border rounded px-3 py-2 col-span-2"
                        value={form.address}
                        onChange={handleChange}
                        required
                    />
                    <input
                        name="description"
                        placeholder="Description (optional)"
                        className="border rounded px-3 py-2 col-span-2"
                        value={form.description}
                        onChange={handleChange}
                    />
                    <select
                        name="starRating"
                        className="border rounded px-3 py-2"
                        value={form.starRating}
                        onChange={handleChange}
                    >
                        {[1, 2, 3, 4, 5].map((n) => (
                            <option key={n} value={n}>{n} star</option>
                        ))}
                    </select>
                    <button
                        type="submit"
                        disabled={saving}
                        className="bg-blue-600 text-white rounded py-2 disabled:opacity-50"
                    >
                        {saving ? 'Adding...' : 'Add hotel'}
                    </button>
                </form>
                {formError && <p className="text-red-600 text-sm mt-2">{formError}</p>}
            </div>
        </div>
    )
}
