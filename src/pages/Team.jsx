import { useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import { espn, useAsync } from '../api.js'
import { Badge, MatchRow, SectionHead, Status, Title, useReveal } from '../ui.jsx'

export default function Team() {
  const { league, id } = useParams()
  const root = useRef(null)
  const { data, loading, error } = useAsync(async () => {
    const team = await espn.team(league, id)
    const [roster, matches] = await Promise.all([espn.roster(league, id).catch(() => []), espn.schedule(league, id).catch(() => [])])
    return { team, roster, matches }
  }, [league, id])
  useReveal(root, [data])
  const t = data?.team
  const sorted = [...(data?.matches || [])].sort((a, b) => new Date(a.date) - new Date(b.date))
  const played = sorted.filter(m => m.done).slice(-5).reverse(), next = sorted.filter(m => !m.done).slice(0, 5)
  return (
    <div ref={root}>
      <Status loading={loading} error={error} empty={!loading && !error && !t && 'Club not found.'}>
        {t && <>
          <div data-reveal className="flex items-center gap-4 sm:gap-6">
            <Badge src={t.logos?.[0]?.href || t.logo} name={t.displayName} size={96} />
            <div className="min-w-0"><Title className="!text-4xl sm:!text-6xl lg:!text-7xl">{t.displayName}</Title>
              <p className="text-mute mt-3">{[t.standingSummary, t.location].filter(Boolean).join(' · ')}</p></div>
          </div>
          {(t.franchise?.venue?.fullName || t.venue?.fullName) && <dl data-reveal className="mt-10 text-sm"><dt className="text-mute">Stadium</dt><dd className="text-lg mt-1">{t.franchise?.venue?.fullName || t.venue?.fullName}</dd></dl>}

          {next.length > 0 && <><SectionHead>Next matches</SectionHead><ul>{next.map(m => <MatchRow key={m.id} m={m} league={league} />)}</ul></>}
          {played.length > 0 && <><SectionHead>Recent results</SectionHead><ul>{played.map(m => <MatchRow key={m.id} m={m} league={league} />)}</ul></>}

          <SectionHead>Squad</SectionHead>
          {data.roster.length ? (
            <ul className="grid sm:grid-cols-2 gap-x-6 lg:gap-x-10">{data.roster.map(p => (
              <li key={p.id || p.displayName} data-reveal className="border-t border-line">
                <Link to={`/player/${encodeURIComponent(p.displayName)}?team=${encodeURIComponent(t.displayName)}`} className="row flex items-center gap-3 py-2 px-1">
                  <span>{p.displayName}</span>
                  <span className="ml-auto text-mute text-sm">{[p.jersey && `#${p.jersey}`, p.position?.abbreviation || p.position?.displayName].filter(Boolean).join(' · ')}</span></Link></li>))}</ul>
          ) : <p className="text-mute">Squad not available.</p>}
        </>}
      </Status>
    </div>
  )
}
