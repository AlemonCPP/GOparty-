import type { Metadata } from "next"
import { Plus_Jakarta_Sans, Inter } from "next/font/google"
import { Toaster } from "sonner"
import "./globals.css"

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
})

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
})

export const metadata: Metadata = {
  title: "GOparty! - Renta de salones en SLP",
  description:
    "Encuentra y reserva el salón perfecto para tu fiesta en San Luis Potosí. Quinceañeras, bodas, fiestas infantiles y más. Reserva fácil y seguro.",
  keywords: [
    "salones de fiestas",
    "renta de salones",
    "San Luis Potosí",
    "quinceañeras",
    "bodas",
    "fiestas infantiles",
    "SLP",
  ],
  openGraph: {
    title: "GOparty! - Renta de salones en SLP",
    description:
      "Encuentra y reserva el salón perfecto para tu fiesta en San Luis Potosí.",
    siteName: "GOparty!",
    locale: "es_MX",
    type: "website",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="es"
      className={`${plusJakartaSans.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <Toaster richColors position="top-right" />
      </body>
    </html>
  )
}
