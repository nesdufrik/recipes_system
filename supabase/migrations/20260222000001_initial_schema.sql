-- 1. PERFILES (Asociado a auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id uuid REFERENCES auth.users ON DELETE CASCADE NOT NULL PRIMARY KEY,
    full_name text,
    avatar_url text,
    theme_preference text DEFAULT 'light',
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

-- 2. PARÁMETROS DE COSTEO (Porcentajes editables por el usuario)
CREATE TABLE IF NOT EXISTS public.costing_params (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES auth.users ON DELETE CASCADE NOT NULL,
    slug text NOT NULL, -- ej: 'margin_variability', 'fixed_costs'
    label text NOT NULL,
    value_percent numeric(5,4) NOT NULL,
    description text,
    UNIQUE(user_id, slug)
);

-- 3. INGREDIENTES (El Almacén / Lista de precios)
CREATE TABLE IF NOT EXISTS public.ingredients (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES auth.users ON DELETE CASCADE NOT NULL,
    name text NOT NULL,
    purchase_unit text NOT NULL, -- ej: 'Kilo', 'Litro', 'Unidad'
    purchase_price numeric(10,2) NOT NULL,
    purchase_quantity numeric(10,3) DEFAULT 1,
    cost_per_base_unit numeric(10,5), -- (purchase_price / (purchase_quantity * factor_conversion))
    updated_at timestamp with time zone DEFAULT now()
);

-- 4. EQUIVALENCIAS DE MEDIDAS (Por Ingrediente)
CREATE TABLE IF NOT EXISTS public.unit_conversions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ingredient_id uuid REFERENCES public.ingredients(id) ON DELETE CASCADE NOT NULL,
    user_id uuid REFERENCES auth.users ON DELETE CASCADE NOT NULL,
    unit_name text NOT NULL, -- ej: '1 taza al ras', '1 cuchara colmada'
    grams_factor numeric(10,2) NOT NULL -- Valor en gramos o ml
);

-- 5. RECETAS (Cabecera)
CREATE TABLE IF NOT EXISTS public.recipes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES auth.users ON DELETE CASCADE NOT NULL,
    name text NOT NULL,
    yield_quantity numeric(10,2) NOT NULL DEFAULT 1,
    yield_unit text DEFAULT 'Unidades',
    unit_weight_gram numeric(10,2),
    difficulty text CHECK (difficulty IN ('Fácil', 'Media', 'Difícil', 'Muy Difícil')),
    procedure_text text,
    image_url text,
    created_at timestamp with time zone DEFAULT now()
);

-- 6. ITEMS DE RECETA (Ingredientes por receta)
CREATE TABLE IF NOT EXISTS public.recipe_items (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    recipe_id uuid REFERENCES public.recipes(id) ON DELETE CASCADE NOT NULL,
    ingredient_id uuid REFERENCES public.ingredients(id) ON DELETE RESTRICT NOT NULL,
    quantity_used numeric(10,3) NOT NULL,
    unit_used text NOT NULL,
    quantity_in_base_unit numeric(10,3) NOT NULL, -- Valor convertido a gramos/ml para el cálculo
    sort_order int DEFAULT 0
);
