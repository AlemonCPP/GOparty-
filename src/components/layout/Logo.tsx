import Link from "next/link"
import { cn } from "@/lib/utils"

type LogoProps = {
  size?: "sm" | "md" | "lg"
  className?: string
}

const sizeClasses = {
  sm: "text-lg",
  md: "text-[22px]",
  lg: "text-4xl md:text-5xl",
}

export function Logo({ size = "md", className }: LogoProps) {
  return (
    <Link
      href="/"
      className={cn(
        "font-display font-extrabold tracking-tight text-goparty-midnight leading-none",
        sizeClasses[size],
        className
      )}
    >
      GOparty<span className="text-goparty-accent">!</span>
    </Link>
  )
}
