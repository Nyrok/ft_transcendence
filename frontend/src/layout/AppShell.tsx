import type { ReactNode } from 'react'
import { FriendsProvider } from '../friends/FriendsProvider'
import { LegalLinks } from './LegalLinks'
import { Sidebar } from './Sidebar'

export function AppShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <FriendsProvider>
      <div className="min-h-dvh md:grid md:grid-cols-[14rem_minmax(0,1fr)]">
        <Sidebar />
        <main className={wide ? 'min-w-0 max-md:pb-20' : 'mx-auto w-full max-w-3xl px-5 py-8 max-md:pb-24'}>
          {children}
          <LegalLinks className={`md:hidden ${wide ? 'px-3 py-4' : 'mt-8'}`} />
        </main>
      </div>
    </FriendsProvider>
  )
}
