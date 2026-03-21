---
trigger: always_on
---

# DOMAIN CONTEXT: SISTEMA DE RECETAS ESTÁNDAR Y COSTOS

## RESUMEN DEL PROYECTO

Es una aplicación SaaS (Multi-tenant) para la gestión de "Recetas Estándar y Costos de Producción"[cite: 5]. El objetivo principal es reemplazar hojas de cálculo/Word complejas. Cada usuario gestiona sus propios ingredientes, recetas y parámetros de costo. El sistema recalcula automáticamente los costos de todas las recetas si el precio de un ingrediente en el almacén cambia.

## REGLAS DE NEGOCIO (EL ALGORITMO DE COSTOS)

El sistema debe calcular los precios de venta sugeridos siguiendo ESTRICTAMENTE esta cascada matemática en el frontend (usando Pinia/Services):

1.  **Costo Total Materia Prima (CTMP):** Suma del costo de cada ingrediente usado en la receta.
    - _Cálculo de línea:_ `(quantity_in_base_unit * cost_per_base_unit)`
2.  **Costos Variables (Margen de Error):** % aplicado sobre el CTMP (Default 10%).
3.  **Subtotal 1:** CTMP + Costos Variables.
4.  **Costos Fijos (Gasto General):** % aplicado sobre Subtotal 1 (Default 40%).
5.  **Costo de Producción:** Subtotal 1 + Costos Fijos.
6.  **Costo Mano de Obra:** % aplicado sobre el Costo de Producción (Default 50%).
7.  **Subtotal Precio de Venta:** Costo de Producción + Mano de Obra.
8.  **Depreciación de Equipos:** % aplicado sobre el Subtotal Precio de Venta (Default 12.5%).
9.  **Utilidad:** % aplicado sobre el Subtotal Precio de Venta (Default 25%).
10. **Precio de Venta Sugerido:** Suma de (Subtotal Precio de Venta + Depreciación + Utilidad).
11. **Precio de Venta Unitario:** Dividir el Precio de Venta Sugerido entre la cantidad producida. Este precio se redondea a 0 decimales.
12. **Impuestos (IVA/IT):** % aplicado sobre el Precio de Venta Unitario (Default 16%).
13. **Precio de Venta Final (PVP):** Precio Venta Unitario + Impuestos.

---

## ESQUEMA DE BASE DE DATOS (SUPABASE POSTGRESQL 16)

La base de datos utiliza Row Level Security (RLS) en TODAS las tablas. Los usuarios solo pueden interactuar con las filas donde `user_id = auth.uid()`.

### Tablas y Relaciones

```sql
-- 1. PERFILES (Asociado a auth.users)
CREATE TABLE public.profiles (
id uuid references auth.users on delete cascade not null primary key,
full_name text,
avatar_url text,
theme_preference text default 'light',
created_at timestamp with time zone default now(),
updated_at timestamp with time zone default now()
);

-- 2. PARÁMETROS DE COSTEO (Porcentajes editables por el usuario)
CREATE TABLE public.costing_params (
id uuid primary key default gen_random_uuid(),
user_id uuid references auth.users on delete cascade not null,
slug text not null, -- ej: 'margin_variability', 'fixed_costs'
label text not null,
value_percent numeric(5,4) not null,
description text
);

-- 3. EQUIVALENCIAS DE MEDIDAS (Basado en Categorías)
CREATE TABLE public.unit_conversions (
id uuid primary key default gen_random_uuid(),
user_id uuid references auth.users on delete cascade not null,
category text not null, -- ej: 'HARINAS', 'AZÚCARES', 'LÍQUIDOS'
unit_name text not null, -- ej: '1 taza al ras', '1 cuchara colmada'
grams_factor numeric(10,2) not null -- Valor en gramos o ml
);

-- 4. INGREDIENTES (El Almacén / Lista de precios)
CREATE TABLE public.ingredients (
id uuid primary key default gen_random_uuid(),
user_id uuid references auth.users on delete cascade not null,
name text not null,
conversion_category text not null, -- Enlace lógico con unit_conversions.category
purchase_unit text not null, -- ej: 'Kilo', 'Litro', 'Unidad'
purchase_price numeric(10,2) not null,
purchase_quantity numeric(10,3) default 1,
cost_per_base_unit numeric(10,5), -- (purchase_price / (purchase_quantity \* factor_conversion))
updated_at timestamp with time zone default now()
);

-- 5. RECETAS (Cabecera)
CREATE TABLE public.recipes (
id uuid primary key default gen_random_uuid(),
user_id uuid references auth.users on delete cascade not null,
name text not null,
yield_quantity numeric(10,2) not null default 1,
yield_unit text default 'Unidades',
unit_weight_gram numeric(10,2),
difficulty text check (difficulty in ('Fácil', 'Media', 'Difícil', 'Muy Difícil')),
procedure_text text,
image_url text,
created_at timestamp with time zone default now()
);

-- 6. ITEMS DE RECETA (Ingredientes por receta)
CREATE TABLE public.recipe_items (
id uuid primary key default gen_random_uuid(),
recipe_id uuid references public.recipes(id) on delete cascade,
ingredient_id uuid references public.ingredients(id),
quantity_used numeric(10,3) not null,
unit_used text not null,
quantity_in_base_unit numeric(10,3) not null, -- Valor convertido a gramos/ml para el cálculo
sort_order int default 0
);
```

### Triggers y Automatización de Registro

Cuando un usuario se registra en `auth.users`, un Trigger de base de datos (`handle_new_user`) se ejecuta automáticamente para:

1. Crear su registro en `public.profiles`.
2. Insertar los porcentajes por defecto en `public.costing_params` (10% variables, 40% fijos, etc.).
3. Insertar la tabla estándar de `public.unit_conversions` categorizada. Ejemplos de inserción:
   - Categoría `'HARINAS'`: '1 taza al ras' = 200g, '1 taza llena' = 250g, '1 cuchara al ras' = 10.
   - Categoría `'AZÚCARES'`: '1 taza al ras' = 250g, '1 taza llena' = 275.
   - Categoría `'FÉCULAS'`: '1 taza al ras' = 140g, '1 taza llena' = 160.

---

## DIRECTRICES DE UI/UX Y FORMULARIOS

Para garantizar una experiencia fluida y evitar "el infierno de Word", el frontend debe seguir estas reglas estrictas:

### 1. Manejo de Formularios (Stack Requirement)

- **Librerías:** Todos los formularios DEBEN construirse utilizando `vee-validate` (Composition API `useForm`) y `zod` para la validación estricta de esquemas.
- **Componentes UI:** Utilizar exclusivamente los componentes de formularios de Shadcn-vue (`Form`, `FormField`, `FormItem`, `FormLabel`, `FormControl`, `FormMessage`).
- **Estados de carga:** Los botones de "Guardar" deben tener un estado de `loading` (spinner o deshabilitado) mientras el `Service.ts` ejecuta la mutación en Supabase.
- **Notificaciones:** El resultado de cada acción de formulario (éxito o error) debe comunicarse al usuario usando el componente `Toast` de Shadcn-vue.

### 2. UX de "Crear / Editar Receta"

- **Reactividad Inmediata:** Los cálculos de la "Cascada de Costos" deben ser computados (`computed` properties en Vue) para que, al agregar un ingrediente o cambiar su cantidad, el "Precio de Venta Sugerido" se actualice en tiempo real sin recargar la página.
- **Selección de Ingredientes (Autocomplete):** El input para agregar ingredientes a la receta no debe ser un Select nativo, sino un componente tipo Combobox (Shadcn Popover + Command) con búsqueda en tiempo real, ya que el inventario puede crecer mucho.
- **Dropdowns Inteligentes de Unidades:** Al seleccionar un ingrediente, el dropdown de "Unidad de Medida" (`unit_used`) DEBE filtrar sus opciones leyendo la `conversion_category` del ingrediente y mostrando solo las unidades aplicables desde la tabla `unit_conversions` (además de los estándar 'Gramos' o 'Kilos').

### 3. UX de "Almacén / Inventario"

- Al registrar un nuevo ingrediente, el campo "Comportamiento / Categoría" debe ser un `<Select>` con valores cerrados y hardcodeados en el frontend (ej: 'HARINAS', 'AZÚCARES', 'LÍQUIDOS', 'GRASAS', 'OTROS') para asegurar el cruce exacto con la base de datos de conversiones.
