import { useEffect, useState } from 'react'
import { ClipboardList, ListOrdered, MessageSquare } from 'lucide-react'
import { Board } from '../board/Board'
import { CoachFeed } from '../coach/CoachFeed'
import { OPENING_LINE } from '../coach/comment'
import { remarksUpTo } from '../coach/remarks'
import { AppShell } from '../layout/AppShell'
import { EvalBar } from '../review/EvalBar'
import { useReviews } from '../review/useReviews'
import { Spinner } from '../ui/Spinner'
import { Tabs } from '../ui/Tabs'
import { ChatPanel } from './ChatPanel'
import { clockText } from './clockText'
import { ConfirmDialog } from './ConfirmDialog'
import { Connection } from './Connection'
import { DrawOffer } from './DrawOffer'
import { GameActions } from './GameActions'
import { MoveList } from './MoveList'
import { MoveNav } from './MoveNav'
import { Seat } from './Seat'
import { otherColor, type Session } from './session'
import { StatusLine } from './StatusLine'
import { Summary } from './Summary'
import { Table } from './Table'
import { useArrowKeys } from './useArrowKeys'
import { useHistoryView } from './useHistoryView'

type Tab = 'partie' | 'chat' | 'bilan'
const LOW_TIME = 20

export function GameScreen({ session }: { session: Session }) {
  const { game, me, mode, end, clock, opponent, player, searching } = session
  const coached = mode === 'ia'
  const history = game.history({ verbose: true })
  const { shown, ply, live, lastMove, goTo } = useHistoryView(game, history)
  useArrowKeys(() => goTo(ply - 1), () => goTo(ply + 1))
  // Online, moves are only rated once the game is over: rating them live would be outside help.
  const reviewing = mode !== 'online' || !!end
  const reviews = useReviews(game, history.length, reviewing)
  const [tab, setTab] = useState<Tab>('partie')
  const [dialog, setDialog] = useState<'resign' | 'draw' | null>(null)

  useEffect(() => {
    if (!end) return
    setDialog(null)
    setTab('bilan')
  }, [end])

  const allRemarks = coached ? remarksUpTo(history, reviews, me, history.length) : []
  const remarks = allRemarks.filter((remark) => remark.ply <= ply)
  const evaluation = reviews[Math.min(ply, reviews.length) - 1]?.eval ?? 0
  const higherRated = opponent.elo !== null && player.elo !== null && opponent.elo !== player.elo ? (opponent.elo > player.elo ? opponent : player) : null
  const playable = mode === 'watch' || end || !live || searching ? null : me

  const seat = (info: typeof opponent, color: typeof me) => (
    <Seat
      {...info}
      crown={mode === 'online' && info === higherRated}
      waiting={searching && info === opponent}
      says={coached && info === opponent ? (remarks.at(-1)?.text ?? OPENING_LINE) : undefined}
      clock={clockText(clock[color])}
      running={game.turn() === color && !end && history.length > 0}
      low={clock[color] < LOW_TIME}
    />
  )

  const tabs = [
    ...(end ? [{ id: 'bilan' as const, label: 'Bilan', icon: ClipboardList }] : []),
    { id: 'partie' as const, label: 'Partie', icon: ListOrdered },
    ...(coached ? [] : [{ id: 'chat' as const, label: 'Discussion', icon: MessageSquare }]),
  ]
  const emptyList = searching ? (
    <>
      <Spinner />
      {session.match || session.challenge ? 'En attente de votre adversaire…' : `Recherche d’un adversaire en ${session.cadence.name}…`}
    </>
  ) : (
    'Aucun coup pour l’instant.'
  )

  return (
    <AppShell wide>
      <Table
        corner={<Connection ping={session.ping} offline={!session.connected} />}
        board={
          <>
            {seat(opponent, otherColor(me))}
            <div className="flex gap-1.5">
              {reviewing && <EvalBar cp={evaluation} delivered={shown.isCheckmate()} flipped={me === 'b'} />}
              <div className="min-w-0 flex-1">
                <Board game={shown} orientation={me} playable={playable} lastMove={lastMove} mark={reviews[ply - 1]?.rating} flagged={live ? end?.flagged : null} onMove={(from, to, promotion) => session.play({ from, to, promotion })} />
              </div>
            </div>
            {seat(player, me)}
            <StatusLine session={session} />
            <DrawOffer session={session} />
          </>
        }
        panel={
          <>
            <Tabs tabs={tabs} value={tab} onChange={setTab} />
            {tab === 'partie' && (
              <>
                <MoveList history={history} reviews={reviews} ply={ply} live={live} onGoTo={goTo} empty={emptyList} />
                <MoveNav ply={ply} last={history.length} onGoTo={goTo} />
                {coached && <CoachFeed remarks={remarks} onGoTo={goTo} />}
                <GameActions session={session} onResign={() => setDialog('resign')} onOfferDraw={() => setDialog('draw')} />
              </>
            )}
            {tab === 'chat' && <ChatPanel lines={session.chat} onSend={session.sendChat} readOnly={mode === 'watch'} />}
            {tab === 'bilan' && end && <Summary session={session} end={end} history={history} reviews={reviews} remarks={allRemarks} onGoTo={goTo} />}
          </>
        }
      />
      <ConfirmDialog
        open={dialog === 'resign'}
        title="Abandonner la partie ?"
        text="La partie s’arrête et la victoire revient à votre adversaire."
        confirm="Abandonner"
        onConfirm={session.resign}
        onClose={() => setDialog(null)}
      />
      <ConfirmDialog
        open={dialog === 'draw'}
        title="Proposer la nulle ?"
        text={`${opponent.name} pourra l’accepter ou continuer à jouer.`}
        confirm="Proposer"
        onConfirm={session.offerDraw}
        onClose={() => setDialog(null)}
      />
    </AppShell>
  )
}
