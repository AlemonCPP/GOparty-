"use client"

import Link from "next/link"
import { LogOut, User, CalendarDays, Heart, LayoutDashboard } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

type UserMenuProps = {
  nombre: string
  email: string
  rol: "cliente" | "propietario" | "admin"
  onSignOut: () => void
}

export function UserMenu({ nombre, email, rol, onSignOut }: UserMenuProps) {
  const initials = nombre
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex items-center gap-2 rounded-full p-1 hover:bg-goparty-muted transition-colors outline-none focus-visible:ring-2 focus-visible:ring-goparty-primary"
        aria-label="Menú de usuario"
      >
        <Avatar className="h-8 w-8">
          <AvatarFallback className="bg-goparty-primary text-white text-xs font-semibold">
            {initials}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-56 rounded-xl">
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-semibold text-goparty-midnight">{nombre}</span>
            <span className="text-xs text-goparty-text-secondary truncate">{email}</span>
          </div>
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        {(rol === "propietario" || rol === "admin") && (
          <DropdownMenuItem>
            <Link href="/propietario/dashboard" className="flex items-center w-full">
              <LayoutDashboard className="mr-2 h-4 w-4" />
              Mi dashboard
            </Link>
          </DropdownMenuItem>
        )}

        <DropdownMenuItem>
          <Link href="/mis-reservas" className="flex items-center w-full">
            <CalendarDays className="mr-2 h-4 w-4" />
            Mis reservas
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem>
          <Link href="/favoritos" className="flex items-center w-full">
            <Heart className="mr-2 h-4 w-4" />
            Favoritos
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem>
          <Link href="/perfil" className="flex items-center w-full">
            <User className="mr-2 h-4 w-4" />
            Mi perfil
          </Link>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={onSignOut}
          className="cursor-pointer text-destructive focus:text-destructive"
        >
          <LogOut className="mr-2 h-4 w-4" />
          Cerrar sesión
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
