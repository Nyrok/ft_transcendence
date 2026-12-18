import { useCallback, useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Download, Layers, Search, Tag, Trash2 } from 'lucide-react'
import { cadenceLabel, cadences } from '../../game/cadences'
import { reasonLabel, resultLabel } from '../../game/labels'
import { btn } from '../../ui/button'
import { Dialog } from '../../ui/Dialog'
import { Loading, Spinner } from '../../ui/Spinner'
import { Status } from '../../ui/Status'
import {
  bulkDeleteGames,
  bulkUpdateGames,
  downloadDataExport,
  fetchImportedGames,
  formatShortDate,
  type ExportFormat,
  type ImportedGamesPage,
} from '../services/dataService'

const selectClass = 'h-9 rounded border border-line bg-ink px-2.5 text-xs text-paper focus:border-accent focus:outline-none'
const resultTone = { win: 'text-ok', loss: 'text-danger', draw: 'text-mute' }

export function BulkTable({ refreshKey, onChanged }: { refreshKey: number; onChanged: () => void }) {
  const [data, setData] = useState<ImportedGamesPage | undefined>(undefined)
  const [search, setSearch] = useState('')
  const [cadence, setCadence] = useState('')
  const [result, setResult] = useState('')
  const [tag, setTag] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<Set<number>>(new Set())

  const [bulkCadence, setBulkCadence] = useState('')
  const [bulkAddTag, setBulkAddTag] = useState('')
  const [bulkRemoveTag, setBulkRemoveTag] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState('')

  const load = useCallback(() => {
    fetchImportedGames({ search, cadence, result, tag, page, pageSize: 20 }).then(
      (res) => {
        setData(res)
        setSelected((prev) => {
          const validIds = new Set(res.items.map((item) => item.id))
          return new Set([...prev].filter((id) => validIds.has(id)))
        })
      },
      (e: Error) => setError(e.message),
    )
  }, [search, cadence, result, tag, page])

  useEffect(() => {
    load()
  }, [load, refreshKey])

  const items = data?.items ?? []
  const allChecked = items.length > 0 && items.every((item) => selected.has(item.id))

  function toggleAll() {
    if (allChecked) setSelected(new Set())
    else setSelected(new Set(items.map((item) => item.id)))
  }

  function toggleOne(id: number) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function applyBulkUpdate() {
    const ids = [...selected]
    if (ids.length === 0) return
    if (!bulkCadence && !bulkAddTag.trim() && !bulkRemoveTag.trim()) {
      setError('Choisissez une cadence ou un tag à appliquer.')
      return
    }
    setBusy(true)
    setError('')
    setSaved('')
    try {
      const res = await bulkUpdateGames({
        ids,
        cadence: bulkCadence || undefined,
        addTag: bulkAddTag.trim() || undefined,
        removeTag: bulkRemoveTag.trim() || undefined,
      })
      setSaved(`${res.updatedCount} partie(s) mise(s) à jour.`)
      setBulkCadence('')
      setBulkAddTag('')
      setBulkRemoveTag('')
      load()
      onChanged()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur lors de la mise à jour groupée')
    } finally {
      setBusy(false)
    }
  }

  async function applyBulkDelete() {
    const ids = [...selected]
    if (ids.length === 0) return
    setBusy(true)
    setError('')
    setSaved('')
    try {
      const res = await bulkDeleteGames(ids)
      setConfirmDelete(false)
      setSelected(new Set())
      setSaved(`${res.deletedCount} partie(s) supprimée(s).`)
      load()
      onChanged()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur lors de la suppression groupée')
    } finally {
      setBusy(false)
    }
  }

  async function exportSelected(format: ExportFormat) {
    const ids = [...selected]
    if (ids.length === 0) return
    setBusy(true)
    setError('')
    try {
      await downloadDataExport({ format, dataset: 'imported', ids })
      setSaved(`${ids.length} partie(s) exportée(s) en ${format.toUpperCase()}.`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur lors de l’export')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="rounded-md border border-line bg-panel p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 font-semibold">
            <Layers className="size-4 text-accent" />
            Gestion des parties importées & opérations groupées
          </h2>
          <p className="mt-1 text-xs text-mute">
            Sélectionnez plusieurs lignes pour modifier la cadence, gérer les tags, exporter ou supprimer en lot.
          </p>
        </div>
        <span className="text-xs text-mute">{data ? `${data.total} partie(s)` : ''}</span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div className="relative min-w-44 flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-mute" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Rechercher adversaire, tag ou motif…"
            aria-label="Rechercher dans les parties importées"
            className={`${selectClass} w-full pl-8`}
          />
        </div>
        <select
          aria-label="Filtrer par cadence"
          value={cadence}
          onChange={(e) => {
            setCadence(e.target.value)
            setPage(1)
          }}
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
          value={result}
          onChange={(e) => {
            setResult(e.target.value)
            setPage(1)
          }}
          className={selectClass}
        >
          <option value="">Tous résultats</option>
          <option value="win">Victoires</option>
          <option value="draw">Nulles</option>
          <option value="loss">Défaites</option>
        </select>
        {data && data.tags.length > 0 && (
          <select
            aria-label="Filtrer par tag"
            value={tag}
            onChange={(e) => {
              setTag(e.target.value)
              setPage(1)
            }}
            className={selectClass}
          >
            <option value="">Tous tags</option>
            {data.tags.map((t) => (
              <option key={t} value={t}>
                #{t}
              </option>
            ))}
          </select>
        )}
      </div>

      {selected.size > 0 && (
        <div className="mt-3 grid gap-2 rounded border border-accent/40 bg-raised/70 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-accent">{selected.size} partie(s) sélectionnée(s)</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['json', 'csv', 'xml'] as const).map((fmt) => (
                <button key={fmt} type="button" onClick={() => exportSelected(fmt)} disabled={busy} className={`${btn('secondary')} h-7 px-2 text-[11px] uppercase`}>
                  <Download />
                  {fmt}
                </button>
              ))}
              <button type="button" onClick={() => setConfirmDelete(true)} disabled={busy} className={`${btn('danger')} h-7 px-2.5 text-[11px]`}>
                <Trash2 />
                Supprimer ({selected.size})
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-line pt-2.5">
            <select aria-label="Nouvelle cadence" value={bulkCadence} onChange={(e) => setBulkCadence(e.target.value)} className={selectClass}>
              <option value="">Changer cadence…</option>
              {cadences.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={bulkAddTag}
              onChange={(e) => setBulkAddTag(e.target.value)}
              placeholder="Ajouter un tag…"
              aria-label="Tag à ajouter"
              className={`${selectClass} w-40`}
            />
            <input
              type="text"
              value={bulkRemoveTag}
              onChange={(e) => setBulkRemoveTag(e.target.value)}
              placeholder="Retirer un tag…"
              aria-label="Tag à retirer"
              className={`${selectClass} w-40`}
            />
            <button type="button" onClick={applyBulkUpdate} disabled={busy} className={`${btn('primary')} h-9 px-3 text-xs`}>
              {busy ? <Spinner /> : <Tag />}
              Appliquer au lot
            </button>
          </div>
        </div>
      )}

      <div className="mt-2">
        <Status error={error} done={saved} />
      </div>

      {data === undefined ? (
        <Loading />
      ) : items.length === 0 ? (
        <p className="py-8 text-center text-xs text-mute">
          Aucune partie importée pour le moment. Utilisez le formulaire ci-dessus pour importer un fichier JSON, CSV ou XML.
        </p>
      ) : (
        <>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-line text-mute">
                  <th className="w-8 py-2 pr-2">
                    <input
                      type="checkbox"
                      aria-label="Tout sélectionner"
                      checked={allChecked}
                      onChange={toggleAll}
                      className="size-4 accent-accent"
                    />
                  </th>
                  <th className="py-2 pr-3 font-medium">Date</th>
                  <th className="py-2 pr-3 font-medium">Adversaire</th>
                  <th className="py-2 pr-3 font-medium">Couleur</th>
                  <th className="py-2 pr-3 font-medium">Cadence</th>
                  <th className="py-2 pr-3 font-medium">Résultat</th>
                  <th className="py-2 pr-3 font-medium">Motif</th>
                  <th className="py-2 pr-3 font-medium">Tags</th>
                  <th className="py-2 text-right font-medium">Delta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((game) => {
                  const checked = selected.has(game.id)
                  return (
                    <tr key={game.id} className={checked ? 'bg-raised/70' : 'hover:bg-raised/40'}>
                      <td className="py-2 pr-2">
                        <input
                          type="checkbox"
                          aria-label={`Sélectionner la partie contre ${game.opponent}`}
                          checked={checked}
                          onChange={() => toggleOne(game.id)}
                          className="size-4 accent-accent"
                        />
                      </td>
                      <td className="whitespace-nowrap py-2 pr-3 text-mute">{formatShortDate(game.date)}</td>
                      <td className="max-w-40 truncate py-2 pr-3 font-medium text-paper">{game.opponent}</td>
                      <td className="whitespace-nowrap py-2 pr-3 text-mute">{game.color === 'w' ? 'Blancs' : 'Noirs'}</td>
                      <td className="whitespace-nowrap py-2 pr-3 text-mute">{cadenceLabel(game.cadence)}</td>
                      <td className={`whitespace-nowrap py-2 pr-3 font-semibold ${resultTone[game.result]}`}>{resultLabel[game.result]}</td>
                      <td className="whitespace-nowrap py-2 pr-3 text-mute">{reasonLabel[game.reason] ?? game.reason}</td>
                      <td className="max-w-44 py-2 pr-3">
                        {game.tags ? (
                          <div className="flex flex-wrap gap-1">
                            {game.tags.split(',').map((t) => (
                              <span key={t} className="rounded bg-ink px-1.5 py-0.5 text-[10px] text-mute">
                                #{t.trim()}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-mute">—</span>
                        )}
                      </td>
                      <td className={`whitespace-nowrap py-2 text-right font-semibold ${game.delta > 0 ? 'text-ok' : game.delta < 0 ? 'text-danger' : 'text-mute'}`}>
                        {game.delta > 0 ? `+${game.delta}` : game.delta}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {data.totalPages > 1 && (
            <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-xs text-mute">
              <span>
                Page {data.page} / {data.totalPages}
              </span>
              <div className="flex gap-1.5">
                <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className={`${btn('secondary')} h-8 px-2.5 text-xs`}>
                  <ChevronLeft />
                  Précédent
                </button>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                  disabled={page >= data.totalPages}
                  className={`${btn('secondary')} h-8 px-2.5 text-xs`}
                >
                  Suivant
                  <ChevronRight />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      <Dialog open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Supprimer la sélection ?">
        <p>
          Vous allez supprimer <b className="text-paper">{selected.size} partie(s) importée(s)</b>. Cette action est irréversible.
        </p>
        <div className="flex gap-2">
          <button type="button" onClick={applyBulkDelete} disabled={busy} className={`${btn('danger')} flex-1`}>
            {busy ? <Spinner /> : <Trash2 />}
            Supprimer
          </button>
          <button type="button" onClick={() => setConfirmDelete(false)} className={`${btn('secondary')} flex-1`}>
            Annuler
          </button>
        </div>
      </Dialog>
    </section>
  )
}
