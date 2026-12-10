import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Link, useNavigate } from 'react-router-dom'
import api, { getUser, logout } from './api'
import Login from './pages/Login'
import Register from './pages/Register'
import HotelDetail from './pages/HotelDetail'
import MyBookings from './pages/MyBookings'
import OwnerDashboard from './pages/OwnerDashboard'
import AdminUsers from './pages/AdminUsers'

function Header({ user, onLogout }) {
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    onLogout()
    navigate('/login')
  }

  return (
    <header className="bg-blue-600 text-white">
      <div className="max-w-4xl mx-auto px-4 py-3 flex justify-between items-center">
        <Link to="/" className="text-xl font-bold">StaySwift</Link>

        {user ? (
          <div className="flex items-center gap-3 text-sm">
            {user.role === 'CUSTOMER' && (
              <Link to="/my-bookings" className="underline">My bookings</Link>
            )}
            {user.role === 'HOTEL_OWNER' && (
              <Link to="/owner" className="underline">My hotels</Link>
            )}
            {user.role === 'ADMIN' && (
              <Link to="/admin/users" className="underline">Create user</Link>
            )}
            <span>{user.fullName} ({user.role})</span>
            <button onClick={handleLogout} className="underline">Log out</button>
          </div>
        ) : (
          <div className="flex items-center gap-3 text-sm">
            <Link to="/login" className="underline">Log in</Link>
            <Link to="/register" className="underline">Register</Link>

          </div>
        )}
      </div>
    </header>
  )
}

function Hotels() {
  const [hotels, setHotels] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/api/hotels')
      .then((res) => setHotels(res.data))
      .catch(() => setError('Could not load hotels. Is the backend running?'))
  }, [])

  if (error) return <p className="text-red-600">{error}</p>

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Hotels</h1>
      <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {hotels.map((hotel) => (
          <li key={hotel.id}>
            <Link
              to={`/hotels/${hotel.id}`}
              className="block h-full bg-white rounded-lg shadow p-4 hover:shadow-md hover:bg-gray-50 transition"
            >
              <p className="text-lg font-semibold text-blue-600">{hotel.name}</p>
              <p className="text-gray-600">
                {hotel.city}
                {hotel.starRating ? ` · ${hotel.starRating} star` : ''}
              </p>
              <p className="text-gray-600 text-sm">{hotel.address}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function App() {
  const [user, setUser] = useState(getUser())

  return (
    <BrowserRouter>
      <Header user={user} onLogout={() => setUser(null)} />
      <main className="max-w-4xl mx-auto px-4 py-6">
        <Routes>
          <Route path="/" element={<Hotels />} />
          <Route path="/login" element={<Login onLogin={setUser} />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/register" element={<Register />} />
          <Route path="/hotels/:id" element={<HotelDetail />} />
          <Route path="/my-bookings" element={<MyBookings />} />
          <Route path="/owner" element={<OwnerDashboard />} />
        </Routes>
      </main>
    </BrowserRouter>
  )
}