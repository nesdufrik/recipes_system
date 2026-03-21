# Plan de Trabajo: Sistema de Recetas y Costos

## ✅ Tareas Realizadas

### 1. Infraestructura y Arquitectura

- [x] Configuración inicial de Vue 3, TypeScript y Vite.
- [x] Implementación de Tailwind CSS 4.0.
- [x] Integración de Shadcn-vue y Lucide Icons.
- [x] Arquitectura modular basada en dominios (`src/modules/`).
- [x] Configuración de Alias `@` en Vite y TS.
- [x] Layout principal con componente `Sidebar` oficial de Shadcn-vue.

### 2. Base de Datos (Supabase)

- [x] Diseño del esquema relacional (Profiles, Ingredients, Recipes, Items, Params, Conversions).
- [x] Sistema de migraciones en `supabase/migrations/`.
- [x] Row Level Security (RLS) habilitado en todas las tablas.
- [x] Trigger `handle_new_user` para automatización de perfiles y parámetros por defecto.
- [x] Generación de tipos TypeScript para la base de datos.

### 3. Módulo de Autenticación

- [x] Auth Store en Pinia con persistencia de sesión.
- [x] Router Guards para protección de rutas privadas.
- [x] Vista de Registro con validación `Zod` y `vee-validate`.
- [x] Vista de Login funcional.
- [x] Integración con metadatos de usuario (Full Name).

### 4. Módulo de Ingredientes (Almacén)

- [x] `IngredientsService` para CRUD completo.
- [x] Vista de listado con estados de carga.
- [x] Formulario de creación/edición en Dialog (Modal).
- [x] Categorización de ingredientes para futuras conversiones.

### 5. Módulo de Recetas

- [x] `RecipesService` para gestión de maestro-detalle.
- [x] Composable `useCosting` con el algoritmo de cascada de costos (domain.md).
- [x] Vista de listado de recetas con previsualización.
- [x] Formulario avanzado de recetas con:
  - [x] Selección de ingredientes vía Combobox (Command).
  - [x] Edición de cantidades en tiempo real.
  - [x] Cálculo automático de costos y márgenes.

---

## 🚀 Tareas Pendientes

### Prioridad Alta (Core Business)

- [x] **Lógica de Conversión de Unidades:** Integrar el factor `grams_factor` en el formulario de recetas para que si uso "1 taza de harina", el costo se calcule sobre los gramos reales.
- [x] **Módulo de Parámetros de Costeo:** Crear interfaz para que el usuario edite sus porcentajes (Utilidad, IVA, Mano de obra, etc.).
- [ ] **Búsqueda y Filtrado Real:** Implementar la lógica de búsqueda en las tablas de ingredientes y recetas.

### Prioridad Media (UX & Reportes)

- [x] **Dashboard Principal:** Vista con KPIs (Receta más cara, Receta con más margen, Valor total del almacén).
- [x] **Ficha Técnica (PDF):** Generar reporte descargable de la receta con su desglose de costos (usando `jspdf`, diseño financiero y auto-paginación paso a paso).
- [x] **Gestión de Imágenes:** Implementar subida de fotos a Supabase Storage para las recetas.

### Prioridad Baja (Mantenimiento)

- [ ] **Unit Testing:** Pruebas unitarias para el algoritmo de costos con Vitest.
- [ ] **Modo Oscuro:** Ajustar colores para compatibilidad total con el tema oscuro de Shadcn.
- [ ] **Paginación:** Implementar paginación en el listado de ingredientes si el volumen crece.
