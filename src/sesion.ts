// Datos de quien inició sesión
export interface Sesion {
  tipo: string       // "cliente" o "administrador"
  correo: string
  nombre: string
  token: string      // JWT del backend
}

const CLAVE_SESION = 'gasElVolcan_sesion'

export function leerSesion(): Sesion | null {
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE_SESION) ?? 'null')
    if (datos && typeof datos.tipo === 'string' && typeof datos.token === 'string') return datos as Sesion
    return null
  } catch {
    return null
  }
}

export function guardarSesionLocal(sesion: Sesion | null) {
  try {
    if (sesion) localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion))
    else localStorage.removeItem(CLAVE_SESION)
  } catch {}
}
export function crearSesion(tipo: string, correo: string, nombre: string, token: string): Sesion {
  const sesion: Sesion = { tipo, correo, nombre, token }
  guardarSesionLocal(sesion)
  return sesion
}

// Cabecera Authorization con el JWT de la sesión activa ({} si nadie ha iniciado sesión).
// Los microservicios de contacto y pagos la exigen en sus endpoints protegidos.
export function encabezadoAutorizacion(): Record<string, string> {
  const token = leerSesion()?.token
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// Fecha de expiración del JWT en milisegundos (null si no se puede leer)
export function expiracionToken(token: string): number | null {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const { exp } = JSON.parse(atob(payload))
    return typeof exp === 'number' ? exp * 1000 : null
  } catch {
    return null
  }
}

export function tokenExpirado(token: string): boolean {
  const exp = expiracionToken(token)
  return exp !== null && exp <= Date.now()
}

const URL_AUTH = 'http://localhost:8082/api/auth'

// POST /api/auth/refresh: el backend invalida el token actual y entrega uno nuevo
export async function renovarSesion(): Promise<Sesion | null> {
  const actual = leerSesion()
  if (!actual) return null
  try {
    const res = await fetch(`${URL_AUTH}/refresh`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${actual.token}` },
    })
    if (!res.ok) return null
    const datos = await res.json()
    return crearSesion(actual.tipo, actual.correo, actual.nombre, datos.token)
  } catch {
    return null
  }
}

// POST /api/auth/logout: deja el token inactivo en la base de datos
export async function cerrarSesionServidor(): Promise<void> {
  const token = leerSesion()?.token
  if (!token) return
  try {
    await fetch(`${URL_AUTH}/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    })
  } catch {}
}
export function nombreDesdeCorreo(correo: string): string {
  const base = correo.split("@")[0].replace(/[._-]+/g, " ").trim();
  if (!base) return "Usuario";
  return base.charAt(0).toUpperCase() + base.slice(1);
}