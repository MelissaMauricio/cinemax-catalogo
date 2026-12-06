// =====================================================================
// BASE DE DATOS (SQLite local con expo-sqlite)
// Tabla: titulos
// Funciona dentro de Expo Go y guarda los datos en el celular.
// =====================================================================
import * as SQLite from "expo-sqlite";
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
  en_mi_lista: number; // 0 = no, 1 = sí
};

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

function getDb() {
  if (!dbPromise) dbPromise = SQLite.openDatabaseAsync("cinemax.db");
  return dbPromise;
}

// Crea la tabla y sincroniza el catálogo (sin borrar "Mi lista").
export async function initDb() {
  const db = await getDb();

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS titulos (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      clave       TEXT UNIQUE NOT NULL,
      titulo      TEXT NOT NULL,
      tipo        TEXT NOT NULL,
      categoria   TEXT NOT NULL,
      anio        INTEGER,
      pais        TEXT,
      descripcion TEXT,
      poster      TEXT NOT NULL,
      banner      TEXT,
      en_mi_lista INTEGER NOT NULL DEFAULT 0
    );
  `);

  await db.withTransactionAsync(async () => {
    for (const t of CATALOGO) {
      await db.runAsync(
        `INSERT INTO titulos (clave, titulo, tipo, categoria, anio, pais, descripcion, poster, banner)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(clave) DO UPDATE SET
           titulo = excluded.titulo,
           tipo = excluded.tipo,
           categoria = excluded.categoria,
           anio = excluded.anio,
           pais = excluded.pais,
           descripcion = excluded.descripcion,
           poster = excluded.poster,
           banner = excluded.banner`,
        [t.clave, t.titulo, t.tipo, t.categoria, t.anio, t.pais, t.descripcion, t.poster, t.banner ?? null]
      );
    }
  });
}

// SELECT * : todos los títulos
export async function listarTitulos(): Promise<Titulo[]> {
  const db = await getDb();
  return db.getAllAsync<Titulo>("SELECT * FROM titulos ORDER BY titulo COLLATE NOCASE");
}

// SELECT con LIKE : búsqueda por título, categoría, tipo o país
export async function buscarTitulos(texto: string): Promise<Titulo[]> {
  const db = await getDb();
  const q = `%${texto.trim()}%`;
  return db.getAllAsync<Titulo>(
    `SELECT * FROM titulos
     WHERE titulo LIKE ? OR categoria LIKE ? OR tipo LIKE ? OR pais LIKE ?
     ORDER BY titulo COLLATE NOCASE`,
    [q, q, q, q]
  );
}

// UPDATE : agregar / quitar de "Mi lista"
export async function alternarMiLista(id: number) {
  const db = await getDb();
  await db.runAsync(
    "UPDATE titulos SET en_mi_lista = CASE en_mi_lista WHEN 1 THEN 0 ELSE 1 END WHERE id = ?",
    [id]
  );
}