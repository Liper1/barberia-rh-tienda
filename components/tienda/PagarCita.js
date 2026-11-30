"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { obtenerCita, estadoDeCita, nombreEstado, nombreServicioDeCita, nombreBarberoDeCita, formatearFechaHora, ESTADO_PENDIENTE } from "@/data/citas";
import { obtenerMetodosPago, pagarCita, pagoAprobado } from "@/data/pagos";
import { textoDelError, erroresPorCampo } from "@/data/api";
import { obtenerSesion } from "@/data/sesion";
import { validarPago, formatearPrecio } from "@/lib/validaciones";
import Campo from "./Campo";
import MensajeError from "./MensajeError";

export default function PagarCita({ id }) {
  const [cita, setCita] = useState(null);
  const [metodos, setMetodos] = useState([]);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);
  const [datos, setDatos] = useState({ metodoPagoId: "", titular: "", tarjeta: "", vencimiento: "", cvv: "" });
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [pago, setPago] = useState(null);

  useEffect(() => {
    async function cargarDatos() {
      if (obtenerSesion() === null) {
        window.location.href = "/login?volver=" + encodeURIComponent("/pagar/" + id);
        return;
      }
      const [resultado, listaMetodos] = await Promise.all([obtenerCita(id), obtenerMetodosPago()]);
      if (resultado.ok) {
        setCita(resultado.datos);
      } else {
        setError(resultado.mensaje);
      }
      setMetodos(listaMetodos);
      if (listaMetodos.length > 0) {
        setDatos((anteriores) => ({ ...anteriores, metodoPagoId: String(listaMetodos[0].id) }));
      }
      setCargando(false);
    }
    cargarDatos();
  }, [id]);

  function cambiarCampo(nombre, valor) {
    setDatos({ ...datos, [nombre]: valor });
  }

  async function pagar(e) {
    e.preventDefault();
    const nuevosErrores = validarPago(datos);
    setErrores(nuevosErrores);
    setError("");
    if (Object.keys(nuevosErrores).length > 0) {
      return;
    }
    setEnviando(true);
    const resultado = await pagarCita(cita.id, datos.metodoPagoId, datos.tarjeta);
    setEnviando(false);
    if (!resultado.ok) {
      setError(textoDelError(resultado));
      setErrores(erroresPorCampo(resultado));
      return;
    }
    setPago(resultado.datos);
    if (pagoAprobado(resultado.datos)) {
      setCita({ ...cita, estadoCita: { ...estadoDeCita(cita), nombre: "Confirmada" } });
    }
  }

  function intentarDeNuevo() {
    setPago(null);
    setDatos({ ...datos, tarjeta: "", cvv: "" });
  }

  if (cargando) {
    return <p>Cargando…</p>;
  }
  if (cita === null) {
    return (
      <div>
        <MensajeError mensaje={error || "No encontramos esta cita."} />
        <Link href="/mis-horas">Ir a mis horas</Link>
      </div>
    );
  }

  const precio = cita.datosServicio ? cita.datosServicio.precio : null;
  const resumen = (
    <div className="resumen-panel ps-3 mb-4">
      <p className="fw-bold mb-1">{nombreServicioDeCita(cita)}</p>
      <p className="mb-1">Con {nombreBarberoDeCita(cita)}</p>
      <p className="mb-1">{formatearFechaHora(cita.fechaHora)}</p>
      {precio !== null && precio !== undefined && <p className="fs-4 fw-bold mb-0">{formatearPrecio(precio)}</p>}
    </div>
  );

  if (pago !== null) {
    const aprobado = pagoAprobado(pago);
    return (
      <div className="col-12 col-lg-7">
        <div className={"alert " + (aprobado ? "alert-success" : "alert-danger")} role="alert">
          <p className="fw-bold fs-5 mb-1">{aprobado ? "Pago aprobado" : "Pago rechazado"}</p>
          <p className="mb-0">
            {aprobado
              ? "Tu hora quedó confirmada. Pago n.º " + pago.id + " por " + formatearPrecio(pago.monto) + "."
              : "El banco rechazó la tarjeta. Tu hora sigue reservada y pendiente de pago."}
          </p>
        </div>
        {resumen}
        <div className="d-flex flex-wrap gap-2">
          {!aprobado && (
            <button type="button" className="btn btn-primary" onClick={intentarDeNuevo}>
              Intentar con otra tarjeta
            </button>
          )}
          <Link href="/mis-horas" className={"btn " + (aprobado ? "btn-primary" : "btn-outline-dark")}>
            Ver mis horas
          </Link>
        </div>
      </div>
    );
  }

  if (nombreEstado(cita) !== ESTADO_PENDIENTE) {
    return (
      <div className="col-12 col-lg-7">
        {resumen}
        <p>Esta cita está en estado &quot;{nombreEstado(cita)}&quot; y no se puede pagar.</p>
        <Link href="/mis-horas">Ir a mis horas</Link>
      </div>
    );
  }

  return (
    <div className="row g-4 g-lg-5">
      <div className="col-12 col-lg-5 order-lg-2">{resumen}</div>
      <form className="col-12 col-lg-7" onSubmit={pagar} noValidate>
        <MensajeError mensaje={error} />
        <div className="mb-3">
          <label htmlFor="metodoPagoId" className="form-label">
            Medio de pago
          </label>
          <select
            id="metodoPagoId"
            className={"form-select" + (errores.metodoPagoId ? " is-invalid" : "")}
            value={datos.metodoPagoId}
            onChange={(e) => cambiarCampo("metodoPagoId", e.target.value)}
          >
            <option value="">Elige uno</option>
            {metodos.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nombre}
              </option>
            ))}
          </select>
          {errores.metodoPagoId && <div className="invalid-feedback">{errores.metodoPagoId}</div>}
        </div>
        <Campo etiqueta="Nombre en la tarjeta" nombre="titular" valor={datos.titular} onChange={cambiarCampo} error={errores.titular} />
        <Campo etiqueta="Número de tarjeta" nombre="tarjeta" valor={datos.tarjeta} onChange={cambiarCampo} error={errores.tarjeta} placeholder="4111 1111 1111 1111" />
        <div className="row">
          <div className="col-6">
            <Campo etiqueta="Vencimiento" nombre="vencimiento" valor={datos.vencimiento} onChange={cambiarCampo} error={errores.vencimiento} placeholder="MM/AA" />
          </div>
          <div className="col-6">
            <Campo etiqueta="CVV" nombre="cvv" tipo="password" valor={datos.cvv} onChange={cambiarCampo} error={errores.cvv} />
          </div>
        </div>
        <button type="submit" className="btn btn-primary btn-lg" disabled={enviando}>
          {enviando ? "Pagando…" : "Pagar" + (precio ? " " + formatearPrecio(precio) : "")}
        </button>
        <p className="small text-body-secondary mt-3 mb-0">
          Pago simulado: cualquier tarjeta de 16 números se aprueba, salvo la 4000 0000 0000 0002, que se rechaza. Solo se envía el número de la tarjeta.
        </p>
      </form>
    </div>
  );
}
