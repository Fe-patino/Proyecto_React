import { useState } from "react"
import { leerSesion } from "../../sesion"

interface Props {
  total: number
  alPagarExitoso: () => void
  alCancelar: () => void
}

const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function FormularioPago({ total, alPagarExitoso, alCancelar }: Props) {
  const sesion = leerSesion()
  const [nombre, setNombre] = useState(sesion?.nombre ?? "")
  const [correo, setCorreo] = useState(sesion?.correo ?? "")
  const [digitos, setDigitos] = useState("")
  const [cargando, setCargando] = useState(false)
  const [errores, setErrores] = useState<{ nombre?: string; correo?: string; digitos?: string; servidor?: string }>({})

  const validar = () => {
    const e: typeof errores = {}
    if (nombre.trim() === "") e.nombre = "Debe ingresar su nombre"
    else if (nombre.trim().length < 3) e.nombre = "El nombre debe tener al menos 3 caracteres"
    else if (nombre.length > 50) e.nombre = "El nombre no puede superar los 50 caracteres"

    if (correo.trim() === "") e.correo = "Debe ingresar su correo"
    else if (correo.length > 100) e.correo = "El correo no puede superar los 100 caracteres"
    else if (!REGEX_CORREO.test(correo)) e.correo = "Ingrese un correo válido"

    if (!/^\d{4}$/.test(digitos)) e.digitos = "Ingrese los últimos 4 dígitos de su tarjeta"

    setErrores(e)
    return Object.keys(e).length === 0
  }

  const manejarPago = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!validar()) return

    setCargando(true)
    try {
      const res = await fetch("http://localhost:8085/api/pagos", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(sesion?.token ? { Authorization: `Bearer ${sesion.token}` } : {}),
        },
        body: JSON.stringify({
          nombreCliente: nombre,
          correoCliente: correo,
          total: total,
          ultimosDigitos: digitos,
          estado: "COMPLETADO",
        }),
      })
      if (!res.ok) throw new Error("Error al registrar pago")
      alPagarExitoso()
    } catch {
      setErrores({ servidor: "No se pudo registrar el pago. Verifica que el servidor esté corriendo." })
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="row justify-content-center mt-4">
      <div className="col-12 col-md-6">
        <div className="card border-0 shadow-sm rounded-4 p-4">
          <h4 className="fw-bold mb-1">Datos de pago</h4>
          <p className="text-muted mb-4">Total a pagar: <strong className="text-dark">${total.toLocaleString("es-CL")}</strong></p>

          <form onSubmit={manejarPago} noValidate>
            <div className="mb-3">
              <label className="form-label fw-semibold" htmlFor="pago-nombre">Nombre completo</label>
              <input
                id="pago-nombre"
                className={`form-control ${errores.nombre ? "is-invalid" : ""}`}
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Juan Pérez"
                autoComplete="name"
                aria-invalid={!!errores.nombre}
              />
              {errores.nombre && <div className="invalid-feedback">{errores.nombre}</div>}
            </div>

            <div className="mb-3">
              <label className="form-label fw-semibold" htmlFor="pago-correo">Correo electrónico</label>
              <input
                id="pago-correo"
                className={`form-control ${errores.correo ? "is-invalid" : ""}`}
                type="email"
                list="pago-sugerencias-correo"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="juan@correo.com"
                autoComplete="email"
                aria-invalid={!!errores.correo}
              />
              <datalist id="pago-sugerencias-correo">
                <option value="@gmail.com" />
                <option value="@hotmail.com" />
                <option value="@outlook.com" />
                <option value="@duocuc.cl" />
              </datalist>
              {errores.correo && <div className="invalid-feedback">{errores.correo}</div>}
            </div>

            <div className="mb-4">
              <label className="form-label fw-semibold" htmlFor="pago-digitos">Últimos 4 dígitos de la tarjeta</label>
              <input
                id="pago-digitos"
                className={`form-control ${errores.digitos ? "is-invalid" : ""}`}
                maxLength={4}
                inputMode="numeric"
                value={digitos}
                onChange={(e) => setDigitos(e.target.value.replace(/\D/g, ""))}
                placeholder="1234"
                autoComplete="off"
                aria-invalid={!!errores.digitos}
              />
              {errores.digitos
                ? <div className="invalid-feedback">{errores.digitos}</div>
                : <small className="text-muted">Solo para identificar el medio de pago</small>}
            </div>

            {errores.servidor && <div className="alert alert-danger py-2" role="alert">{errores.servidor}</div>}

            <div className="d-flex gap-2">
              <button
                type="button"
                className="btn btn-outline-secondary w-50 fw-bold"
                onClick={alCancelar}
              >
                ← Volver
              </button>
              <button
                type="submit"
                className="btn w-50 text-white fw-bold"
                style={{ backgroundColor: "#f97316", borderColor: "#f97316" }}
                disabled={cargando}
              >
                {cargando ? "Procesando..." : "Confirmar pago"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default FormularioPago