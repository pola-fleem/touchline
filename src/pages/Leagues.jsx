import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { espn, LEAGUES, stat, topScorers, norm, useAsync, usePolling } from '../api.js'
import { Badge, MatchRow, SectionHead, Status, Title, useReveal } from '../ui.jsx'

const numericStat = (entry, name) => Number(stat(entry, name)?.value ?? stat(entry, name)?.displayValue ?? 0) || 0

function buildLiveTable(entries, matches) {
  const rows = entries.map((entry, i) => ({
    entry, baseRank: numericStat(entry, 'rank') || i + 1,
    played: numericStat(entry, 'gamesPlayed'), wins: numericStat(entry, 'wins'),
    draws: numericStat(entry, 'ties'), losses: numericStat(entry, 'losses'),
    goalDifference: numericStat(entry, 'pointDifferential'), points: numericStat(entry, 'points'),
  }))
  const byTeam = new Map(rows.map(row => [String(row.entry.team.id), row]))
  for (const match of matches.filter(item => item.state === 'in')) {
    const home = byTeam.get(String(match.home.id)), away = byTeam.get(String(match.away.id))
    if (!home || !away) continue
    const homeGoals = Number.parseInt(match.home.score, 10) || 0
    const awayGoals = Number.parseInt(match.away.score, 10) || 0
    home.played++; away.played++
    home.goalDifference += homeGoals - awayGoals
    away.goalDifference += awayGoals - homeGoals
    if (homeGoals > awayGoals) { home.wins++; away.losses++; home.points += 3 }
    else if (homeGoals < awayGoals) { away.wins++; home.losses++; away.points += 3 }
    else { home.draws++; away.draws++; home.points++; away.points++ }
  }
  return rows.sort((a, b) => b.points - a.points || b.goalDifference - a.goalDifference || a.baseRank - b.baseRank)
    .map((row, i) => ({ ...row, rank: i + 1 }))
}

export default function Leagues() {
  const [code, setCode] = useState(LEAGUES[0].code)
  const root = useRef(null)
  const live = usePolling(async () => {
    const [entries, matches] = await Promise.all([espn.standings(code), espn.today(code)])
    return { rows: buildLiveTable(entries, matches), matches }
  }, [code])
  const recent = useAsync(() => espn.recentEvents(code), [code])
  useReveal(root, [code, live.data?.rows.length])
  const results = new Map((recent.data || []).map(event => [event.id, norm(event)]))
  for (const match of live.data?.matches || []) results.set(match.id, match)
  const matchList = [...results.values()].filter(match => match.done || match.state === 'in')
    .sort((a, b) => new Date(b.date) - new Date(a.date))
  const scorers = recent.data ? topScorers(recent.data) : []
  const value = (row, field) => ({
    rank: row.rank, gamesPlayed: row.played, wins: row.wins, ties: row.draws,
    losses: row.losses, pointDifferential: row.goalDifference, points: row.points,
  })[field] ?? stat(row.entry, field)?.displayValue ?? stat(row.entry, field)?.value ?? '–'
  const liveCount = live.data?.matches.filter(match => match.state === 'in').length || 0
  return (
    <div ref={root}>
      <Title>Leagues</Title>
      <nav data-reveal className="flex flex-wrap gap-x-4 sm:gap-x-6 gap-y-2 mt-6 sm:mt-8 border-b border-line" aria-label="League">
        {LEAGUES.map(l => <button key={l.code} onClick={() => setCode(l.code)} aria-pressed={l.code === code}
          className={`pb-3 -mb-px border-b-2 text-sm sm:text-base transition-colors ${l.code === code ? 'border-chalk text-ink' : 'border-transparent text-mute hover:text-ink'}`}>{l.name}</button>)}
      </nav>
      <Status loading={live.loading} error={live.error} empty={live.data && !live.data.rows.length && 'No standings for this competition yet.'}>
        {live.data && <>
          <SectionHead>Standings</SectionHead>
          <p className="mb-3 text-xs text-mute">Table refreshes every minute{liveCount > 0 && <span className="ml-2 text-chalk">· Live table</span>}</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[20rem] table-fixed num text-left">
              <thead className="text-mute text-sm"><tr>
                <th className="py-2 w-8 sm:w-10 font-medium">#</th><th className="font-medium">Club</th><th className="font-medium text-right w-8 sm:w-10">P</th>
                <th className="font-medium text-right hidden sm:table-cell">W</th><th className="font-medium text-right hidden sm:table-cell">D</th><th className="font-medium text-right hidden sm:table-cell">L</th>
                <th className="font-medium text-right hidden sm:table-cell">GD</th><th className="font-medium text-right pr-2 w-10 sm:w-14">Pts</th></tr></thead>
              <tbody>{live.data.rows.map(row => <tr key={row.entry.team.id} data-reveal className="row border-t border-line">
                <td className="py-3 text-mute">{row.rank}</td>
                <td className="min-w-0"><Link to={`/team/${code}/${row.entry.team.id}`} className="flex min-w-0 items-center gap-2 sm:gap-3 py-1 hover:text-chalk transition-colors">
                  <Badge src={row.entry.team.logos?.[0]?.href || row.entry.team.logo} name={row.entry.team.displayName} size={24} /><span className="truncate">{row.entry.team.shortDisplayName || row.entry.team.displayName}</span></Link></td>
                <td className="text-right">{value(row, 'gamesPlayed')}</td><td className="text-right hidden sm:table-cell">{value(row, 'wins')}</td>
                <td className="text-right hidden sm:table-cell">{value(row, 'ties')}</td><td className="text-right hidden sm:table-cell">{value(row, 'losses')}</td>
                <td className="text-right hidden sm:table-cell">{value(row, 'pointDifferential')}</td><td className="text-right pr-2 font-semibold text-chalk">{value(row, 'points')}</td>
              </tr>)}</tbody>
            </table>
          </div>

          <SectionHead>Recent results &amp; live matches</SectionHead>
          {matchList.length ? <ul>{matchList.map(match => <MatchRow key={`${code}-${match.id}`} m={match} league={code} />)}</ul>
            : <p className="text-mute">No completed or live matches in the past six days.</p>}

          <SectionHead>Recent goal scorers · six days</SectionHead>
          {recent.loading ? <p className="text-mute animate-pulse">Counting recent goals…</p>
            : scorers.length ? <table className="w-full num text-left">
              <thead className="text-mute text-sm"><tr><th className="py-2 w-10 font-medium">#</th><th className="font-medium">Player</th><th className="font-medium text-right pr-2">Goals</th></tr></thead>
              <tbody>{scorers.map((s, i) => <tr key={s.name + i} data-reveal className="row border-t border-line">
                <td className="py-3 text-mute">{i + 1}</td>
                <td><Link to={`/player/${encodeURIComponent(s.name)}?team=${encodeURIComponent(s.team || '')}`} className="flex items-center gap-3 py-1 hover:text-chalk transition-colors"><Badge src={s.logo} name={s.team} size={22} /><span className="truncate">{s.name}</span></Link></td>
                <td className="text-right pr-2 font-semibold text-chalk">{s.goals}</td>
              </tr>)}</tbody>
            </table> : <p className="text-mute">No recent goal events are available for this competition.</p>}
        </>}
      </Status>
    </div>
  )
}
