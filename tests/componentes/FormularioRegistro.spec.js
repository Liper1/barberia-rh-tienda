import { render, screen, fireEvent } from "@testing-library/react";
import FormularioRegistro from "@/components/tienda/FormularioRegistro";

describe("FormularioRegistro (validación y mensaje de error)", () => {
  function escribir(etiqueta, valor) {
    fireEvent.change(screen.getByLabelText(etiqueta), { target: { value: valor } });
  }

  function llenarCorrecto() {
    escribir("RUN", "1901102K");
    escribir("Nombre", "Ana");
    escribir("Apellidos", "Pérez Soto");
    escribir("Correo", "ana@gmail.com");
    escribir("Contraseña", "clave1");
    escribir("Repetir contraseña", "clave1");
    escribir("Región", "Biobío");
    escribir("Comuna", "Concepción");
    escribir("Dirección", "Calle 1");
  }

  it("marca el RUN inválido y no llama a onRegistrar", () => {
    const onRegistrar = jasmine.createSpy("onRegistrar");
    render(<FormularioRegistro onRegistrar={onRegistrar} />);
    llenarCorrecto();
    escribir("RUN", "19011022K");

    fireEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(onRegistrar).not.toHaveBeenCalled();
    expect(screen.getByLabelText("RUN").classList.contains("is-invalid")).toBeTrue();
  });

  it("con datos válidos llama a onRegistrar con lo escrito", () => {
    const onRegistrar = jasmine.createSpy("onRegistrar").and.returnValue(null);
    render(<FormularioRegistro onRegistrar={onRegistrar} />);
    llenarCorrecto();

    fireEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(onRegistrar).toHaveBeenCalledTimes(1);
    expect(onRegistrar.calls.mostRecent().args[0].correo).toBe("ana@gmail.com");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("muestra el error del backend que devuelve onRegistrar (correo repetido, 409)", async () => {
    const onRegistrar = jasmine.createSpy("onRegistrar").and.returnValue({ mensaje: "El correo ana@gmail.com ya está registrado.", errores: {} });
    render(<FormularioRegistro onRegistrar={onRegistrar} />);
    llenarCorrecto();

    fireEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));

    expect((await screen.findByRole("alert")).textContent).toBe("El correo ana@gmail.com ya está registrado.");
  });

  it("marca en rojo el campo que el backend rechazó", async () => {
    const onRegistrar = jasmine.createSpy("onRegistrar").and.returnValue({
      mensaje: "Hay datos inválidos en la solicitud",
      errores: { direccion: "La dirección puede tener hasta 300 caracteres." },
    });
    render(<FormularioRegistro onRegistrar={onRegistrar} />);
    llenarCorrecto();

    fireEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(await screen.findByText("La dirección puede tener hasta 300 caracteres.", { selector: ".invalid-feedback" })).toBeTruthy();
    expect(screen.getByLabelText("Dirección").classList.contains("is-invalid")).toBeTrue();
  });
});
