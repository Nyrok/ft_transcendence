import { useParams } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'
import { usePolled } from '../../api/usePolled'
import { AppShell } from '../../layout/AppShell'
import { PageTitle } from '../../layout/PageTitle'
import { Loading } from '../../ui/Spinner'
import { ConversationList } from '../components/ConversationList'
import { NewConversationForm } from '../components/NewConversationForm'
import { ThreadPanel } from '../components/ThreadPanel'
import { conversationsPath, type Conversation } from '../services/chatService'

// List on the left, open conversation on the right. On phones, one or the other.
export function ChatPage() {
  const { pseudo } = useParams()
  const [conversations] = usePolled<Conversation[]>(conversationsPath)

  return (
    <AppShell>
      <PageTitle title="Messages" />
      <div className="mt-6 grid gap-4 md:h-[calc(100dvh-12rem)] md:min-h-96 md:grid-cols-[15rem_minmax(0,1fr)]">
        <aside className={`min-h-0 overflow-y-auto ${pseudo ? 'max-md:hidden' : ''}`} aria-label="Conversations">
          <NewConversationForm />
          {conversations === undefined ? <Loading /> : <ConversationList conversations={conversations ?? []} />}
        </aside>
        <section className={`min-h-0 rounded-md border border-line bg-panel ${pseudo ? 'max-md:h-[calc(100dvh-14rem)]' : 'max-md:hidden'}`}>
          {pseudo ? (
            <ThreadPanel key={pseudo} pseudo={pseudo} />
          ) : (
            <p className="grid h-full place-items-center p-6 text-center text-mute">
              <span>
                <MessageCircle className="mx-auto mb-2 size-6" />
                Choisissez une conversation ou écrivez à un joueur.
              </span>
            </p>
          )}
        </section>
      </div>
    </AppShell>
  )
}
