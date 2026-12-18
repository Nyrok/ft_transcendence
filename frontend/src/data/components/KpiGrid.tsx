import { gold } from '../../ui/Elo'
import type { AnalyticsReport } from '../services/dataService'

const streakLabel = { win: 'V', loss: 'D', draw: 'N', none: '—' } as const
const streakColor = { win: 'text-ok', loss: 'text-danger', draw: 'text-mute', none: 'text-mute' } as const

export function KpiGrid({ report }: { report: AnalyticsReport }) {
  const { kpis, scope } = report
  const cards =
    scope === 'platform'
      ? [
          { label: 'Parties filtrées', value: String(kpis.totalGames), sub: `${kpis.wins}B · ${kpis.draws}N · ${kpis.losses}No`, accent: false },
          { label: 'Joueurs actifs', value: String(kpis.activeUsers ?? 0), sub: `${report.live.onlinePlayers} en ligne`, accent: false },
          { label: 'ELO moyen', value: String(kpis.currentElo), sub: `Max ${kpis.bestElo}`, accent: true },
          { label: 'Tournois', value: String(kpis.tournamentsCount ?? 0), sub: `${report.live.activeGames} parties en cours`, accent: false },
          { label: 'Coups / partie', value: String(kpis.avgMoves), sub: 'Demi-coups moyens', accent: false },
          { label: 'Victoires Blancs', value: `${kpis.winRate} %`, sub: 'Sur la période', accent: false },
        ]
      : [
          { label: 'ELO actuel', value: String(kpis.currentElo), sub: `Meilleur : ${kpis.bestElo}`, accent: true },
          { label: 'Parties', value: String(kpis.totalGames), sub: `${kpis.rankedCount} class. · ${kpis.aiCount} IA · ${kpis.importedCount} imp.`, accent: false },
          { label: 'Taux de victoire', value: `${kpis.winRate} %`, sub: `${kpis.wins}V · ${kpis.draws}N · ${kpis.losses}D`, accent: false },
          {
            label: 'Bilan ELO',
            value: kpis.netDelta > 0 ? `+${kpis.netDelta}` : String(kpis.netDelta),
            sub: 'Sur la sélection',
            accent: false,
            tone: kpis.netDelta > 0 ? 'text-ok' : kpis.netDelta < 0 ? 'text-danger' : '',
          },
          { label: 'Coups / partie', value: String(kpis.avgMoves), sub: 'Demi-coups moyens', accent: false },
          {
            label: 'Série en cours',
            value: kpis.currentStreak.count > 0 ? `${kpis.currentStreak.count}${streakLabel[kpis.currentStreak.type]}` : '—',
            sub: `Record : ${kpis.bestWinStreak} V`,
            accent: false,
            tone: streakColor[kpis.currentStreak.type],
          },
        ]

  return (
    <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {cards.map((card) => (
        <div key={card.label} className="rounded-md border border-line bg-panel px-4 py-3.5">
          <dt className="text-xs text-mute">{card.label}</dt>
          <dd className={`mt-1 text-2xl font-extrabold leading-tight tracking-tight ${card.accent ? `inline-block ${gold}` : card.tone ?? 'text-paper'}`}>
            {card.value}
          </dd>
          <p className="mt-1 truncate text-[11px] text-mute">{card.sub}</p>
        </div>
      ))}
    </dl>
  )
}
