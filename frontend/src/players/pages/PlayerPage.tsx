import { useCallback, useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { AppShell } from '../../layout/AppShell'
import { Achievements } from '../../profile/Achievements'
import { Figures } from '../../profile/Figures'
import { GameHistory } from '../../profile/GameHistory'
import { Progression } from '../../profile/Progression'
import { Loading } from '../../ui/Spinner'
import { PlayerActions } from '../components/PlayerActions'
import { PlayerHeader } from '../components/PlayerHeader'
import { getPlayer, type PlayerProfile } from '../services/playerService'

// Another player's public profile. Your own leads to /profil.
export function PlayerPage() {
  const { pseudo = '' } = useParams()
  const [player, setPlayer] = useState<PlayerProfile | null>()
  const [error, setError] = useState('')

  const load = useCallback(
    () =>
      getPlayer(pseudo).then(setPlayer, (e: Error) => {
        setError(e.message)
        setPlayer(null)
      }),
    [pseudo],
  )
  useEffect(() => {
    setPlayer(undefined)
    void load()
  }, [load])

  if (player?.friendship === null) return <Navigate to="/profil" replace />
  return (
    <AppShell>
      {player === undefined && <Loading />}
      {player === null && <p className="py-6 text-mute">{error}</p>}
      {player && (
        <>
          <PlayerHeader player={player} />
          <PlayerActions pseudo={player.pseudo} friendship={player.friendship!} onChange={load} />
          <Figures elo={player.elo} stats={player.stats} />
          <Progression {...player.progression} />
          <Achievements achievements={player.achievements} />
          <GameHistory games={player.history} empty={`${player.pseudo} n’a pas encore joué de partie classée.`} />
        </>
      )}
    </AppShell>
  )
}
