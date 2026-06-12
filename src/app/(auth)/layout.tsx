import Link from "next/link"
import { Logo } from "@/components/layout/Logo"

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-goparty-bg-soft flex flex-col">
      <div className="px-4 py-5 sm:px-8">
        <Link href="/" aria-label="Ir al inicio">
          <Logo size="md" />
        </Link>
      </div>
      <main className="flex-1 flex items-center justify-center px-4 pb-12">
        {children}
      </main>
    </div>
  )
}
