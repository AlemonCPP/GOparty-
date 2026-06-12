"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Building2,
  CalendarDays,
  MessageCircle,
  Star,
} from "lucide-react"
import { cn } from "@/lib/utils"

const NAV_LINKS = [
  { href: "/propietario/dashboard", label: "Dashboard",    icon: LayoutDashboard },
  { href: "/propietario/salones",   label: "Mis salones",  icon: Building2       },
  { href: "/propietario/reservas",  label: "Reservas",     icon: CalendarDays    },
  { href: "/mensajes",              label: "Mensajes",     icon: MessageCircle   },
  { href: "/propietario/resenas",   label: "Reseñas",      icon: Star            },
]

function isActive(href: string, pathname: string) {
  if (href === "/propietario/dashboard") return pathname === href
  return pathname === href || pathname.startsWith(href + "/")
}

export function PropietarioSidebar() {
  const pathname = usePathname()

  return (
    <nav className="space-y-1">
      {NAV_LINKS.map(({ href, label, icon: Icon }) => {
        const active = isActive(href, pathname)
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors",
              active
                ? "bg-goparty-primary text-white"
                : "text-goparty-text-secondary hover:bg-goparty-muted hover:text-goparty-midnight"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </Link>
        )
      })}
    </nav>
  )
}

export function PropietarioMobileNav() {
  const pathname = usePathname()
  const mobileLinks = NAV_LINKS.slice(0, 4)

  return (
    <nav className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-goparty-border flex lg:hidden">
      {mobileLinks.map(({ href, label, icon: Icon }) => {
        const active = isActive(href, pathname)
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex-1 flex flex-col items-center gap-1 py-3 text-[11px] font-medium transition-colors",
              active ? "text-goparty-primary" : "text-goparty-text-secondary"
            )}
          >
            <Icon className="h-5 w-5" />
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
