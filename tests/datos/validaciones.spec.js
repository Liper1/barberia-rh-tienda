import { limpiarRun, validarRut, validarCorreo, validarClave, validarTarjeta, validarRegistro, validarPago, validarVencimiento, validarTelefono, formatearPrecio } from "@/lib/validaciones";

describe("lib/validaciones.js", () => {
  it("validarRut acepta RUN correctos (módulo 11) y rechaza los incorrectos", () => {
    expect(validarRut("1901102K")).toBeTrue();
    expect(validarRut("12.345.678-5")).toBeTrue();
    expect(validarRut("19011022K")).toBeFalse();
    expect(validarRut("abc")).toBeFalse();
    expect(validarRut("")).toBeFalse();
    expect(limpiarRun("1.901.102-k")).toBe("1901102K");
  });

  it("validarCorreo solo acepta @duoc.cl, @profesor.duoc.cl y @gmail.com", () => {
    expect(validarCorreo("alumno@duoc.cl")).toBeTrue();
    expect(validarCorreo("profe@profesor.duoc.cl")).toBeTrue();
    expect(validarCorreo("cliente@gmail.com")).toBeTrue();
    expect(validarCorreo("cliente@hotmail.com")).toBeFalse();
    expect(validarCorreo("sin-arroba.cl")).toBeFalse();
  });

  it("validarClave exige entre 6 y 20 caracteres (el backend pide mínimo 6)", () => {
    expect(validarClave("123456")).toBeTrue();
    expect(validarClave("12345")).toBeFalse();
    expect(validarClave("123456789012345678901")).toBeFalse();
  });

  it("validarTarjeta exige 16 números (el pago lo simula el backend)", () => {
    expect(validarTarjeta("4111 1111 1111 1111")).toBeTrue();
    expect(validarTarjeta("4111")).toBeFalse();
  });

  it("validarRegistro devuelve un error por cada campo malo y ninguno si todo está bien", () => {
    const correcto = {
      rut: "1901102-K", nombres: "Ana", apellidos: "Pérez", telefono: "+56912345678", correo: "ana@gmail.com", clave: "clave1", confirmarClave: "clave1",
    };
    expect(Object.keys(validarRegistro(correcto)).length).toBe(0);

    const errores = validarRegistro({ ...correcto, rut: "111", correo: "ana@yahoo.com", confirmarClave: "otra", telefono: "12" });
    expect(Object.keys(errores).sort()).toEqual(["confirmarClave", "correo", "rut", "telefono"]);
    expect(validarTelefono("9 1234 5678")).toBeTrue();
  });

  it("validarPago revisa medio, titular, tarjeta, vencimiento y CVV", () => {
    const hoy = new Date(2026, 11, 1);
    const correcto = { metodoPagoId: "1", titular: "Ana Pérez", tarjeta: "4111 1111 1111 1111", vencimiento: "12/26", cvv: "123" };
    expect(validarPago(correcto, hoy)).toEqual({});

    const errores = validarPago({ metodoPagoId: "", titular: " ", tarjeta: "4111", vencimiento: "11/26", cvv: "12" }, hoy);
    expect(Object.keys(errores).sort()).toEqual(["cvv", "metodoPagoId", "tarjeta", "titular", "vencimiento"]);
    expect(validarVencimiento("13/30", hoy)).toBeFalse();
    expect(validarVencimiento("01/27", hoy)).toBeTrue();
  });

  it("formatearPrecio usa el formato chileno", () => {
    expect(formatearPrecio(8990)).toBe("$8.990");
    expect(formatearPrecio(149990)).toBe("$149.990");
  });
});
