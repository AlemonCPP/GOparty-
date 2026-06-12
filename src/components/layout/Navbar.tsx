"use client"

import Link from "next/link"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { Menu, X } from "lucide-react"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Separator } from "@/components/ui/separator"
import { Logo } from "./Logo"
import { UserMenu } from "./UserMenu"
import { createClient } from "@/lib/supabase/client"
import { cn } from "@/lib/utils"
import type { NavbarUser } from "@/types/profiles"

const navLinks = [
  { label: "Explorar", href: "/salones" },
  { label: "Cómo funciona", href: "/#como-funciona" },
  { label: "Anfitriones", href: "/propietario" },
]

type NavbarProps = {
  className?: string
  user?: NavbarUser | null
}

export function Navbar({ className, user }: NavbarProps) {
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push("/")
    router.refresh()
  }

  return (
    <header
      className={cn(
        "sticky top-0 z-40 h-[65px] w-full bg-background border-b border-goparty-border",
        className
      )}
    >
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Logo size="md" />

        {/* Nav links — desktop */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="px-3 py-2 text-sm font-medium text-goparty-text-secondary hover:text-goparty-midnight transition-colors rounded-lg hover:bg-goparty-muted"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Actions — desktop */}
        <div className="hidden md:flex items-center gap-1">
          {user ? (
            <>
              <Link
                href="/propietario/salones/nuevo"
                className="px-4 py-2.5 text-sm font-semibold text-goparty-midnight rounded-[10px] hover:bg-goparty-muted transition-colors"
              >
                Anuncia tu salón
              </Link>
              <UserMenu
                nombre={user.nombre}
                email={user.email}
                rol={user.rol}
                onSignOut={handleSignOut}
              />
            </>
          ) : (
            <>
              <Link
                href="/propietario/salones/nuevo"
                className="px-4 py-2.5 text-sm font-semibold text-goparty-midnight rounded-[10px] hover:bg-goparty-muted transition-colors"
              >
                Anuncia tu salón
              </Link>
              <Link
                href="/login"
                className={cn(
                  "px-4 py-2.5 text-sm font-semibold rounded-[10px] transition-colors",
                  "bg-goparty-primary text-white hover:bg-goparty-primary-dark"
                )}
              >
                Iniciar sesión
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu trigger */}
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger className="md:hidden" aria-label="Abrir menú">
            <span className="flex items-center justify-center h-9 w-9 rounded-lg hover:bg-goparty-muted transition-colors text-goparty-midnight">
              <Menu className="h-5 w-5" />
            </span>
          </SheetTrigger>
          <SheetContent side="right" className="w-72 p-0">
            <div className="flex flex-col h-full">
              {/* Header del drawer */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-goparty-border">
                <Logo size="md" />
                <button
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center h-8 w-8 rounded-lg hover:bg-goparty-muted transition-colors"
                  aria-label="Cerrar menú"
                >
                  <X className="h-5 w-5 text-goparty-text-secondary" />
                </button>
              </div>

              {/* Links */}
              <nav className="flex-1 flex flex-col px-3 py-4 gap-1">
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center px-3 py-3 text-sm font-medium text-goparty-midnight rounded-lg hover:bg-goparty-muted transition-colors"
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>

              <Separator />

              {/* Auth actions */}
              <div className="flex flex-col gap-2 px-4 py-4">
                {user ? (
                  <>
                    <div className="px-3 py-2 mb-1">
                      <p className="text-sm font-semibold text-goparty-midnight truncate">
                        {user.nombre}
                      </p>
                      <p className="text-xs text-goparty-text-secondary truncate">
                        {user.email}
                      </p>
                    </div>
                    {(user.rol === "propietario" || user.rol === "admin") && (
                      <Link
                        href="/propietario/dashboard"
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center px-3 py-2.5 text-sm font-medium text-goparty-midnight rounded-lg hover:bg-goparty-muted transition-colors"
                      >
                        Mi dashboard
                      </Link>
                    )}
                    <Link
                      href="/mis-reservas"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center px-3 py-2.5 text-sm font-medium text-goparty-midnight rounded-lg hover:bg-goparty-muted transition-colors"
                    >
                      Mis reservas
                    </Link>
                    <Link
                      href="/favoritos"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center px-3 py-2.5 text-sm font-medium text-goparty-midnight rounded-lg hover:bg-goparty-muted transition-colors"
                    >
                      Favoritos
                    </Link>
                    <Separator className="my-1" />
                    <button
                      onClick={async () => {
                        setMobileOpen(false)
                        await handleSignOut()
                      }}
                      className="flex items-center px-3 py-2.5 text-sm font-medium text-destructive rounded-lg hover:bg-red-50 transition-colors"
                    >
                      Cerrar sesión
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/propietario/salones/nuevo"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-center w-full px-4 py-2.5 text-sm font-semibold text-goparty-midnight border border-goparty-border rounded-[10px] hover:bg-goparty-muted transition-colors"
                    >
                      Anuncia tu salón
                    </Link>
                    <Link
                      href="/login"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-center w-full px-4 py-2.5 text-sm font-semibold text-white bg-goparty-primary hover:bg-goparty-primary-dark rounded-[10px] transition-colors"
                    >
                      Iniciar sesión
                    </Link>
                  </>
                )}
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  )
}
