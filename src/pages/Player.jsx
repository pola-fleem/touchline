import { useRef } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { fmtDate, img, tsdb, useAsync } from '../api.js'
import { SectionHead, Status, Title, useReveal } from '../ui.jsx'

export default function Player() {
  const { id: key } = useParams()
  const [q] = useSearchParams()
  const name = decodeURIComponent(key), team = q.get('team')
  const root = useRef(null)
  const { data, loading, error } = useAsync(async () => {
    let p
    if (/^\d+$/.test(key)) p = await tsdb.player(key)
    else {
      const found = (await tsdb.search(name)).filter(x => !x.strSport || x.strSport === 'Soccer')
      const last = name.split(' ').pop().toLowerCase()
      p = found.find(x => team && x.strTeam && (team.toLowerCase().includes(x.strTeam.toLowerCase()) || x.strTeam.toLowerCase().includes(team.toLowerCase()))) || found.find(x => x.strPlayer?.toLowerCase().includes(last)) || found[0]
    }
    return { p, honours: p ? await tsdb.honours(p.idPlayer) : [] }
  }, [key])
  useReveal(root, [data])
  const p = data?.p
  const groups = new Map()
  data?.honours.forEach(h => {
    const k = h.strHonour || h.strTrophy || h.strName
    if (k) groups.set(k, [...(groups.get(k) || []), h.strSeason].filter(Boolean))
  })
  const facts = p && [['Position', p.strPosition], ['Number', p.strNumber], ['Nationality', p.strNationality],
    ['Born', [fmtDate(p.dateBorn), p.strBirthLocation].filter(Boolean).join(' · ')], ['Height', p.strHeight], ['Weight', p.strWeight]].filter(x => x[1])
  return (
    <div ref={root}>
      <Status loading={loading} error={error}>
        {!p ? <><Title className="!text-4xl sm:!text-6xl lg:!text-7xl">{name}</Title><p className="mt-5 sm:mt-6 text-sm sm:text-base text-mute">No player profile was found.</p></> : <>
          <div className="grid sm:grid-cols-[minmax(0,280px)_1fr] lg:grid-cols-[minmax(0,320px)_1fr] gap-6 sm:gap-8 lg:gap-10 items-end">
            <div data-reveal className="bg-raise rounded-lg aspect-[4/5] overflow-hidden grid place-items-end">
              {(p.strCutout || p.strThumb) && <img src={img(p.strCutout || p.strThumb, 'medium')} alt={p.strPlayer} className="w-full h-full object-contain object-bottom" />}
            </div>
            <div>
              <Title>{p.strPlayer}</Title>
              {p.strTeam && <p data-reveal className="mt-4 text-lg text-chalk">{p.strTeam}</p>}
              <dl data-reveal className="grid grid-cols-2 gap-x-6 gap-y-5 mt-8 text-sm">
                {facts.map(([k, v]) => <div key={k}><dt className="text-mute">{k}</dt><dd className="text-lg mt-1">{v}</dd></div>)}
              </dl>
            </div>
          </div>
          {p.strDescriptionEN && <p data-reveal className="mt-12 max-w-[70ch] text-mute leading-relaxed line-clamp-[12]">{p.strDescriptionEN}</p>}
          <SectionHead>Honours</SectionHead>
          {groups.size ? (
            <ul>{[...groups].map(([n, seasons]) => (
              <li key={n} data-reveal className="border-t border-line py-3 flex gap-4 items-baseline">
                <span className="h-display text-3xl text-chalk num w-10">{seasons.length || 1}×</span><span>{n}</span>
                <span className="ml-auto text-mute text-sm text-right">{seasons.join(', ')}</span></li>))}</ul>
          ) : <p className="text-mute">No trophies listed for this player.</p>}
        </>}
      </Status>
    </div>
  )
}
