export function validarRut(rutCompleto) {
  if (!rutCompleto || typeof rutCompleto !== "string") return false;

  const valor = rutCompleto.replace(/^0+|[\.-]/g, "").toUpperCase();

  if (valor.length < 2) return false;

  const cuerpo = valor.slice(0, -1);
  const dv = valor.slice(-1);

  if (!/^\d+$/.test(cuerpo)) return false;

  let suma = 0;
  let multiplo = 2;

  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += parseInt(cuerpo.charAt(i), 10) * multiplo;
    multiplo = multiplo < 7 ? multiplo + 1 : 2;
  }

  const dvEsperado = 11 - (suma % 11);
  let dvCalculado;

  if (dvEsperado === 11) {
    dvCalculado = "0";
  } else if (dvEsperado === 10) {
    dvCalculado = "K";
  } else {
    dvCalculado = dvEsperado.toString();
  }

  return dvCalculado === dv;
}

export function limpiarRun(run) {
  let limpio = "";
  for (let i = 0; i < run.length; i++) {
    const letra = run.charAt(i);
    if (letra !== "." && letra !== "-" && letra !== " ") {
      limpio = limpio + letra;
    }
  }
  return limpio.toUpperCase();
}

export function validarCorreo(correo) {
  if (!correo || correo.length > 100) return false;
  const texto = correo.trim().toLowerCase();
  return /^[^\s@]+@(duoc\.cl|profesor\.duoc\.cl|gmail\.com)$/.test(texto);
}

export function validarClave(clave) {
  return typeof clave === "string" && clave.length >= 6 && clave.length <= 20;
}

export function validarTarjeta(numero) {
  const limpio = (numero || "").replace(/\s/g, "");
  return /^\d{16}$/.test(limpio);
}

export function validarTelefono(telefono) {
  return /^\+?\d{8,12}$/.test(String(telefono || "").replace(/\s/g, ""));
}

export function validarRegistro(datos) {
  const errores = {};
  if (!validarRut(datos.rut)) errores.rut = "El RUT no es válido. Escríbelo sin puntos y con guion, por ejemplo 12345678-5.";
  if (!datos.nombres || datos.nombres.trim() === "") errores.nombres = "Los nombres son obligatorios.";
  if (!datos.apellidos || datos.apellidos.trim() === "") errores.apellidos = "Los apellidos son obligatorios.";
  if (!validarTelefono(datos.telefono)) errores.telefono = "El teléfono debe tener entre 8 y 12 números.";
  if (!validarCorreo(datos.correo)) errores.correo = "Solo se aceptan correos @duoc.cl, @profesor.duoc.cl o @gmail.com.";
  if (!validarClave(datos.clave)) errores.clave = "La contraseña debe tener entre 6 y 20 caracteres.";
  if (datos.clave !== datos.confirmarClave) errores.confirmarClave = "Las contraseñas no coinciden.";
  return errores;
}

export function validarVencimiento(texto, ahora = new Date()) {
  const partes = /^(\d{2})\/(\d{2})$/.exec(String(texto || "").trim());
  if (partes === null) return false;
  const mes = Number(partes[1]);
  const anio = 2000 + Number(partes[2]);
  if (mes < 1 || mes > 12) return false;
  return anio > ahora.getFullYear() || (anio === ahora.getFullYear() && mes >= ahora.getMonth() + 1);
}

export function validarPago(datos, ahora = new Date()) {
  const errores = {};
  if (!datos.metodoPagoId) errores.metodoPagoId = "Elige el medio de pago.";
  if (!datos.titular || datos.titular.trim() === "") errores.titular = "Escribe el nombre que aparece en la tarjeta.";
  if (!validarTarjeta(datos.tarjeta)) errores.tarjeta = "La tarjeta debe tener 16 números.";
  if (!validarVencimiento(datos.vencimiento, ahora)) errores.vencimiento = "Usa el formato MM/AA y una fecha que no haya pasado.";
  if (!/^\d{3}$/.test(String(datos.cvv || ""))) errores.cvv = "El CVV tiene 3 números.";
  return errores;
}

export function formatearPrecio(valor) {
  return "$" + Number(valor).toLocaleString("es-CL");
}
