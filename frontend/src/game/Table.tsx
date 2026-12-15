import type { ReactNode } from 'react'

type Props = { board: ReactNode; panel: ReactNode; corner?: ReactNode }

// The board is as large as the viewport height allows: seats and status take ~9rem.
export function Table({ board, panel, corner }: Props) {
  return (
    <div className="relative lg:grid lg:h-dvh lg:grid-cols-[minmax(0,1fr)_21rem]">
      {corner && <div className="absolute left-3 top-3 max-lg:hidden">{corner}</div>}
      <div className="mx-auto w-full max-w-[min(100%,calc(100dvh-9rem))] px-3 py-2 lg:self-center">{board}</div>
      <aside className="flex min-h-0 flex-col border-line bg-panel max-lg:border-t lg:border-l">{panel}</aside>
    </div>
  )
}
