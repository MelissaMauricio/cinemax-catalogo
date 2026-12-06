// =====================================================================
// GÉNEROS: se calculan solos a partir del campo "categoria" de cada título.
// Si agregan una categoría nueva en catalogo.ts, aparece sola en la lista.
// Aquí solo se "limpian" nombres compuestos para que la lista no sea enorme.
// =====================================================================
import { Titulo } from "./db/database";

const ALIAS: Record<string, string[]> = {
  "Romance escolar": ["Romance"],
  "Comedia romántica": ["Comedia", "Romance"],
  "Thriller psicológico": ["Thriller"],
  "Fantasía oscura": ["Fantasía"],
  Suspenso: ["Thriller"],
  Supervivencia: ["Terror"],
};

export function generosDe(t: Titulo): string[] {
  const partes = t.categoria.split("/").map((p) => p.trim());
  const out = new Set<string>();
  for (const p of partes) {
    (ALIAS[p] ?? [p]).forEach((g) => out.add(g));
  }
  return [...out];
}

// Lista de todos los géneros existentes con su cantidad, ordenados A-Z
export function listarGeneros(titulos: Titulo[]): { nombre: string; total: number }[] {
  const conteo = new Map<string, number>();
  for (const t of titulos) {
    for (const g of generosDe(t)) conteo.set(g, (conteo.get(g) ?? 0) + 1);
  }
  return [...conteo.entries()]
    .map(([nombre, total]) => ({ nombre, total }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}