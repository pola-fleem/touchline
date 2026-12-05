import { useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import { espn, fmtDate, fmtTime, usePolling } from '../api.js'
import { Badge, SectionHead, Status, useReveal } from '../ui.jsx'

const STATS = ['possessionPct', 'totalShots', 'shotsOnTarget', 'wonCorners', 'foulsCommitted', 'yellowCards']
const Side = ({ c, league }) => (
  <Link to={`/team/${league}/${c?.team?.id}`} className="flex min-w-0 flex-col items-center gap-2 sm:gap-3 text-center hover:text-chalk transition-colors">
    <Badge src={c?.team?.logos?.[0]?.href || c?.team?.logo} name={c?.team?.displayName} size={56} />
    <span className="h-display text-lg sm:text-2xl lg:text-4xl">{c?.team?.shortDisplayName || c?.team?.displayName}</span>
  </Link>)

export default function Match() {
  const { league, id } = useParams()
  const root = useRef(null)
  const { data: d, loading, error } = usePolling(() => espn.summary(league, id), [league, id], 15000)
  useReveal(root, [league, id, d?.header?.id])
  const comp = d?.header?.competitions?.[0]
  const home = comp?.competitors?.find(c => c.homeAway === 'home'), away = comp?.competitors?.find(c => c.homeAway === 'away')
  const st = comp?.status?.type || {}
  const matchClock = Number.parseInt(comp?.status?.displayClock, 10)
  const statusText = st.state === 'in' && Number.isFinite(matchClock)
    ? `${matchClock}′ · ${st.shortDetail || st.detail || 'Live'}` : st.detail || st.description || st.shortDetail
  const started = st.state === 'in' || st.state === 'post'
  const score = c => c?.score?.displayValue ?? c?.score ?? 0
  const events = (d?.keyEvents || []).filter(e => e.text && e.clock?.displayValue && !/^(kickoff|start|end|halftime)/i.test(e.type?.text || ''))
  const teams = d?.boxscore?.teams || []
  const find = (t, n) => t?.statistics?.find(s => s.name === n)
  const th = teams.find(t => t.team?.id === home?.team?.id) || teams[0], ta = teams.find(t => t.team?.id === away?.team?.id) || teams[1]
  const rows = STATS.map(n => ({ n, h: find(th, n), a: find(ta, n) })).filter(r => r.h && r.a)
  const lineups = (d?.rosters || []).filter(r => r.roster?.length)
  return (
    <div ref={root}>
      <Status loading={loading} error={error} empty={!loading && !error && !comp && 'Match not found.'}>
        {comp && <>
          <p data-reveal className="text-center text-mute">{d.header?.league?.name || d.header?.season?.name || ''}</p>
          <div data-reveal className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-6 lg:gap-10 mt-6 sm:mt-8">
            <Side c={home} league={league} />
            <div className="text-center">
              <div className="h-display num text-5xl sm:text-7xl lg:text-9xl text-chalk">{started ? score(home) : '–'}<span className="text-mute mx-1 sm:mx-2">:</span>{started ? score(away) : '–'}</div>
              <p className="text-mute mt-2">{statusText}</p>
            </div>
            <Side c={away} league={league} />
          </div>
          <p data-reveal className="text-center text-xs sm:text-sm text-mute mt-6 sm:mt-8">{[fmtDate(comp.date), `Kick-off ${fmtTime(comp.date)}`, d.gameInfo?.venue?.fullName, d.gameInfo?.attendance && `${Number(d.gameInfo.attendance).toLocaleString()} attended`].filter(Boolean).join(' · ')}</p>

          {events.length > 0 && <><SectionHead>Key events</SectionHead>
            <ul>{events.map((e, i) => (
              <li key={i} data-reveal className={`border-t border-line py-2 flex gap-4 ${e.team?.id === away?.team?.id ? 'sm:pl-[50%]' : ''}`}>
                <span className="num text-chalk w-14 shrink-0">{e.clock.displayValue}</span>
                <span>{e.text}</span></li>))}</ul></>}

          {rows.length > 0 && <><SectionHead>Match stats</SectionHead>
            {rows.map(r => <div key={r.n} data-reveal className="grid grid-cols-[1fr_auto_1fr] gap-4 py-3 border-t border-line num">
              <span className="text-right text-lg">{r.h.displayValue}</span><span className="text-mute text-sm self-center">{r.h.label || r.n}</span><span className="text-lg">{r.a.displayValue}</span></div>)}</>}

          {lineups.length > 0 && <><SectionHead>Lineups</SectionHead>
            <div className="grid md:grid-cols-2 gap-8 lg:gap-10">{lineups.map(r => {
              const start = r.roster.filter(p => p.starter), subs = r.roster.filter(p => !p.starter)
              const row = p => <li key={p.athlete?.id || p.athlete?.displayName} className="border-t border-line py-2 flex gap-3">
                <span className="w-7 text-mute num">{p.jersey}</span><span>{p.athlete?.displayName}</span><span className="ml-auto text-mute text-sm">{p.position?.abbreviation}</span></li>
              return <div key={r.team?.id} data-reveal><h3 className="h-display text-2xl mb-2">{r.team?.displayName}</h3><ul>{start.map(row)}</ul>
                {subs.length > 0 && <><p className="text-mute text-sm mt-5 mb-1">Substitutes</p><ul>{subs.map(row)}</ul></>}</div>
            })}</div></>}
        </>}
      </Status>
    </div>
  )
}
