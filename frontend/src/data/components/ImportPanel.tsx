import { useRef, useState, type ChangeEvent } from 'react'
import { AlertCircle, CheckCircle2, FileUp, Sparkles, Upload } from 'lucide-react'
import { btn } from '../../ui/button'
import { Segmented } from '../../ui/Segmented'
import { Spinner } from '../../ui/Spinner'
import { importGames, sampleImportPayload, type ExportFormat, type ImportSummary } from '../services/dataService'

const ACCEPT = '.json,.csv,.xml,application/json,text/csv,application/xml,text/xml'

function detectFormatFromName(filename: string): ExportFormat | null {
  const lower = filename.toLowerCase()
  if (lower.endsWith('.json')) return 'json'
  if (lower.endsWith('.csv')) return 'csv'
  if (lower.endsWith('.xml')) return 'xml'
  return null
}

export function ImportPanel({ onImported }: { onImported: () => void }) {
  const [format, setFormat] = useState<ExportFormat>('json')
  const [content, setContent] = useState('')
  const [skipInvalid, setSkipInvalid] = useState(false)
  const [busy, setBusy] = useState<'dry' | 'import' | null>(null)
  const [error, setError] = useState('')
  const [summary, setSummary] = useState<ImportSummary | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      setError('Le fichier dépasse la limite de 2 Mo.')
      return
    }
    const detected = detectFormatFromName(file.name)
    if (detected) setFormat(detected)
    const text = await file.text()
    setContent(text)
    setError('')
    setSummary(null)
  }

  function loadSample() {
    setContent(sampleImportPayload(format))
    setError('')
    setSummary(null)
  }

  async function run(dryRun: boolean) {
    if (!content.trim()) {
      setError('Ajoutez un fichier ou collez des données avant de continuer.')
      return
    }
    setBusy(dryRun ? 'dry' : 'import')
    setError('')
    try {
      const result = await importGames({ format, content, dryRun, skipInvalid })
      setSummary(result)
      if (!dryRun && result.importedCount > 0) onImported()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur lors de l’import')
    } finally {
      setBusy(null)
    }
  }

  return (
    <section className="rounded-md border border-line bg-panel p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-semibold">
            <Upload className="size-4 text-accent" />
            Importer des parties avec validation
          </h2>
          <p className="mt-1 text-xs text-mute">
            Validation stricte côté serveur : format, cadences, résultats, motifs, dates et légalité des coups SAN (chess.js).
          </p>
        </div>
        <div className="w-56">
          <Segmented<ExportFormat>
            label="Format d'import"
            value={format}
            onChange={(next) => {
              setFormat(next)
              setSummary(null)
              setError('')
            }}
            options={[
              { id: 'json', label: 'JSON' },
              { id: 'csv', label: 'CSV' },
              { id: 'xml', label: 'XML' },
            ]}
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <input ref={fileRef} type="file" accept={ACCEPT} onChange={onFile} hidden />
        <button type="button" onClick={() => fileRef.current?.click()} className={btn('secondary')}>
          <FileUp />
          Choisir un fichier
        </button>
        <button type="button" onClick={loadSample} className={btn('ghost')}>
          <Sparkles />
          Charger un exemple ({format.toUpperCase()})
        </button>
        <label className="ml-auto flex cursor-pointer items-center gap-2 text-xs text-mute">
          <input
            type="checkbox"
            checked={skipInvalid}
            onChange={(e) => setSkipInvalid(e.target.checked)}
            className="size-4 accent-accent"
          />
          Ignorer les lignes invalides
        </label>
      </div>

      <div className="mt-3">
        <label htmlFor="import-content" className="sr-only">
          Contenu à importer ({format.toUpperCase()})
        </label>
        <textarea
          id="import-content"
          rows={7}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={`Collez vos données ${format.toUpperCase()} ici ou chargez un fichier…`}
          className="w-full rounded border border-line bg-ink p-3 font-mono text-xs text-paper placeholder:text-mute/60 focus:border-accent focus:outline-none"
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => run(true)} disabled={busy !== null || !content.trim()} className={btn('secondary')}>
          {busy === 'dry' ? <Spinner /> : <CheckCircle2 />}
          Valider (aperçu)
        </button>
        <button type="button" onClick={() => run(false)} disabled={busy !== null || !content.trim()} className={btn('primary')}>
          {busy === 'import' ? <Spinner /> : <Upload />}
          Importer
        </button>
        {error && (
          <p role="alert" className="flex items-center gap-1.5 text-xs text-danger">
            <AlertCircle className="size-3.5 shrink-0" />
            {error}
          </p>
        )}
      </div>

      {summary && (
        <div className="mt-4 rounded border border-line bg-ink/70 p-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold text-paper">
              {summary.dryRun ? 'Aperçu de validation' : summary.importedCount > 0 ? 'Import terminé' : 'Import annulé (erreurs détectées)'}
            </span>
            <span className="text-mute">{summary.totalRows} lignes analysées</span>
            <span className="text-ok">{summary.validCount} valides</span>
            {summary.importedCount > 0 && <span className="font-semibold text-accent">{summary.importedCount} importées</span>}
            {summary.errors.length > 0 && <span className="text-danger">{summary.errors.length} erreur(s)</span>}
          </div>

          {summary.errors.length > 0 && (
            <ul className="mt-2.5 max-h-40 divide-y divide-line overflow-y-auto rounded border border-danger/30 bg-danger/5">
              {summary.errors.map((err, idx) => (
                <li key={idx} className="flex items-center gap-2 px-2.5 py-1.5 text-danger">
                  <span className="shrink-0 font-mono font-semibold">Ligne {err.row}</span>
                  <span className="rounded bg-danger/15 px-1.5 py-0.5 font-mono text-[10px]">{err.field}</span>
                  <span className="text-paper/90">{err.message}</span>
                </li>
              ))}
            </ul>
          )}

          {summary.dryRun && summary.preview.length > 0 && (
            <p className="mt-2 text-mute">
              Aperçu prêt : {summary.preview.map((p) => `${p.opponent} (${p.cadence}, ${p.result})`).slice(0, 4).join(' · ')}
              {summary.validCount > 4 ? ` · +${summary.validCount - 4} autres` : ''}
            </p>
          )}
        </div>
      )}
    </section>
  )
}
