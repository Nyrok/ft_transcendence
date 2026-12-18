import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, Download } from 'lucide-react'
import { downloadDataExport, type ExportFormat } from '../data/services/dataService'
import { btn } from '../ui/button'
import { Spinner } from '../ui/Spinner'
import { Status } from '../ui/Status'
import { Section } from './Section'

export function DataSection() {
  const [busy, setBusy] = useState<ExportFormat | null>(null)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState('')

  async function run(format: ExportFormat) {
    setBusy(format)
    setError('')
    setSaved('')
    try {
      await downloadDataExport({ format, dataset: 'account' })
      setSaved(`Export ${format.toUpperCase()} téléchargé.`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur lors de l’export')
    } finally {
      setBusy(null)
    }
  }

  return (
    <Section title="Mes données" text="Exportez votre profil, vos statistiques et toutes vos parties dans un format lisible, ou ouvrez le tableau de bord analytique.">
      <div className="flex flex-wrap gap-2">
        {(['json', 'csv', 'xml'] as const).map((format) => (
          <button key={format} type="button" onClick={() => run(format)} disabled={busy !== null} className={`${btn('secondary')} uppercase`}>
            {busy === format ? <Spinner /> : <Download />}
            {format}
          </button>
        ))}
        <Link to="/statistiques" className={btn('ghost')}>
          <BarChart3 />
          Tableau de bord
        </Link>
      </div>
      <Status error={error} done={saved} />
    </Section>
  )
}
