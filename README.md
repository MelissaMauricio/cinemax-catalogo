# 🎬 CINEMAX — Catálogo de películas y series

Aplicación móvil (y web) hecha con **Expo + React Native + TypeScript** que muestra un catálogo de
películas, series, anime y doramas con diseño elegante en negro y dorado. Pensada para verse bien tanto
en el celular como en la computadora.

> Proyecto académico — Ingeniería en Computación y Sistemas.

## ✨ Funcionalidades

- Carrusel de portada con títulos destacados (avanza solo y se puede deslizar).
- Filtro por **género** con lista desplegable.
- **Búsqueda** por título, categoría, tipo o país.
- **Mi lista**: guardar y quitar títulos favoritos.
- Pantalla de **detalle** con tipo, género, año, país y sinopsis.
- Diseño **responsive**: celular, tablet y computadora.
- Base de datos local con **SQLite**.

## 🧰 Tecnologías

| Parte | Herramienta |
|---|---|
| Framework | Expo (SDK 58) + React Native |
| Lenguaje | TypeScript |
| Base de datos | SQLite (`expo-sqlite`) |
| Tipografías | Cinzel Decorative y Cormorant Garamond (`@expo-google-fonts`) |
| Degradados e íconos | `expo-linear-gradient`, `@expo/vector-icons` |
| Web | `react-native-web` |

## 🚀 Cómo ejecutarlo

Requisitos: [Node.js](https://nodejs.org) (versión LTS) y la app **Expo Go** en el celular.

```bash
# 1. Clonar el repositorio
git clone <URL-DEL-REPOSITORIO>
cd <NOMBRE-DE-LA-CARPETA>

# 2. Instalar dependencias
npm install

# 3a. Abrir en el celular (escanear el QR con Expo Go)
npx expo start -c

# 3b. Abrir en la computadora (navegador)
npx expo start --web
```

> El celular y la computadora deben estar en la **misma red Wi-Fi**. Si el QR no conecta, usa
> `npx expo start --tunnel`.

## 🗂️ Estructura del proyecto

```
├── App.tsx                  # Pantallas y diseño de la app
├── app.json                 # Nombre, ícono y configuración de Expo
├── assets/
│   ├── posters/             # Imágenes de las portadas
│   └── icon.png ...         # Íconos de la app
└── src/
    ├── theme.ts             # Colores, tipografías y nombre de la app
    ├── generos.ts           # Cálculo de la lista de géneros
    ├── data/catalogo.ts     # Catálogo de títulos (datos + imágenes)
    └── db/
        ├── database.ts      # Base de datos SQLite (celular)
        └── database.web.ts  # Versión para navegador
```

## 🗄️ Base de datos

Tabla `titulos`:

| Campo | Tipo | Descripción |
|---|---|---|
| id | INTEGER (PK) | Identificador autoincremental |
| clave | TEXT (único) | Identificador del título / nombre de la imagen |
| titulo | TEXT | Nombre |
| tipo | TEXT | Anime, K-Drama, J-Drama, Serie o Película |
| categoria | TEXT | Género(s), por ejemplo `Romance / Drama` |
| anio | INTEGER | Año de estreno |
| pais | TEXT | País de origen |
| descripcion | TEXT | Sinopsis |
| poster | TEXT | Imagen de portada |
| banner | TEXT | Imagen alternativa (opcional) |
| en_mi_lista | INTEGER | 1 si está en "Mi lista", 0 si no |

En el celular se usa SQLite. En el navegador, que no soporta SQLite en Expo Go, se usa el mismo catálogo
en memoria y "Mi lista" se guarda en el navegador.

## ➕ Cómo agregar una película o serie

1. Guardar la imagen en `assets/posters/` (por ejemplo `mi-serie.jpg`).
2. En `src/data/catalogo.ts`, registrarla dentro de `IMAGENES`:
   `"mi-serie": require("../../assets/posters/mi-serie.jpg"),`
3. Agregar su bloque dentro de la lista `CATALOGO` (clave, título, tipo, categoría, año, país, sinopsis).

Al abrir la app, los datos se sincronizan solos con la base de datos y no se pierde "Mi lista".

## 🎨 Personalización

- **Colores, tipografías y nombre:** `src/theme.ts`.
- **Títulos del carrusel:** lista `DESTACADOS` al inicio de `App.tsx`.

## 👥 Integrantes

- Melissa
- Carlos
- Bryan
- Alejandro
