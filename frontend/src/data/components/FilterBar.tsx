import { Calendar, Download, RotateCcw, Search } from 'lucide-react'
import { cadences, type CadenceId } from '../../game/cadences'
import { btn } from '../../ui/button'
import { Segmented } from '../../ui/Segmented'
import { Spinner } from '../../ui/Spinner'
import {
  defaultFilters,
  type AnalyticsFilters,
  type AnalyticsScope,
  type AnalyticsSource,
  type GameOutcome,
  type PieceColor,
  type ReportFormat,
} from '../services/dataService'

const selectClass =
  'h-9 rounded border border-line bg-panel px-2.5 text-xs text-paper focus:border-accent focus:outline-none'

function isoDaysAgo(days: number) {
  const date = new Date()
  date.setUTCDate(date.getUTCDate() - days)
  return date.toISOString().slice(0, 10)
}

function todayIso() {
  return new Date().toISOString().slice(0, 10)
}

const PRESETS = [
  { id: '7d', label: '7 j', days: 7 },
  { id: '30d', label: '30 j', days: 30 },
  { id: '90d', label: '90 j', days: 90 },
  { id: 'all', label: 'Tout', days: 0 },
] as const

export function FilterBar({
  filters,
  onChange,
  onExport,
  exporting,
}: {
  filters: AnalyticsFilters
  onChange: (next: AnalyticsFilters) => void
  onExport: (format: ReportFormat) => void
  exporting: ReportFormat | null
}) {
  const patch = (partial: Partial<AnalyticsFilters>) => onChange({ ...filters, ...partial })

  const activePreset = !filters.from && !filters.to ? 'all' : PRESETS.find((p) => p.days > 0 && filters.from === isoDaysAgo(p.days) && filters.to === todayIso())?.id

  const hasCustomFilter = Boolean(
    filters.from || filters.to || filters.cadence || filters.result || filters.color || filters.opponent || filters.tag || filters.source !== 'all',
  )

  return (
    <section aria-label="Filtres et export du tableau de bord" className="mt-5 grid min-w-0 grid-cols-1 gap-3 rounded-md border border-line bg-panel p-4">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-3">
          <div className="w-60 max-w-full">
            <Segmented<AnalyticsScope>
              label="Portée des statistiques"
              value={filters.scope}
              onChange={(scope) => patch({ scope, source: scope === 'platform' ? 'ranked' : filters.source, color: scope === 'platform' ? '' : filters.color })}
              options={[
                { id: 'personal', label: 'Mes stats' },
                { id: 'platform', label: 'Plateforme' },
              ]}
            />
          </div>

          {filters.scope === 'personal' && (
            <div className="w-80 max-w-full overflow-x-auto">
              <Segmented<AnalyticsSource>
                label="Source des parties"
                value={filters.source}
                onChange={(source) => patch({ source })}
                options={[
                  { id: 'all', label: 'Toutes' },
                  { id: 'ranked', label: 'Classées' },
                  { id: 'ai', label: 'IA' },
                  { id: 'imported', label: 'Importées' },
                ]}
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['pdf', 'csv', 'json', 'xml'] as const).map((format) => (
            <button
              key={format}
              type="button"
              onClick={() => onExport(format)}
              disabled={exporting !== null}
              className={`${btn(format === 'pdf' ? 'primary' : 'secondary')} h-8 px-2.5 text-xs uppercase`}
            >
              {exporting === format ? <Spinner /> : <Download />}
              {format}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
        <div className="flex items-center gap-1">
          <Calendar className="size-3.5 text-mute" />
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => patch(preset.days === 0 ? { from: '', to: '' } : { from: isoDaysAgo(preset.days), to: todayIso() })}
              className={`h-8 rounded px-2.5 text-xs font-medium transition ${
                activePreset === preset.id ? 'bg-raised text-accent' : 'text-mute hover:bg-raised hover:text-paper'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <label className="sr-only" htmlFor="filter-from">
            Date de début
          </label>
          <input
            id="filter-from"
            type="date"
            value={filters.from}
            max={filters.to || undefined}
            onChange={(e) => patch({ from: e.target.value })}
            className={selectClass}
            aria-label="Date de début"
          />
          <span className="text-xs text-mute">→</span>
          <label className="sr-only" htmlFor="filter-to">
            Date de fin
          </label>
          <input
            id="filter-to"
            type="date"
            value={filters.to}
            min={filters.from || undefined}
            onChange={(e) => patch({ to: e.target.value })}
            className={selectClass}
            aria-label="Date de fin"
          />
        </div>

        <select
          aria-label="Filtrer par cadence"
          value={filters.cadence}
          onChange={(e) => patch({ cadence: e.target.value as '' | CadenceId })}
          className={selectClass}
        >
          <option value="">Toutes cadences</option>
          {cadences.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrer par résultat"
          value={filters.result}
          onChange={(e) => patch({ result: e.target.value as '' | GameOutcome })}
          className={selectClass}
        >
          <option value="">Tous résultats</option>
          <option value="win">{filters.scope === 'platform' ? 'Victoire Blancs' : 'Victoires'}</option>
          <option value="draw">Nulles</option>
          <option value="loss">{filters.scope === 'platform' ? 'Victoire Noirs' : 'Défaites'}</option>
        </select>

        {filters.scope === 'personal' && (
          <select
            aria-label="Filtrer par couleur"
            value={filters.color}
            onChange={(e) => patch({ color: e.target.value as '' | PieceColor })}
            className={selectClass}
          >
            <option value="">Toutes couleurs</option>
            <option value="w">Blancs</option>
            <option value="b">Noirs</option>
          </select>
        )}

        <div className="relative min-w-40 flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-mute" />
          <input
            type="search"
            value={filters.opponent}
            onChange={(e) => patch({ opponent: e.target.value })}
            placeholder={filters.scope === 'platform' ? 'Rechercher un joueur…' : 'Filtrer par adversaire…'}
            aria-label="Rechercher un adversaire"
            className={`${selectClass} w-full pl-8`}
          />
        </div>

        {hasCustomFilter && (
          <button
            type="button"
            onClick={() => onChange({ ...defaultFilters, scope: filters.scope, source: filters.scope === 'platform' ? 'ranked' : 'all' })}
            className={`${btn('ghost')} h-9 px-2.5 text-xs`}
          >
            <RotateCcw />
            Réinitialiser
          </button>
        )}
      </div>
    </section>
  )
}
