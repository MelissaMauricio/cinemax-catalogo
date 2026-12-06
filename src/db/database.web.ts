// =====================================================================
// BASE DE DATOS PARA LA VERSIÓN WEB (computadora / navegador)
// En el celular se usa SQLite (database.ts). En el navegador SQLite no
// está disponible en Expo Go, así que aquí se usa el mismo catálogo en
// memoria y "Mi lista" se guarda en el almacenamiento del navegador.
// Expone las MISMAS funciones, por eso App.tsx no cambia.
// =====================================================================
import { CATALOGO } from "../data/catalogo";

export type Titulo = {
  id: number;
  clave: string;
  titulo: string;
  tipo: string;
  categoria: string;
  anio: number;
  pais: string;
  descripcion: string;
  poster: string;
  banner: string | null;
  en_mi_lista: number;
};

const KEY = "cinemax_mi_lista";
const store: any = (globalThis as any).localStorage;
let lista = new Set<string>();

const base: Titulo[] = CATALOGO.map((t, i) => ({
  id: i + 1,
  clave: t.clave,
  titulo: t.titulo,
  tipo: t.tipo,
  categoria: t.categoria,
  anio: t.anio,
  pais: t.pais,
  descripcion: t.descripcion,
  poster: t.poster,
  banner: t.banner ?? null,
  en_mi_lista: 0,
}));

function guardar() {
  try {
    store?.setItem(KEY, JSON.stringify([...lista]));
  } catch {}
}

function todos(): Titulo[] {
  return base
    .map((t) => ({ ...t, en_mi_lista: lista.has(t.clave) ? 1 : 0 }))
    .sort((a, b) => a.titulo.localeCompare(b.titulo, "es"));
}

export async function initDb() {
  try {
    const raw = store?.getItem(KEY);
    lista = new Set<string>(raw ? JSON.parse(raw) : []);
  } catch {
    lista = new Set<string>();
  }
}

export async function listarTitulos(): Promise<Titulo[]> {
  return todos();
}

export async function buscarTitulos(texto: string): Promise<Titulo[]> {
  const q = texto.trim().toLowerCase();
  return todos().filter((t) =>
    [t.titulo, t.categoria, t.tipo, t.pais].some((v) => (v ?? "").toLowerCase().includes(q))
  );
}

export async function alternarMiLista(id: number) {
  const t = base.find((x) => x.id === id);
  if (!t) return;
  if (lista.has(t.clave)) lista.delete(t.clave);
  else lista.add(t.clave);
  guardar();
}