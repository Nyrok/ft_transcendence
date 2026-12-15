import type { LucideIcon } from 'lucide-react'

export const badgePlace = 'absolute -right-[12%] -top-[12%] size-[38%] drop-shadow-[0_1px_2px_rgb(0_0_0/0.5)]'

export function SquareBadge({ icon: Icon, title }: { icon: LucideIcon; title: string }) {
  return (
    <span title={title} className={`${badgePlace} grid place-items-center rounded-full bg-[#e5484d] text-white shadow-[inset_0_-2px_0_rgb(0_0_0/0.25)]`}>
      <Icon className="size-[70%]" strokeWidth={3.25} />
    </span>
  )
}
