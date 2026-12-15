// @vitest-environment jsdom
import { test, expect, beforeEach, vi } from "vitest";
import {
    obtenerProductos,
    agregarProducto,
    actualizarProducto,
    eliminarProducto,
} from "../productosService";

// Backend falso en memoria: así el test no necesita ms-productos levantado
let db: any[];
let siguienteId: number;

beforeEach(() => {
    siguienteId = 3;
    db = [
        { id: 1, nombre: "Cilindro GLP 5 kg", categoria: "Cilindros de Gas", precio: 15000, precioComercial: 14000, stock: 10, imagen: "/img/a.png", descripcionBreve: "a", descripcionCompleta: "a" },
        { id: 2, nombre: "Regulador", categoria: "Reguladores", precio: 8000, precioComercial: 7000, stock: 5, imagen: "/img/b.png", descripcionBreve: "b", descripcionCompleta: "b" },
    ];
    vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
        const metodo = init?.method ?? "GET";
        const id = Number(String(url).split("/").pop());
        if (metodo === "POST") db.push({ id: siguienteId++, ...JSON.parse(String(init?.body)) });
        if (metodo === "PUT") db = db.map((p) => (p.id === id ? { ...p, ...JSON.parse(String(init?.body)) } : p));
        if (metodo === "DELETE") db = db.filter((p) => p.id !== id);
        return { ok: true, status: 200, json: async () => structuredClone(db), text: async () => "" };
    }));
});

const nuevo = {
    nombre: "Producto de prueba", categoria: "Accesorios", precio: 1000, precioComercial: 900,
    stock: 10, imagen: "/img/test.png", descripcionBreve: "Prueba", descripcionCompleta: "Prueba completa",
};

// ── LEER ──
test("CRUD-1: obtenerProductos devuelve una lista con productos", async () => {
    expect((await obtenerProductos()).length).toBeGreaterThan(0);
});

test("CRUD-2: obtenerProductos devuelve copias, no referencias directas", async () => {
    const lista = await obtenerProductos();
    lista[0].nombre = "MODIFICADO";
    expect((await obtenerProductos())[0].nombre).not.toBe("MODIFICADO");
});

// ── CREAR ──
test("CRUD-3: agregarProducto aumenta la lista en 1", async () => {
    const antes = (await obtenerProductos()).length;
    await agregarProducto(nuevo);
    expect((await obtenerProductos()).length).toBe(antes + 1);
});

test("CRUD-4: el producto creado aparece en la lista con los datos correctos", async () => {
    const lista = await agregarProducto({ ...nuevo, nombre: "Gas especial test", precio: 9999 });
    const creado = lista.find((p) => p.nombre === "Gas especial test");
    expect(creado).toBeDefined();
    expect(creado?.precio).toBe(9999);
});

// ── ACTUALIZAR ──
test("CRUD-5: actualizarProducto modifica el nombre del producto", async () => {
    const antes = (await obtenerProductos())[0];
    await actualizarProducto(antes.id, { nombre: "Nombre actualizado" });
    const despues = (await obtenerProductos()).find((p) => p.id === antes.id);
    expect(despues?.nombre).toBe("Nombre actualizado");
});

test("CRUD-6: actualizarProducto modifica el precio correctamente", async () => {
    const antes = (await obtenerProductos())[0];
    await actualizarProducto(antes.id, { precio: 99999 });
    const despues = (await obtenerProductos()).find((p) => p.id === antes.id);
    expect(despues?.precio).toBe(99999);
});

// ── ELIMINAR ──
test("CRUD-7: eliminarProducto reduce la lista en 1", async () => {
    const lista = await obtenerProductos();
    await eliminarProducto(lista[0].id);
    expect((await obtenerProductos()).length).toBe(lista.length - 1);
});

test("CRUD-8: el producto eliminado ya no aparece en la lista", async () => {
    const id = (await obtenerProductos())[0].id;
    await eliminarProducto(id);
    expect((await obtenerProductos()).find((p) => p.id === id)).toBeUndefined();
});