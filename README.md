# Shelf — Next.js 16 + MSW 3

Demo moderna basada en el ejemplo oficial `with-msw` de Next.js. Combina un catálogo de libros, reseñas CRUD y un playground en vivo para controlar el comportamiento de la API mock.

## Stack

- Node.js `26.14.0` y npm `11.16.0`
- Next.js `16.5.3` con App Router
- React `19.3.1` y TypeScript `7.1.2`
- MSW `3.0.13` con `http`, `HttpResponse`, `setupWorker` y `setupServer`
- Zod para validación de requests y configuración
- Oxlint, Oxfmt, Vitest, Testing Library y Playwright

## Funcionalidades

- Catálogo con búsqueda por título, autor o descripción.
- Filtros por género y rating mínimo, ordenación y favoritos persistentes.
- Páginas de detalle con resumen y distribución de ratings.
- Creación, edición y eliminación de reseñas.
- Estados de carga, vacío, éxito y error.
- Playground con latencia de 0–3000 ms, fallos HTTP 500/red, reinicio y registro de peticiones.
- MSW activo tanto en el servidor para el bootstrap SSR como en el navegador mediante Service Worker.
- Diseño responsive, accesible y con soporte para movimiento reducido.

## Puesta en marcha

```bash
nvm use
npm ci
npm run dev
```

Abre `http://localhost:3000`.

MSW está habilitado por defecto mediante:

```bash
NEXT_PUBLIC_ENABLE_MSW_MOCK=true
```

Si se desactiva o falla el arranque, la aplicación muestra una pantalla explicativa en lugar de usar datos locales silenciosamente.

El archivo `public/mockServiceWorker.js` se genera automáticamente durante `npm install`. Para regenerarlo:

```bash
npx msw init public/ --save
```

## Scripts

```bash
npm run dev          # Servidor de desarrollo
npm run build        # Build de producción
npm run start        # Servidor de producción
npm run typecheck    # next typegen + TypeScript
npm run lint         # Oxlint
npm run format       # Oxfmt en modo escritura
npm run format:check # Comprobación de formato
npm test             # Pruebas unitarias, integración y componentes
npm run e2e          # Playwright contra next start
npm run check        # Formato, lint, tipos y unitarias
npm run audit        # Auditoría npm
```

## Arquitectura

- `next.config.ts` incluye un alias de Turbopack hacia la exportación `msw/browser`, que MSW 3 marca como no disponible bajo la condición `node`.
- `instrumentation.ts` registra MSW en Node para interceptar el fetch SSR de `https://mock.api/api/bootstrap`.

- `src/app/msw-provider.tsx` inicia el Service Worker antes de habilitar mutaciones en el navegador.
- `src/app/app-provider.tsx` mantiene el estado de la demo, las mutaciones, los favoritos y la configuración del playground.
- `mocks/handlers.ts` contiene los endpoints compartidos entre navegador y servidor.
- `mocks/db.ts` implementa la base de datos en memoria, filtros, ordenación y agregados de rating.
- `mocks/runtime.ts` aplica latencia, fallos simulados y el registro limitado a 50 peticiones.
- `mocks/validation.ts` define los contratos de validación con Zod.

### API mock

| Método    | Endpoint                   | Descripción                         |
| --------- | -------------------------- | ----------------------------------- |
| GET       | `/api/bootstrap`           | Estado inicial y configuración      |
| GET       | `/api/books`               | Búsqueda, filtros y ordenación      |
| GET       | `/api/books/:slug`         | Libro, reseñas y resumen de ratings |
| POST      | `/api/books/:slug/reviews` | Crear reseña                        |
| PATCH     | `/api/reviews/:id`         | Editar reseña                       |
| DELETE    | `/api/reviews/:id`         | Eliminar reseña                     |
| GET/PATCH | `/api/mocks/config`        | Consultar o cambiar comportamiento  |
| GET       | `/api/mocks/requests`      | Registro de peticiones              |
| POST      | `/api/mocks/reset`         | Restaurar seed, configuración y log |

Los datos mock se reinician al recargar. Solo los favoritos se conservan en `localStorage`.

## Pruebas

La suite cubre:

- Filtros, ordenación y relevancia.
- Agregados de rating y validaciones.
- Handlers MSW, CRUD y modos de fallo.
- Componentes de catálogo, reseñas y playground.
- Flujos E2E en Chromium, incluyendo mobile a 375 px.

## Créditos

Basado en el [ejemplo oficial with-msw de Next.js](https://github.com/vercel/next.js/tree/canary/examples/with-msw) y en la documentación de [MSW](https://mswjs.io/docs). Las portadas SVG son ilustraciones originales creadas para esta demo.
