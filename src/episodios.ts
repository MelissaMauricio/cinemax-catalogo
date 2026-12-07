// Episodios por temporada de cada serie.
// Clave = la misma "clave" del título en tu catálogo. Valor = cantidad de episodios de cada temporada.
// Ej: "breaking-bad": [7, 13, 13, 13, 16]  -> 5 temporadas.
// Si una clave no está aquí (películas, por ejemplo), no se muestra el selector.
export const TEMPORADAS: Record<string, number[]> = {
  "breaking-bad": [7, 13, 13, 13, 16],
  dexter: [12, 12, 12, 12, 12, 12, 12, 12],
  "death-note": [37],
  "tokyo-ghoul": [12, 12],
  hannibal: [13, 13, 13],
  "true-beauty": [16],
  you: [10, 10, 10, 10, 10],
  "promised-neverland": [12, 11],
  "devilman-crybaby": [10],
  "propuesta-laboral": [12],
};

// Listas de la pantalla de inicio (usa las claves de tu catálogo)
export const TOP10 = [
  "breaking-bad", "death-note", "dexter", "tokyo-ghoul", "hannibal",
  "devilman-crybaby", "you", "true-beauty", "promised-neverland", "propuesta-laboral",
];
// Títulos que quieras mostrar en "Pronto en salir" (además de los que tengan año futuro)
export const PRONTO: string[] = [];