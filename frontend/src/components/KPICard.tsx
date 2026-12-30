import type { LucideIcon } from 'lucide-react'

interface KPICardProps {
  title: string
  value: string | number
  description: string
  icon: LucideIcon
  color: string
}

export default function KPICard({
  title,
  value,
  description,
  icon: Icon,
  color,
}: KPICardProps) {

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">

      <div className="flex items-center justify-between">

        <p className="text-sm font-medium text-slate-500">
          {title}
        </p>

        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={22} />
        </div>

      </div>

      <h2 className="mt-4 text-3xl font-bold text-slate-900">
        {value}
      </h2>

      <p className="mt-2 text-xs text-slate-500">
        {description}
      </p>

    </div>
  )
}