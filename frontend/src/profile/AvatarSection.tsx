import { useRef, type ChangeEvent } from 'react'
import { ImageUp, Trash2 } from 'lucide-react'
import type { User } from '../auth/user'
import { Avatar } from '../ui/Avatar'
import { btn } from '../ui/button'
import { Spinner } from '../ui/Spinner'
import { Status } from '../ui/Status'
import { AVATAR_TYPES, avatarError } from './avatarRules'
import { removeAvatar, uploadAvatar } from './profileApi'
import { Section } from './Section'
import { useProfileAction } from './useProfileAction'

export function AvatarSection({ user }: { user: User }) {
  const input = useRef<HTMLInputElement>(null)
  const { pending, error, done, setError, run } = useProfileAction()

  function pick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // lets the same file be picked again after an error
    if (!file) return
    const invalid = avatarError(file)
    if (invalid) return setError(invalid)
    run(() => uploadAvatar(file), 'Nouvel avatar enregistré.')
  }

  return (
    <Section title="Avatar" text="PNG, JPEG ou WebP, 2 Mo max.">
      <div className="flex items-center gap-4">
        <Avatar name={user.pseudo} src={user.avatar} size="lg" />
        <div className="flex flex-wrap gap-2">
          <input ref={input} type="file" accept={AVATAR_TYPES.join(',')} onChange={pick} className="sr-only" />
          <button className={btn('secondary')} disabled={pending} onClick={() => input.current?.click()}>
            {pending ? <Spinner /> : <ImageUp />}
            {user.avatar ? 'Changer d’image' : 'Choisir une image'}
          </button>
          {user.avatar && (
            <button className={btn('ghost')} disabled={pending} onClick={() => run(removeAvatar, 'Avatar par défaut rétabli.')}>
              <Trash2 />
              Retirer l’image
            </button>
          )}
        </div>
      </div>
      <Status error={error} done={done} />
    </Section>
  )
}
