import { render, screen, fireEvent } from "@testing-library/react";
import FormularioRegistro from "@/components/tienda/FormularioRegistro";

describe("FormularioRegistro (validación y errores del backend)", () => {
  function escribir(etiqueta, valor) {
    fireEvent.change(screen.getByLabelText(etiqueta), { target: { value: valor } });
  }

  function llenarCorrecto() {
    escribir("RUT", "1901102-K");
    escribir("Nombres", "Ana");
    escribir("Apellidos", "Pérez Soto");
    escribir("Teléfono", "+56912345678");
    escribir("Correo", "ana@gmail.com");
    escribir("Contraseña", "clave1");
    escribir("Repetir contraseña", "clave1");
  }

  it("marca el RUT inválido y no llama a onRegistrar", () => {
    const onRegistrar = jasmine.createSpy("onRegistrar");
    render(<FormularioRegistro onRegistrar={onRegistrar} />);
    llenarCorrecto();
    escribir("RUT", "1901102-5");

    fireEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(onRegistrar).not.toHaveBeenCalled();
    expect(screen.getByLabelText("RUT").classList.contains("is-invalid")).toBeTrue();
  });

  it("con datos válidos llama a onRegistrar con los campos que pide el backend", async () => {
    const onRegistrar = jasmine.createSpy("onRegistrar").and.returnValue(Promise.resolve(null));
    render(<FormularioRegistro onRegistrar={onRegistrar} />);
    llenarCorrecto();

    fireEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(onRegistrar).toHaveBeenCalledTimes(1);
    const enviado = onRegistrar.calls.mostRecent().args[0];
    expect(enviado.rut).toBe("1901102-K");
    expect(enviado.nombres).toBe("Ana");
    expect(enviado.telefono).toBe("+56912345678");
    expect(enviado.correo).toBe("ana@gmail.com");
    expect(await screen.findByRole("button", { name: "Crear cuenta" })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("muestra el error del backend (correo repetido, 409)", async () => {
    const onRegistrar = jasmine.createSpy("onRegistrar").and.returnValue(Promise.resolve({ mensaje: "El correo ana@gmail.com ya está registrado.", errores: {} }));
    render(<FormularioRegistro onRegistrar={onRegistrar} />);
    llenarCorrecto();

    fireEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));

    expect((await screen.findByRole("alert")).textContent).toBe("El correo ana@gmail.com ya está registrado.");
  });

  it("marca en rojo el campo que el backend rechazó", async () => {
    const onRegistrar = jasmine.createSpy("onRegistrar").and.returnValue(
      Promise.resolve({ mensaje: "Hay datos inválidos en la solicitud", errores: { telefono: "El teléfono no es válido." } })
    );
    render(<FormularioRegistro onRegistrar={onRegistrar} />);
    llenarCorrecto();

    fireEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(await screen.findByText("El teléfono no es válido.", { selector: ".invalid-feedback" })).toBeTruthy();
    expect(screen.getByLabelText("Teléfono").classList.contains("is-invalid")).toBeTrue();
  });
});
