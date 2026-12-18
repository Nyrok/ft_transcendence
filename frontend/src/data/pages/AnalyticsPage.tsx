import { useCallback, useEffect, useRef, useState } from 'react'
import { BarChart3, Database, Radio, RefreshCw } from 'lucide-react'
import { AppShell } from '../../layout/AppShell'
import { PageTitle } from '../../layout/PageTitle'
import { btn } from '../../ui/button'
import { Loading } from '../../ui/Spinner'
import { Tabs } from '../../ui/Tabs'
import { ActivityBarChart } from '../components/ActivityBarChart'
import { BreakdownCharts } from '../components/BreakdownCharts'
import { BulkTable } from '../components/BulkTable'
import { EloLineChart } from '../components/EloLineChart'
import { ExportPanel } from '../components/ExportPanel'
import { FilterBar } from '../components/FilterBar'
import { ImportPanel } from '../components/ImportPanel'
import { KpiGrid } from '../components/KpiGrid'
import { OutcomeDonutChart } from '../components/OutcomeDonutChart'
import { RecentGamesTable } from '../components/RecentGamesTable'
import {
  defaultFilters,
  downloadAnalyticsReport,
  fetchAnalytics,
  subscribeAnalyticsStream,
  type AnalyticsFilters,
  type AnalyticsReport,
  type ReportFormat,
} from '../services/dataService'

type TabId = 'dashboard' | 'data'

const TABS = [
  { id: 'dashboard' as const, label: 'Tableau de bord', icon: BarChart3 },
  { id: 'data' as const, label: 'Import / Export & Lots', icon: Database },
]

export function AnalyticsPage() {
  const [tab, setTab] = useState<TabId>('dashboard')
  const [filters, setFilters] = useState<AnalyticsFilters>(defaultFilters)
  const [report, setReport] = useState<AnalyticsReport | null | undefined>(undefined)
  const [error, setError] = useState('')
  const [liveConnected, setLiveConnected] = useState(false)
  const [exporting, setExporting] = useState<ReportFormat | null>(null)
  const [dataRevision, setDataRevision] = useState(0)

  const loadReport = useCallback(() => {
    fetchAnalytics(filters).then(
      (res) => {
        setReport(res)
        setError('')
      },
      (e: Error) => {
        setError(e.message)
        setReport((prev) => prev ?? null)
      },
    )
  }, [filters])

  useEffect(() => {
    loadReport()
  }, [loadReport, dataRevision])

  const loadRef = useRef(loadReport)
  loadRef.current = loadReport

  // Real-time SSE updates + gentle periodic refresh for live metrics.
  useEffect(() => {
    const unsubscribe = subscribeAnalyticsStream(
      () => {
        loadRef.current()
        setDataRevision((n) => n + 1)
      },
      setLiveConnected,
    )
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') loadRef.current()
    }, 15_000)
    return () => {
      unsubscribe()
      clearInterval(timer)
    }
  }, [])

  async function handleExport(format: ReportFormat) {
    setExporting(format)
    setError('')
    try {
      await downloadAnalyticsReport(filters, format)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur lors de l’export')
    } finally {
      setExporting(null)
    }
  }

  return (
    <AppShell wide>
      <div className="mx-auto w-full max-w-5xl px-5 py-8">
        <PageTitle title="Statistiques & Données">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium ${
                liveConnected ? 'border-ok/40 bg-ok/10 text-ok' : 'border-line bg-panel text-mute'
              }`}
            >
              <Radio className={`size-3 ${liveConnected ? 'animate-pulse' : ''}`} />
              {liveConnected ? 'Temps réel actif' : 'Synchronisation…'}
            </span>
            {report && (
              <span className="text-mute">
                {report.live.onlinePlayers} en ligne · {report.live.activeGames} en jeu
              </span>
            )}
            <button type="button" onClick={loadReport} className={`${btn('ghost')} h-8 px-2 text-xs`} title="Actualiser">
              <RefreshCw />
            </button>
          </div>
        </PageTitle>

        <div className="mt-4">
          <Tabs tabs={TABS} value={tab} onChange={setTab} />
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger">
            {error}
          </p>
        )}

        {tab === 'dashboard' ? (
          <>
            <FilterBar filters={filters} onChange={setFilters} onExport={handleExport} exporting={exporting} />
            {report === undefined ? (
              <Loading />
            ) : report === null ? (
              <p className="py-10 text-center text-mute">Impossible de charger les statistiques.</p>
            ) : (
              <>
                <KpiGrid report={report} />

                <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <EloLineChart series={report.eloSeries} scope={report.scope} />
                  <OutcomeDonutChart
                    breakdown={report.outcomeBreakdown}
                    scope={report.scope}
                    activeResult={filters.result}
                    onSelectResult={(result) => setFilters((prev) => ({ ...prev, result }))}
                  />
                </div>

                <div className="mt-4">
                  <ActivityBarChart series={report.activitySeries} scope={report.scope} />
                </div>

                <BreakdownCharts
                  report={report}
                  activeCadence={filters.cadence}
                  onSelectCadence={(cadence) => setFilters((prev) => ({ ...prev, cadence }))}
                />

                <RecentGamesTable games={report.recentGames} scope={report.scope} />
              </>
            )}
          </>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4">
            <ExportPanel />
            <ImportPanel onImported={() => setDataRevision((n) => n + 1)} />
            <BulkTable refreshKey={dataRevision} onChanged={() => setDataRevision((n) => n + 1)} />
          </div>
        )}
      </div>
    </AppShell>
  )
}
