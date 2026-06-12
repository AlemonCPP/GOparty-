import Link from "next/link"
import { Separator } from "@/components/ui/separator"
import { Logo } from "./Logo"

const footerLinks = {
  explorar: [
    { label: "Todos los salones", href: "/salones" },
    { label: "Infantiles", href: "/salones?tipo=infantil" },
    { label: "Quinceañeras", href: "/salones?tipo=quinceanera" },
    { label: "Bodas", href: "/salones?tipo=boda" },
  ],
  anfitriones: [
    { label: "Publica tu salón", href: "/propietario/salones/nuevo" },
    { label: "Centro de ayuda", href: "/ayuda" },
    { label: "Solo 3% comisión", href: "/#como-funciona" },
  ],
}

export function Footer() {
  return (
    <footer className="bg-goparty-bg-soft border-t border-goparty-border">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Marca */}
          <div className="col-span-1 sm:col-span-2 lg:col-span-1">
            <Logo size="md" />
            <p className="mt-3 text-sm text-goparty-text-secondary leading-relaxed max-w-xs">
              La forma más fácil de rentar salones para fiestas en San Luis Potosí.
            </p>
          </div>

          {/* Explorar */}
          <div>
            <h4 className="text-sm font-semibold text-goparty-midnight">Explorar</h4>
            <ul className="mt-3 space-y-2">
              {footerLinks.explorar.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-goparty-text-secondary hover:text-goparty-midnight transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Anfitriones */}
          <div>
            <h4 className="text-sm font-semibold text-goparty-midnight">Anfitriones</h4>
            <ul className="mt-3 space-y-2">
              {footerLinks.anfitriones.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-goparty-text-secondary hover:text-goparty-midnight transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contacto */}
          <div>
            <h4 className="text-sm font-semibold text-goparty-midnight">Contacto</h4>
            <ul className="mt-3 space-y-2">
              <li className="text-sm text-goparty-text-secondary">WhatsApp 24/7</li>
              <li>
                <a
                  href="mailto:hola@goparty.mx"
                  className="text-sm text-goparty-text-secondary hover:text-goparty-midnight transition-colors"
                >
                  hola@goparty.mx
                </a>
              </li>
              <li className="text-sm text-goparty-text-secondary">San Luis Potosí, México</li>
            </ul>
          </div>
        </div>

        <Separator className="my-8 bg-goparty-border" />

        {/* Bottom bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-goparty-text-secondary">
            © {new Date().getFullYear()} GOparty! Todos los derechos reservados.
          </p>
          <div className="flex items-center gap-4">
            <Link href="/terminos" className="text-sm text-goparty-text-secondary hover:text-goparty-midnight transition-colors">
              Términos
            </Link>
            <Link href="/privacidad" className="text-sm text-goparty-text-secondary hover:text-goparty-midnight transition-colors">
              Privacidad
            </Link>
            <Link href="/cookies" className="text-sm text-goparty-text-secondary hover:text-goparty-midnight transition-colors">
              Cookies
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
