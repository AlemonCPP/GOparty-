import { createClient } from "@/lib/supabase/server"
import { Navbar } from "@/components/layout/Navbar"
import { Footer } from "@/components/layout/Footer"
import type { NavbarUser, UserRol } from "@/types/profiles"

export default async function MainLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  let navbarUser: NavbarUser | null = null

  if (user) {
    const { data } = await supabase
      .from("profiles")
      .select("nombre, rol")
      .eq("id", user.id)
      .single()

    if (data) {
      const profile = data as { nombre: string; rol: UserRol }
      navbarUser = {
        nombre: profile.nombre,
        email: user.email ?? "",
        rol: profile.rol,
      }
    }
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar user={navbarUser} />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  )
}
