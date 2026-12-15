import { useAuth } from '../auth/AuthProvider'
import type { User } from '../auth/user'
import { useAction } from '../ui/useAction'

// Every profile call answers with the updated user.
export function useProfileAction() {
  const { setUser } = useAuth()
  const action = useAction()
  return { ...action, run: (call: () => Promise<User>, success: string) => action.run(async () => setUser(await call()), success) }
}
