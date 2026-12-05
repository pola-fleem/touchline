import { memo, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { espn, LEAGUES, stat, useAsync, usePolling, fmtDate } from '../api.js'
import { Badge, MatchRow, SectionHead, Status, Title, useReveal } from '../ui.jsx'

const DOMESTIC = LEAGUES.slice(0, 5)
const value = (entry, name) => stat(entry, name)?.displayValue ?? stat(entry, name)?.value ?? '–'
const newsText = a => a?.description || a?.headline || a?.title || ''
const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

const ChampionsMatchdays = memo(function ChampionsMatchdays() {
  const [step, setStep] = useState(0)
  const { data, loading, error } = useAsync(async () => {
    const today = new Date(); today.setHours(0, 0, 0, 0)
    const entries = await espn.standings('uefa.champions')
    const teamIds = [...new Set(entries.map(entry => entry.team?.id).filter(Boolean))]
    if (!teamIds.length) throw new Error('Champions League teams are not available from the standings feed.')
    const schedules = []
    for (let i = 0; i < teamIds.length; i += 8) {
      const batch = await Promise.allSettled(teamIds.slice(i, i + 8).map(id => espn.schedule('uefa.champions', id)))
      schedules.push(...batch)
    }
    const successful = schedules.filter(result => result.status === 'fulfilled').flatMap(result => result.value)
    if (!successful.length) {
      const failure = schedules.find(result => result.status === 'rejected')
      throw failure?.reason || new Error('Champions League team schedules are unavailable.')
    }
    const matches = [...new Map(successful.map(match => [match.id, match])).values()]
      .filter(match => match.date && !match.done && new Date(match.date) >= today)
      .sort((a, b) => new Date(a.date) - new Date(b.date))
    const grouped = new Map()
    for (const match of matches) {
      const date = dayKey(new Date(match.date))
      if (!grouped.has(date)) grouped.set(date, [])
      grouped.get(date).push(match)
    }
    return [...grouped.entries()].map(([date, matches]) => ({ date, matches }))
  }, [])
  const matchdays = data || []
  const index = Math.min(step, Math.max(0, matchdays.length - 1))
  const matchday = matchdays[index]
  const dateLabel = matchday && new Date(`${matchday.date}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
  return <div>
    <div className="mx-auto grid max-w-xl grid-cols-[3.5rem_1fr_3.5rem] items-center rounded-full bg-raise px-3 py-2" role="group" aria-label="Choose Champions League matchday">
      <button type="button" aria-label="Previous Champions League matchday" disabled={index <= 0} onClick={() => setStep(index - 1)} className="rounded-full py-2 text-3xl leading-none text-chalk transition-colors hover:text-ink disabled:opacity-25">‹</button>
      <span aria-live="polite" className="text-center text-sm sm:text-base font-semibold text-chalk">{dateLabel || 'Upcoming matchdays'}</span>
      <button type="button" aria-label="Next Champions League matchday" disabled={index >= matchdays.length - 1} onClick={() => setStep(index + 1)} className="rounded-full py-2 text-3xl leading-none text-chalk transition-colors hover:text-ink disabled:opacity-25">›</button>
    </div>
    {loading ? <p className="text-mute py-5 animate-pulse">Loading Champions League fixtures…</p>
      : error ? <p className="text-mute py-4">Couldn’t load Champions League fixtures: {error.message}</p>
        : matchday ? <ul className="mt-4">{matchday.matches.map(match => <MatchRow key={`cl-${match.id}`} m={match} league="uefa.champions" />)}</ul>
          : <p className="text-mute py-4">No upcoming Champions League matchdays are listed.</p>}
  </div>
})

const FixtureBrowser = memo(function FixtureBrowser() {
  const [league, setLeague] = useState(DOMESTIC[0].code)
  const [day, setDay] = useState(() => dayKey(new Date()))
  const feed = usePolling(() => espn.today(league, day), [league, day], 15000)
  const matches = (feed.data || []).filter(match => dayKey(new Date(match.date)) === day).sort((a, b) => new Date(a.date) - new Date(b.date))
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const selected = new Date(`${day}T00:00:00`)
  const delta = Math.round((selected - today) / 86400000)
  const seasonStart = new Date(today.getMonth() >= 6 ? today.getFullYear() : today.getFullYear() - 1, 6, 1)
  const label = delta === 0 ? 'Today' : delta === 1 ? 'Tomorrow' : delta === -1 ? 'Yesterday'
    : delta < -1 ? `${Math.abs(delta)} days ago`
      : selected.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
  const shiftDay = amount => { const next = new Date(selected); next.setDate(next.getDate() + amount); setDay(dayKey(next)) }
  return <section>
    <SectionHead>Upcoming matches</SectionHead>
    <div className="flex flex-wrap gap-2 mb-5" role="group" aria-label="Choose league for fixtures">
      {DOMESTIC.map(item => <button key={`calendar-${item.code}`} type="button" onClick={() => setLeague(item.code)} aria-pressed={league === item.code}
        className={`rounded-full border px-3 sm:px-4 py-2.5 text-sm transition-colors ${league === item.code ? 'border-chalk bg-chalk text-pitch' : 'border-line text-mute hover:border-chalk hover:text-ink'}`}>{item.name}</button>)}
    </div>
    <div className="mx-auto grid max-w-xl grid-cols-[3.5rem_1fr_3.5rem] items-center rounded-full bg-raise px-3 py-2" role="group" aria-label="Choose match date">
      <button type="button" aria-label="Previous day" disabled={selected <= seasonStart} onClick={() => shiftDay(-1)} className="rounded-full py-2 text-3xl leading-none text-chalk transition-colors hover:text-ink disabled:opacity-25">‹</button>
      <span aria-live="polite" className="text-center text-lg font-semibold text-chalk">{label}</span>
      <button type="button" aria-label="Next day" onClick={() => shiftDay(1)} className="rounded-full py-2 text-3xl leading-none text-chalk transition-colors hover:text-ink">›</button>
    </div>
    <h3 className="h-display text-2xl mt-5 mb-2">Matches · {selected.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
    {feed.loading ? <p className="text-mute py-5 animate-pulse">Loading fixtures…</p>
      : feed.error ? <p className="text-mute py-4">Couldn’t load these fixtures: {feed.error.message}</p>
        : matches.length ? <ul>{matches.map(match => <MatchRow key={`calendar-match-${match.id}`} m={match} league={league} />)}</ul>
          : <p className="text-mute py-4">No {DOMESTIC.find(item => item.code === league)?.name} matches on this date.</p>}
    <MatchPreviewList league={league} matches={matches} />
  </section>
})

const MatchPreviewList = memo(function MatchPreviewList({ league, matches }) {
  const upcoming = matches.filter(match => !match.done).slice(0, 3)
  const signature = upcoming.map(match => match.id).join(',')
  const { data, loading, error } = useAsync(async () => {
    if (!upcoming.length) return []
    const teamIds = [...new Set(upcoming.flatMap(match => [match.home.id, match.away.id]).filter(Boolean))]
    const [entries, schedules] = await Promise.all([
      espn.standings(league).catch(() => []),
      Promise.all(teamIds.map(async id => [id, await espn.schedule(league, id).catch(() => [])])),
    ])
    const ranks = new Map(entries.map((entry, i) => [entry.team.id, stat(entry, 'rank')?.value ?? i + 1]))
    const scheduleByTeam = new Map(schedules)
    const formFor = (teamId, before) => (scheduleByTeam.get(teamId) || [])
      .filter(game => game.done && new Date(game.date) < new Date(before) && (game.home.id === teamId || game.away.id === teamId))
      .sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5).reverse().map(game => {
        const home = game.home.id === teamId
        const scored = Number.parseInt(home ? game.home.score : game.away.score, 10)
        const conceded = Number.parseInt(home ? game.away.score : game.home.score, 10)
        return { result: scored > conceded ? 'W' : scored < conceded ? 'L' : 'D', score: `${Number.isNaN(scored) ? '–' : scored}–${Number.isNaN(conceded) ? '–' : conceded}` }
      })
    return upcoming.map(match => {
      const previous = (scheduleByTeam.get(match.home.id) || []).filter(game => game.done &&
        ((game.home.id === match.home.id && game.away.id === match.away.id) || (game.home.id === match.away.id && game.away.id === match.home.id)))
        .sort((a, b) => new Date(b.date) - new Date(a.date))[0]
      return {
        match,
        homeRank: ranks.get(match.home.id), awayRank: ranks.get(match.away.id),
        homeForm: formFor(match.home.id, match.date), awayForm: formFor(match.away.id, match.date),
        previous,
      }
    })
  }, [league, signature])
  if (!upcoming.length) return null
  return <div className="mt-6 sm:mt-8">
    <SectionHead>Match previews</SectionHead>
    {loading ? <p className="text-mute py-4 animate-pulse">Loading team form and head-to-head…</p>
      : error ? <p className="text-mute py-4">Couldn’t load match previews: {error.message}</p>
        : <div className="grid lg:grid-cols-2 gap-3">{(data || []).map(({ match, homeRank, awayRank, homeForm, awayForm, previous }) => {
          const form = items => items.length ? <div className="flex gap-1">{items.map((item, i) => <span key={i} title={item.score} className={`grid h-6 w-6 place-items-center rounded text-[11px] font-semibold ${item.result === 'W' ? 'bg-emerald-900 text-emerald-200' : item.result === 'D' ? 'bg-stone-700 text-stone-200' : 'bg-red-950 text-red-200'}`}>{item.result}</span>)}</div> : <span className="text-mute text-xs sm:text-sm">No recent results</span>
          return <article key={`preview-${match.id}`} data-reveal className="bg-raise p-4 sm:p-5">
            <p className="text-chalk text-xs uppercase tracking-wide">{fmtDate(match.date)} · {match.venue || 'Match preview'}</p>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 mt-4">
              <div className="flex items-center gap-2 min-w-0"><Badge src={match.home.logo} name={match.home.name} size={28} /><span className="truncate font-semibold">{match.home.name}</span></div>
              <span className="text-mute">v</span>
              <div className="flex items-center gap-2 min-w-0 justify-end"><span className="truncate font-semibold text-right">{match.away.name}</span><Badge src={match.away.logo} name={match.away.name} size={28} /></div>
            </div>
            <div className="grid grid-cols-2 gap-4 mt-4 text-sm">
              <div><p className="text-mute mb-2">{homeRank ? `League position ${homeRank}` : 'Recent form'} · Home</p>{form(homeForm)}</div>
              <div><p className="text-mute mb-2">{awayRank ? `League position ${awayRank}` : 'Recent form'} · Away</p>{form(awayForm)}</div>
            </div>
            <p className="border-t border-line mt-4 pt-3 text-sm text-mute">{previous ? `Last meeting · ${fmtDate(previous.date)} · ${previous.home.short} ${previous.home.score}–${previous.away.score} ${previous.away.short}` : 'No previous meeting found in the schedule feed.'}</p>
          </article>
        })}</div>}
  </div>
})

export default function Home() {
  const root = useRef(null)
  const [feedLeague, setFeedLeague] = useState('all')
  const { data, loading, error } = useAsync(async () => {
    const [tables, fixtures, clFixtures, newsByLeague, clNews] = await Promise.all([
      Promise.all(DOMESTIC.map(async league => {
        const entries = await espn.standings(league.code).catch(() => [])
        const allRows = entries.map((e, i) => ({ e, i, rank: stat(e, 'rank')?.value ?? null }))
          .sort((a, b) => (a.rank ?? 1e3) - (b.rank ?? 1e3) || a.i - b.i)
        return { league, allRows, rows: allRows.slice(0, 5) }
      })),
      Promise.all(DOMESTIC.map(async league => ({ league, matches: await espn.recent(league.code).catch(() => []) }))),
      espn.recent('uefa.champions').catch(() => []),
      Promise.all(DOMESTIC.map(l => espn.news(l.code).catch(() => []))),
      espn.news('uefa.champions').catch(() => []),
    ])
    const feeds = [
      ...DOMESTIC.map((league, index) => ({ league, stories: newsByLeague[index].map((a, i) => ({ a, i, text: newsText(a), league })) })),
      { league: LEAGUES[5], stories: clNews.map((a, i) => ({ a, i, text: newsText(a), league: LEAGUES[5] })) },
    ]
    const uniqueNews = new Map()
    feeds.flatMap(feed => feed.stories).filter(story => story.text).forEach(story => {
      const id = story.a.id || `${story.league.code}-${story.a.headline || story.text}`
      if (!uniqueNews.has(id)) uniqueNews.set(id, story)
    })
    const allNews = [...uniqueNews.values()]
      .sort((a, b) => new Date(b.a.published || b.a.date || 0) - new Date(a.a.published || a.a.date || 0))
    const matches = [...fixtures.flatMap(({ league, matches }) => matches.map(m => ({ m, league }))), ...clFixtures.map(m => ({ m, league: LEAGUES[5] }))]
    const recent = matches.filter(x => x.m.done).sort((a, b) => new Date(b.m.date) - new Date(a.m.date)).slice(0, 5)
    return { tables, recent, feeds, stories: allNews.slice(0, 18) }
  }, [])
  useReveal(root, [data])
  const coachStories = useMemo(() => (data?.stories || []).filter(({ text, a }) => /coach|manager|press conference/i.test(`${text} ${a.headline || ''}`)).slice(0, 3), [data])
  const playerStories = (data?.stories || []).filter(({ text }) => /player|striker|captain|scorer|injur|return|goal/i.test(text)).slice(0, 4)
  const feedStories = feedLeague === 'all' ? data?.stories || [] : data?.feeds.find(feed => feed.league.code === feedLeague)?.stories || []
  const storyCard = ({ a, text, i }, label) => {
    const url = a.links?.web?.href || a.link?.href || a.href
    return <article key={`${label}-${a.id || i}`} data-reveal className="relative bg-raise p-4 sm:p-6 flex flex-col min-h-44 sm:min-h-48">
      <p className="text-chalk uppercase tracking-[.18em] text-xs">{label}</p>
      <h3 className="h-display text-2xl sm:text-3xl mt-4">{a.headline || a.title || text}</h3>
      {a.description && <p className="text-mute mt-3 leading-relaxed">{a.description}</p>}
      <div className="mt-auto pt-5 flex justify-between gap-3 text-xs text-mute"><span>{a.byline || 'Touchline desk'}</span><span>{fmtDate(a.published || a.date)}</span></div>
      {url && <a href={url} target="_blank" rel="noreferrer" className="absolute inset-0" aria-label={`Read: ${a.headline || a.title}`} />}
    </article>
  }
  return <div ref={root}>
    <p data-reveal className="text-chalk uppercase tracking-[.22em] text-xs mb-4">The football briefing</p>
    <Title>On the <span className="text-chalk">touchline</span></Title>
    <p data-reveal className="mt-4 sm:mt-5 text-mute text-base sm:text-lg max-w-2xl">Latest stories, league leaders, and upcoming matches from across Europe.</p>
    <Status loading={loading} error={error}>
      {data && <>
        <FixtureBrowser />

        <SectionHead>Football feeds</SectionHead>
        <div className="flex flex-wrap gap-2 mb-5" role="group" aria-label="Filter football news feeds">
          {[{ code: 'all', name: 'All feeds' }, ...LEAGUES].map(league => <button key={`feed-${league.code}`} type="button" onClick={() => setFeedLeague(league.code)} aria-pressed={feedLeague === league.code}
            className={`rounded-full border px-3 sm:px-4 py-2.5 text-sm transition-colors ${feedLeague === league.code ? 'border-chalk bg-chalk text-pitch' : 'border-line text-mute hover:border-chalk hover:text-ink'}`}>{league.name}</button>)}
        </div>
        {feedStories.length ? <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{feedStories.slice(0, 12).map(s => storyCard(s, s.league.name))}</div>
          : <p className="text-mute">No stories are available in this feed right now.</p>}

        <SectionHead>Coach news</SectionHead>
        {coachStories.length ? <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">{coachStories.map(s => storyCard(s, 'Coach update'))}</div>
          : <p className="text-mute border-l-2 border-chalk pl-4 py-2">No coach news is available in the latest league feeds.</p>}
        {playerStories.length > 0 && <><SectionHead>Player updates</SectionHead><div className="grid md:grid-cols-2 gap-3">{playerStories.slice(0, 2).map(s => storyCard(s, 'Player update'))}</div></>}

        <SectionHead>Top five in each league</SectionHead>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-x-6 lg:gap-x-8 gap-y-8 lg:gap-y-10">
          {data.tables.map(({ league, rows }) => <section key={league.code} data-reveal>
            <Link to="/leagues" className="h-display text-2xl hover:text-chalk transition-colors">{league.name} <span className="text-chalk">↗</span></Link>
            <ol className="mt-3">
              {rows.map(({ e }, i) => <li key={e.team.id} className="border-t border-line flex items-center gap-3 py-2.5">
                <span className="num text-mute w-5">{value(e, 'rank') === '–' ? i + 1 : value(e, 'rank')}</span>
                <Badge src={e.team.logos?.[0]?.href || e.team.logo} name={e.team.displayName} size={24} />
                <Link to={`/team/${league.code}/${e.team.id}`} className="truncate hover:text-chalk">{e.team.shortDisplayName || e.team.displayName}</Link>
                <span className="ml-auto num text-chalk font-semibold">{value(e, 'points')} <span className="text-mute text-xs">pts</span></span>
              </li>)}
              {!rows.length && <li className="border-t border-line py-3 text-mute">Standings unavailable.</li>}
            </ol>
          </section>)}
        </div>

        <SectionHead>Champions League</SectionHead>
        <div className="bg-raise p-4 sm:p-6 lg:p-7 grid md:grid-cols-[1fr_2fr] gap-5 items-start" data-reveal>
          <div><p className="text-chalk uppercase tracking-[.18em] text-xs">Europe’s biggest nights</p><h3 className="h-display text-4xl mt-3">The road to the final</h3>
            <p className="text-mute mt-3">Upcoming fixtures grouped by the days the Champions League plays.</p>
            {data.stories.find(x => x.a.league?.abbreviation === 'UEFA Champions League') && <p className="mt-4 text-sm text-mute">{data.stories.find(x => x.a.league?.abbreviation === 'UEFA Champions League').text}</p>}</div>
          <ChampionsMatchdays />
        </div>

        {data.recent.length > 0 && <><SectionHead>Latest results</SectionHead><ul>{data.recent.map(({ m, league }) => <MatchRow key={`${league.code}-${m.id}`} m={m} league={league.code} />)}</ul></>}
      </>}
    </Status>
  </div>
}
