-- Función para manejar el nuevo usuario
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  -- 1. Crear Perfil
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url');

  -- 2. Insertar Parámetros de Costeo por Defecto
  INSERT INTO public.costing_params (user_id, slug, label, value_percent, description)
  VALUES
    (new.id, 'margin_variability', 'Margen de Error / Variabilidad', 0.10, 'Porcentaje aplicado sobre el Costo Total de Materia Prima.'),
    (new.id, 'fixed_costs', 'Costos Fijos / Gasto General', 0.40, 'Porcentaje aplicado sobre el Subtotal 1.'),
    (new.id, 'labor_cost', 'Mano de Obra', 0.50, 'Porcentaje aplicado sobre el Costo de Producción.'),
    (new.id, 'equipment_depreciation', 'Depreciación de Equipos', 0.125, 'Porcentaje aplicado sobre el Subtotal Precio de Venta.'),
    (new.id, 'profit', 'Utilidad / Ganancia', 0.25, 'Porcentaje de ganancia deseado.'),
    (new.id, 'taxes', 'Impuestos (IVA/IT)', 0.16, 'Porcentaje de impuestos aplicables sobre el precio sugerido.');

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger para ejecutar la función al crear un usuario en auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
