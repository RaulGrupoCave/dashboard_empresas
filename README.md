# Flujo de Pagos · Control Ejecutivo

Plataforma de control de flujo de pagos para dos empresas: dashboards, matriz de pagos
(proyecto × 12 meses), registro de gastos por rubro y administración de proyectos.

**Stack:** Vite · React · TypeScript · Tailwind CSS v4 · pnpm · Netlify (Functions + Blobs)

## Usuarios y permisos

| Usuario         | Permiso                         | Qué ve                                  |
| --------------- | ------------------------------- | --------------------------------------- |
| `Administrador` | Crear, actualizar y eliminar    | Todo: ambas empresas y todas las vistas |
| `Empresa 1`     | Solo lectura                    | Únicamente el Dashboard de la Empresa 1 |
| `Empresa 2`     | Solo lectura                    | Únicamente el Dashboard de la Empresa 2 |

Los permisos se aplican **en el servidor** (`netlify/functions/api.mts`): un usuario de empresa
recibe solo los datos de su empresa y cualquier intento de escritura que no venga del
administrador se rechaza. Las contraseñas no están en el código: son variables de entorno.

| Variable            | Para qué sirve                                               |
| ------------------- | ------------------------------------------------------------ |
| `AUTH_SECRET`       | Firma las sesiones. Texto largo y aleatorio (32+ caracteres) |
| `ADMIN_PASSWORD`    | Contraseña de `Administrador`                                |
| `EMPRESA1_PASSWORD` | Contraseña de `Empresa 1`                                    |
| `EMPRESA2_PASSWORD` | Contraseña de `Empresa 2`                                    |

## Desarrollo local

```bash
pnpm install
pnpm dev          # http://localhost:5173
```

Las contraseñas locales están en `.env` (no se sube a git; use `.env.example` como plantilla).
Los datos locales se guardan en `.netlify/blobs-serve/` — borre esa carpeta para volver al flujo inicial.

Otros comandos: `pnpm build` (compila a `dist/`), `pnpm typecheck`.

## Ramas

- **`main`** → producción. Cada push a `main` genera un deploy en Netlify.
- **`dev`** → trabajo diario. `netlify.toml` cancela los builds de cualquier rama que no sea
  `main` y de los pull requests, así que subir cambios a `dev` **no consume créditos**.

Para publicar: fusionar `dev` en `main`.

```bash
git checkout main && git merge dev && git push && git checkout dev
```

## Publicar en Netlify (primera vez)

1. Subir el repositorio a GitHub (ramas `main` y `dev`).
2. `netlify login` y luego `netlify init` → *Create & configure a new project*, rama de producción `main`.
   La configuración de build ya está en `netlify.toml`.
3. Cargar las 4 variables de entorno (panel de Netlify → *Project configuration → Environment variables*,
   o `netlify env:set NOMBRE valor`).
4. Hacer un deploy de `main`. La primera vez que alguien entra, se carga el flujo inicial de 13 proyectos.

## Estructura

```
netlify/functions/api.mts   API: login, sesión, lectura y escritura (Netlify Blobs)
shared/                     Tipos y datos iniciales compartidos por web y servidor
src/lib/                    Cálculos, formato, exportación CSV, cliente de la API
src/components/             Piezas de interfaz, gráficos SVG, matriz y modales
src/views/                  Login, Dashboard, Matriz, Gastos, Detalle, Proyectos, Datos
src/store.tsx               Estado global: datos, permisos, navegación
src/index.css               Tailwind v4: tokens de diseño (@theme) y tablas
```
