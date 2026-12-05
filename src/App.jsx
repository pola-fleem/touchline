import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import Leagues from './pages/Leagues.jsx'
import Team from './pages/Team.jsx'
import Player from './pages/Player.jsx'
import Match from './pages/Match.jsx'
import Home from './pages/Home.jsx'
export default function App() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <>
      <header className="max-w-5xl mx-auto px-4 sm:px-5 pt-5 sm:pt-6 flex items-center justify-between gap-4">
        <Link to="/" className="h-display text-2xl sm:text-3xl">Touchline<span className="text-chalk">.</span></Link>
        <nav aria-label="Main navigation" className="flex gap-4 sm:gap-5 text-sm">
          <NavLink to="/" end className={({ isActive }) => `${isActive ? 'text-chalk' : 'text-mute hover:text-ink'} py-2`}>Home</NavLink>
          <NavLink to="/leagues" className={({ isActive }) => `${isActive ? 'text-chalk' : 'text-mute hover:text-ink'} py-2`}>Leagues</NavLink>
        </nav>
      </header>
      <main className="max-w-5xl mx-auto px-4 sm:px-5 pb-16 sm:pb-24 pt-8 sm:pt-10 min-h-[80vh]">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/leagues" element={<Leagues />} />
          <Route path="/team/:league/:id" element={<Team />} />
          <Route path="/player/:id" element={<Player />} />
          <Route path="/match/:league/:id" element={<Match />} />
          <Route path="*" element={<p className="text-mute">Page not found.</p>} />
        </Routes>
      </main>
      <footer className="max-w-5xl mx-auto px-4 sm:px-5 pb-8 sm:pb-10 text-xs sm:text-sm text-mute">Scores, tables and squads from ESPN’s public feed. Player profiles and trophies from TheSportsDB.</footer>
    </>
  )
}
