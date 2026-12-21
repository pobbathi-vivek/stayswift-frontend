import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Link, useNavigate } from 'react-router-dom'
import api, { getUser, logout } from './api'
import Login from './pages/Login'
import Register from './pages/Register'
import HotelDetail from './pages/HotelDetail'
import MyBookings from './pages/MyBookings'
import OwnerDashboard from './pages/OwnerDashboard'
import AdminUsers from './pages/AdminUsers'

const ROLE_LABEL = {
  CUSTOMER: 'Guest',
  HOTEL_OWNER: 'Hotel owner',
  ADMIN: 'Admin',
}

function Header({ user, onLogout }) {
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    onLogout()
    navigate('/login')
  }

  const linkClass =
    'px-3 py-2 rounded-lg text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-white transition'

  return (
    <header className="sticky top-0 z-20 bg-slate-950/80 backdrop-blur border-b border-white/10">
      <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap justify-between items-center gap-2">
        <Link to="/" className="flex items-center gap-2">
          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-300 to-amber-600 text-slate-950 grid place-items-center font-extrabold">
            S
          </span>
          <span className="text-xl font-extrabold tracking-tight text-white">
            Stay<span className="text-amber-400">Swift</span>
          </span>
        </Link>

        <nav className="flex items-center gap-1">
          <Link to="/" className={linkClass}>Hotels</Link>

          {user && user.role === 'CUSTOMER' && (
            <Link to="/my-bookings" className={linkClass}>My bookings</Link>
          )}
          {user && user.role === 'HOTEL_OWNER' && (
            <Link to="/owner" className={linkClass}>My hotels</Link>
          )}
          {user && user.role === 'ADMIN' && (
            <Link to="/admin/users" className={linkClass}>Create user</Link>
          )}

          {user ? (
            <div className="flex items-center gap-3 ml-2 pl-3 border-l border-white/10">
              <div className="text-right leading-tight hidden sm:block">
                <p className="text-sm font-semibold text-white">{user.fullName}</p>
                <p className="text-xs text-amber-400">{ROLE_LABEL[user.role] || user.role}</p>
              </div>
              <button
                onClick={handleLogout}
                className="px-3 py-2 rounded-lg text-sm font-medium border border-white/20 text-slate-200 hover:bg-white/10 transition"
              >
                Log out
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 ml-2">
              <Link to="/login" className={linkClass}>Log in</Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 transition"
              >
                Register
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  )
}

const BANNERS = [
  'from-amber-600/80 to-rose-900',
  'from-teal-600/80 to-slate-900',
  'from-indigo-600/80 to-slate-900',
  'from-fuchsia-600/70 to-slate-900',
  'from-emerald-600/70 to-slate-900',
  'from-sky-600/80 to-slate-900',
]

function Stars({ count }) {
  if (!count) return null
  return (
    <span className="text-amber-400 text-sm whitespace-nowrap" aria-label={`${count} star hotel`}>
      {'★'.repeat(count)}
      <span className="text-slate-700">{'★'.repeat(Math.max(0, 5 - count))}</span>
    </span>
  )
}

function HotelCard({ hotel }) {
  const banner = BANNERS[hotel.id % BANNERS.length]

  return (
    <Link
      to={`/hotels/${hotel.id}`}
      className="group block bg-slate-900 rounded-2xl overflow-hidden border border-white/10 hover:border-amber-400/60 hover:shadow-xl hover:shadow-amber-500/10 hover:-translate-y-0.5 transition"
    >
      <div className={`h-36 bg-gradient-to-br ${banner} relative`}>
        <span className="absolute bottom-2 left-4 text-white/25 text-7xl font-extrabold leading-none">
          {hotel.name.charAt(0)}
        </span>
        <span className="absolute top-3 right-3 bg-slate-950/70 backdrop-blur text-amber-300 text-xs font-semibold px-2.5 py-1 rounded-full border border-white/10">
          {hotel.city}
        </span>
      </div>
      <div className="p-4">
        <div className="flex justify-between items-start gap-2">
          <h3 className="text-lg font-bold text-white group-hover:text-amber-400 transition">
            {hotel.name}
          </h3>
          <Stars count={hotel.starRating} />
        </div>
        <p className="text-sm text-slate-400 mt-1 line-clamp-2">{hotel.address}</p>
        <p className="mt-3 text-sm font-semibold text-amber-400">View rooms and book →</p>
      </div>
    </Link>
  )
}

function Hotels({ user }) {
  const [hotels, setHotels] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')

  useEffect(() => {
    api
      .get('/api/hotels')
      .then((res) => setHotels(res.data))
      .catch(() =>
        setError(
          'Could not load hotels. The server may be waking up - wait a minute and refresh.'
        )
      )
      .finally(() => setLoading(false))
  }, [])

  const q = query.trim().toLowerCase()
  const shown = hotels.filter(
    (h) =>
      !q ||
      h.name.toLowerCase().includes(q) ||
      h.city.toLowerCase().includes(q)
  )

  return (
    <div>
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-slate-900 px-6 py-14 sm:px-12 sm:py-20">
        <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-amber-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-24 w-96 h-96 rounded-full bg-indigo-600/25 blur-3xl" />

        <div className="relative">
          <p className="text-sm font-semibold text-amber-400 uppercase tracking-widest">
            Hotels across India
          </p>
          <h1 className="mt-3 text-4xl sm:text-6xl font-extrabold leading-tight text-white max-w-3xl">
            Stay somewhere{' '}
            <span className="bg-gradient-to-r from-amber-300 to-amber-500 bg-clip-text text-transparent">
              unforgettable
            </span>
          </h1>
          <p className="mt-4 text-slate-400 max-w-xl text-lg">
            Browse hotels in Bengaluru, Goa, Mumbai and Jaipur. Pick your dates, see which
            rooms are free and book in seconds.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row gap-3 max-w-2xl">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by city or hotel name"
              className="flex-1 rounded-xl px-4 py-3 bg-slate-950/70 border border-white/15 text-white placeholder-slate-500 outline-none focus:border-amber-400 focus:ring-4 focus:ring-amber-400/20"
            />
            {!user && (
              <Link
                to="/register"
                className="rounded-xl px-6 py-3 text-center font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 transition"
              >
                Create free account
              </Link>
            )}
          </div>
          {!user && (
            <p className="mt-3 text-sm text-slate-400">
              Already have an account?{' '}
              <Link to="/login" className="underline font-semibold text-amber-400">
                Log in
              </Link>
            </p>
          )}
        </div>
      </section>

      <div className="mt-12">
        <h2 className="text-2xl font-bold text-white">Popular hotels</h2>
        <p className="text-sm text-slate-400">
          {loading
            ? 'Loading...'
            : `${shown.length} hotel${shown.length === 1 ? '' : 's'} available`}
        </p>
      </div>

      {error && (
        <p className="mt-4 rounded-xl bg-red-950/60 border border-red-500/40 text-red-300 px-4 py-3">
          {error}
        </p>
      )}

      {loading && !error && (
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 rounded-2xl bg-slate-900 animate-pulse" />
          ))}
        </div>
      )}

      {!loading && !error && shown.length === 0 && (
        <p className="mt-6 text-slate-400">No hotels match your search.</p>
      )}

      <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {shown.map((hotel) => (
          <li key={hotel.id}>
            <HotelCard hotel={hotel} />
          </li>
        ))}
      </ul>
    </div>
  )
}

function Footer() {
  return (
    <footer className="mt-16 border-t border-white/10">
      <div className="max-w-6xl mx-auto px-4 py-6 flex flex-col sm:flex-row justify-between gap-2 text-sm text-slate-500">
        <p>
          <span className="font-bold text-slate-300">StaySwift</span> - a hotel booking project
        </p>
        <p>Built with Spring Boot, PostgreSQL and React</p>
      </div>
    </footer>
  )
}

export default function App() {
  const [user, setUser] = useState(getUser())

  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col">
        <Header user={user} onLogout={() => setUser(null)} />
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-8">
          <Routes>
            <Route path="/" element={<Hotels user={user} />} />
            <Route path="/login" element={<Login onLogin={setUser} />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/register" element={<Register />} />
            <Route path="/hotels/:id" element={<HotelDetail />} />
            <Route path="/my-bookings" element={<MyBookings />} />
            <Route path="/owner" element={<OwnerDashboard />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  )
}