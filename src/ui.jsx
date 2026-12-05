import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { Link } from 'react-router-dom'
import { img, fmtTime } from './api.js'
gsap.registerPlugin(useGSAP)

// One authored moment: content eases in once data lands. Skipped for reduced motion.
export function useReveal(ref, deps) {
  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('[data-reveal]', { y: 18, opacity: 0, duration: 0.7, ease: 'expo.out', stagger: 0.04, clearProps: 'all' })
    })
  }, { scope: ref, dependencies: deps, revertOnUpdate: true })
}
export function Badge({ src, name = '', size = 40, showFallback = true }) {
  const url = src?.includes('thesportsdb') ? img(src) : src
  return url
    ? <img src={url} alt="" width={size} height={size} loading="lazy" className="object-contain shrink-0" style={{ width: size, height: size }} />
    : showFallback
      ? <span aria-hidden className="grid place-items-center shrink-0 rounded-full bg-raise text-mute font-display text-lg" style={{ width: size, height: size }}>{name[0]}</span>
      : <span aria-hidden className="block shrink-0" style={{ width: size, height: size }} />
}
export const Status = ({ loading, error, empty, children }) =>
  loading ? <p className="py-16 text-mute animate-pulse">Loading…</p>
  : error ? <p className="py-16 text-ink">Couldn't load this: {error.message}</p>
  : empty ? <p className="py-16 text-mute">{empty}</p>
  : children
export const Title = ({ children, className = '' }) =>
  <h1 data-reveal className={`h-display text-5xl sm:text-7xl lg:text-8xl ${className}`}>{children}</h1>
export const SectionHead = ({ children }) =>
  <h2 data-reveal className="h-display text-2xl sm:text-3xl lg:text-4xl mt-12 sm:mt-16 mb-4 pb-3 border-b border-line">{children}</h2>

// One match line: logos, final score or kickoff time. Links to the match page.
export function MatchRow({ m, league }) {
  const live = m.state === 'in'
  return (
    <li data-reveal className="border-t border-line">
      <Link to={`/match/${league}/${m.id}`} className="row grid grid-cols-[2.5rem_minmax(0,1fr)_3.25rem_minmax(0,1fr)] sm:grid-cols-[5rem_minmax(0,1fr)_4rem_minmax(0,1fr)] lg:grid-cols-[6.5rem_minmax(0,1fr)_4rem_minmax(0,1fr)] items-center gap-1 sm:gap-3 py-3 px-1 text-xs sm:text-sm lg:text-[17px]">
        <span className="text-mute text-[11px] sm:text-sm lg:text-[15px]">{new Date(m.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
        <span className="flex items-center gap-1 sm:gap-2 justify-end text-right min-w-0"><span className="truncate">{m.home.short}</span><Badge src={m.home.logo} name={m.home.name} size={18} /></span>
        <span className="num font-semibold min-w-0 text-center text-chalk text-[10px] sm:text-sm lg:text-[15px]">
          {m.done || live ? `${m.home.score ?? 0} – ${m.away.score ?? 0}` : <span className="text-mute font-medium">{fmtTime(m.date)}</span>}
          {m.done && <span className="block text-[11px] text-mute font-medium">FT</span>}
          {live && <span className="block text-[11px] font-medium">{m.label || 'Live'}</span>}
        </span>
        <span className="flex items-center gap-1 sm:gap-2 min-w-0"><Badge src={m.away.logo} name={m.away.name} size={18} /><span className="truncate">{m.away.short}</span></span>
      </Link>
    </li>
  )
}
