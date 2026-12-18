import { useState } from 'react'
import { Download, FileCode2, FileJson, FileSpreadsheet } from 'lucide-react'
import { btn } from '../../ui/button'
import { Spinner } from '../../ui/Spinner'
import { Status } from '../../ui/Status'
import { downloadDataExport, type DatasetKind, type ExportFormat } from '../services/dataService'

const DATASETS: { id: DatasetKind; label: string; desc: string }[] = [
  { id: 'all', label: 'Toutes les parties', desc: 'Classées, contre l’IA et importées' },
  { id: 'ranked', label: 'Parties classées', desc: 'Uniquement les parties jouées en ligne' },
  { id: 'ai', label: 'Parties contre l’IA', desc: 'Vos parties contre GothamChess' },
  { id: 'imported', label: 'Parties importées', desc: 'Archives gérées dans cet espace' },
  { id: 'account', label: 'Compte complet', desc: 'Profil, stats, amis, tournois et parties' },
]

const FORMATS: { id: ExportFormat; label: string; icon: typeof FileJson }[] = [
  { id: 'json', label: 'JSON', icon: FileJson },
  { id: 'csv', label: 'CSV', icon: FileSpreadsheet },
  { id: 'xml', label: 'XML', icon: FileCode2 },
]

export function ExportPanel() {
  const [dataset, setDataset] = useState<DatasetKind>('all')
  const [busy, setBusy] = useState<ExportFormat | null>(null)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState('')

  async function runExport(format: ExportFormat) {
    setBusy(format)
    setError('')
    setSaved('')
    try {
      await downloadDataExport({ format, dataset })
      setSaved(`Export ${format.toUpperCase()} téléchargé.`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur lors de l’export')
    } finally {
      setBusy(null)
    }
  }

  return (
    <section className="rounded-md border border-line bg-panel p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 font-semibold">
            <Download className="size-4 text-accent" />
            Exporter mes données
          </h2>
          <p className="mt-1 text-xs text-mute">Téléchargez vos parties ou l’ensemble de votre compte au format JSON, CSV ou XML.</p>
        </div>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {DATASETS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setDataset(item.id)}
            className={`rounded border p-3 text-left transition ${
              dataset === item.id ? 'border-accent bg-raised text-paper' : 'border-line text-mute hover:bg-raised hover:text-paper'
            }`}
          >
            <p className="font-semibold text-paper">{item.label}</p>
            <p className="mt-0.5 text-[11px] text-mute">{item.desc}</p>
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {FORMATS.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" onClick={() => runExport(id)} disabled={busy !== null} className={btn(id === 'json' ? 'primary' : 'secondary')}>
            {busy === id ? <Spinner /> : <Icon />}
            Exporter en {label}
          </button>
        ))}
        <Status error={error} done={saved} />
      </div>
    </section>
  )
}
