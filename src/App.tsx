import { useEffect, useState } from 'react'
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom'
import Navbar from './componentes/organismos/Navbar'
import Footer from './componentes/organismos/Footer'
import BannerBienvenida from './componentes/organismos/BannerBienvenida'
import Inicio from './paginas/Inicio'
import Contacto from './paginas/Contacto'
import Productos from './paginas/Productos'
import DetalleProducto from './paginas/DetalleProducto'
import Carrito from './paginas/Carrito'
import Quien from './paginas/Quien'
import Login from './paginas/Login'
import Administrador from './paginas/Administrador'
import Novedades from './paginas/Novedades'
import MiCuenta from './paginas/MiCuenta'
import {
  cerrarSesionServidor,
  expiracionToken,
  guardarSesionLocal,
  leerSesion,
  renovarSesion,
  tokenExpirado,
} from './sesion'
import type { Sesion } from './sesion'

function App() {
  // Ruta actual, por ejemplo "/login"
  const { pathname } = useLocation()
  const navegar = useNavigate()

  // Quién inició sesión (null si nadie); se recupera al recargar la página
  const [sesion, setSesion] = useState<Sesion | null>(leerSesion)
  const esAdmin = sesion?.tipo?.toUpperCase() === 'ADMINISTRADOR'

  // Login ya guardó la sesión (token incluido); aquí solo se vuelve a leer para actualizar el estado
  const iniciarSesion = () => {
    const sesionGuardada = leerSesion()
    if (sesionGuardada) {
      setSesion(sesionGuardada)
    }
  }

  const quitarSesion = () => {
    cerrarSesionServidor() // deja el token inactivo en la BD
    setSesion(null)
    guardarSesionLocal(null)
  }

  // Cerrar sesión con advertencia previa
  const cerrarSesion = () => {
    const quien = esAdmin ? 'de administrador' : 'de usuario'
    if (window.confirm('¿Seguro que desea cerrar la sesión ' + quien + '?')) {
      quitarSesion()
      navegar('/login')
    }
  }

  // Renovación manual (también sirve para mostrarla en la defensa)
  const renovar = async () => {
    const nueva = await renovarSesion()
    if (nueva) setSesion(nueva)
    else alert('No se pudo renovar la sesión. Inicia sesión nuevamente.')
  }

  // Cada minuto: cierra la sesión si el token venció y lo renueva si falta menos de 1 hora
  useEffect(() => {
    if (!sesion) return
    const revisar = async () => {
      const actual = leerSesion()
      if (!actual) return
      if (tokenExpirado(actual.token)) {
        guardarSesionLocal(null)
        setSesion(null)
        navegar('/login')
        return
      }
      const exp = expiracionToken(actual.token)
      if (exp !== null && exp - Date.now() < 60 * 60 * 1000) {
        const nueva = await renovarSesion()
        if (nueva) setSesion(nueva)
      }
    }
    revisar()
    const id = setInterval(revisar, 60_000)
    return () => clearInterval(id)
  }, [sesion?.token, navegar])

  return (
    <>
      <header>
        <Navbar sesion={sesion} alCerrarSesion={cerrarSesion} alRenovarSesion={renovar} />
      </header>

      {/* Bienvenida solo en el inicio y solo con sesión iniciada */}
      {sesion && pathname === '/' && <BannerBienvenida nombre={sesion.nombre} />}

      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/productos" element={<Productos />} />
        {/* Ruta con parámetro: el detalle según el id del producto */}
        <Route path="/producto/:id" element={<DetalleProducto />} />
        <Route path="/contacto" element={<Contacto />} />
        <Route path="/carrito" element={<Carrito />} />
        <Route path="/novedades" element={<Novedades />} />
        <Route path="/quienessomos" element={<Quien />} />
        <Route
          path="/login"
          element={!sesion ? <Login alIngresar={iniciarSesion} /> : <Navigate to={esAdmin ? '/admin' : '/'} />}
        />

        {/* Perfil: solo con sesión iniciada */}
        <Route path="/cuenta" element={sesion ? <MiCuenta sesion={sesion} /> : <Navigate to="/login" />} />

        {/* Solo entra el administrador; los demás vuelven al login */}
        <Route
          path="/admin"
          element={esAdmin ? <Administrador alCerrarSesion={quitarSesion} /> : <Navigate to="/login" />}
        />
      </Routes>

      {/* El footer se muestra en todas las páginas menos en /login */}
      {pathname !== '/login' && <Footer />}
    </>
  )
}

export default App