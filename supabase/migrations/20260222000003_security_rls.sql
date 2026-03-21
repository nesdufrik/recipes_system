-- Habilitar RLS en todas las tablas
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.costing_params ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.unit_conversions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_items ENABLE ROW LEVEL SECURITY;

-- 1. Políticas para Profiles
CREATE POLICY "Users can view their own profile" ON public.profiles
FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON public.profiles
FOR UPDATE USING (auth.uid() = id);

-- 2. Políticas para Costing Params
CREATE POLICY "Users can manage their own costing params" ON public.costing_params
FOR ALL TO authenticated USING (auth.uid() = user_id);

-- 3. Políticas para Unit Conversions
CREATE POLICY "Users can manage their own unit conversions" ON public.unit_conversions
FOR ALL TO authenticated USING (auth.uid() = user_id);

-- 4. Políticas para Ingredients
CREATE POLICY "Users can manage their own ingredients" ON public.ingredients
FOR ALL TO authenticated USING (auth.uid() = user_id);

-- 5. Políticas para Recipes
CREATE POLICY "Users can manage their own recipes" ON public.recipes
FOR ALL TO authenticated USING (auth.uid() = user_id);

-- 6. Políticas para Recipe Items (vía receta)
CREATE POLICY "Users can manage their own recipe items" ON public.recipe_items
FOR ALL TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.recipes r
    WHERE r.id = public.recipe_items.recipe_id
    AND r.user_id = auth.uid()
  )
);
