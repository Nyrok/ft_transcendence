import { AppShell } from '../layout/AppShell'
import { PageTitle } from '../layout/PageTitle'
import { legalPages } from './content'

export function LegalPage({ page }: { page: keyof typeof legalPages }) {
  const { title, updated, sections } = legalPages[page]
  return (
    <AppShell>
      <PageTitle title={title}>Dernière mise à jour : {updated}</PageTitle>
      {sections.map(([heading, text]) => (
        <section key={heading} className="border-b border-line py-5">
          <h2 className="font-semibold">{heading}</h2>
          <p className="mt-1.5 leading-relaxed text-mute">{text}</p>
        </section>
      ))}
    </AppShell>
  )
}
