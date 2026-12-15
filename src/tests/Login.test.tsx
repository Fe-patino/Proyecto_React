// @vitest-environment jsdom
import { test, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Login from "../paginas/Login";

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

const dibujar = (alIngresar = vi.fn()) =>
    render(
        <MemoryRouter>
            <Login alIngresar={alIngresar} />
        </MemoryRouter>
    );

const escribir = (correo: string, clave: string) => {
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: correo } });
    fireEvent.change(screen.getByLabelText(/contraseña/i), { target: { value: clave } });
};

test("1. Muestra error si se intenta iniciar sesión con el correo vacío", async () => {
    dibujar();
    fireEvent.click(screen.getByRole("button", { name: /siguiente/i }));
    expect(await screen.findByText(/debe ingresar su correo/i)).toBeTruthy();
});

test("2. Muestra error si la contraseña no cumple la longitud requerida", async () => {
    dibujar();
    escribir("cliente@gaselvolcan.cl", "123");
    fireEvent.click(screen.getByRole("button", { name: /siguiente/i }));
    expect(await screen.findByText(/contraseña debe tener entre 4 y/i)).toBeTruthy();
});

test("3. Cambia al modo 'Crear cuenta' al hacer clic en '¿No estás registrado?'", () => {
    dibujar();
    fireEvent.click(screen.getByRole("button", { name: /¿no estás registrado\?/i }));
    expect(screen.getByRole("heading", { name: /crear cuenta/i })).toBeTruthy();
    expect(screen.getByLabelText(/nombre completo/i)).toBeTruthy();
});

test("4. Inicia sesión como cliente cuando el backend responde OK", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({
        ok: true,
        json: async () => ({ rol: "CLIENTE", correo: "usuario@ejemplo.com", nombre: "Usuario", token: "tok" }),
    })));
    const alIngresar = vi.fn();
    dibujar(alIngresar);
    escribir("usuario@ejemplo.com", "123456");
    fireEvent.click(screen.getByRole("button", { name: /siguiente/i }));
    await waitFor(() => expect(alIngresar).toHaveBeenCalledWith("cliente", "usuario@ejemplo.com"));
});

test("5. Inicia sesión como administrador cuando el backend devuelve ese rol", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({
        ok: true,
        json: async () => ({ rol: "ADMINISTRADOR", correo: "admin@gaselvolcan.cl", nombre: "Admin", token: "tok" }),
    })));
    const alIngresar = vi.fn();
    dibujar(alIngresar);
    fireEvent.click(screen.getByRole("button", { name: /administrador/i }));
    escribir("admin@gaselvolcan.cl", "Admin123");
    fireEvent.click(screen.getByRole("button", { name: /siguiente/i }));
    await waitFor(() => expect(alIngresar).toHaveBeenCalledWith("administrador", "admin@gaselvolcan.cl"));
});