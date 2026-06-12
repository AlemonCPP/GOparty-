export type UserRol = "cliente" | "propietario" | "admin"

export type NavbarUser = {
  nombre: string
  email: string
  rol: UserRol
}
