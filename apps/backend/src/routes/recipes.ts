import { Hono } from 'hono';
import { db } from '../db/db.js';
import { recipes, recipeItems } from '../db/schema.js';
import { requireAuth } from '../middleware/auth.js';
import { eq } from 'drizzle-orm';

const app = new Hono<{ Variables: { user: any, session: any } }>();

app.use('*', requireAuth);

// Obtener todas las recetas (básicas, sin items)
app.get('/', async (c) => {
  const user = c.get('user');
  const allRecipes = await db.query.recipes.findMany({
    where: eq(recipes.userId, user.id),
    orderBy: (recipes, { desc }) => [desc(recipes.createdAt)]
  });
  return c.json(allRecipes);
});

// Obtener receta completa por ID
app.get('/:id', async (c) => {
  const id = c.req.param('id');
  const user = c.get('user');
  
  const recipe = await db.query.recipes.findFirst({
    where: eq(recipes.id, id),
    with: {
      recipeItems: {
        with: {
          ingredient: true
        }
      }
    }
  });

  if (!recipe) return c.json({ error: 'Not found' }, 404);

  // Mapear de `ingredient` (Drizzle) a `ingredients` (que espera el Frontend)
  const mappedRecipe = {
      ...recipe,
      recipe_items: recipe.recipeItems?.map((item: any) => ({
        ...item,
        ingredients: item.ingredient
      }))
  };

  return c.json(mappedRecipe);
});

// Crear receta
app.post('/', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();
  
  const [created] = await db.insert(recipes).values({
    ...body,
    userId: user.id
  }).returning();
  
  return c.json(created, 201);
});

// Actualizar receta
app.put('/:id', async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json();
  
  const [updated] = await db.update(recipes)
    .set({ ...body })
    .where(eq(recipes.id, id))
    .returning();
    
  return c.json(updated);
});

// Eliminar receta
app.delete('/:id', async (c) => {
  const id = c.req.param('id');
  await db.delete(recipes).where(eq(recipes.id, id));
  return new Response(null, { status: 204 });
});

// Sincronizar (Reemplazar) todos los items de una receta de forma atómica
app.post('/:id/sync-items', async (c) => {
  const recipeId = c.req.param('id');
  const items = await c.req.json(); // Array de items
  
  await db.transaction(async (tx) => {
    // 1. Eliminar existentes
    await tx.delete(recipeItems).where(eq(recipeItems.recipeId, recipeId));
    
    // 2. Insertar nuevos en masa si hay alguno
    if (items && items.length > 0) {
      const mappedItems = items.map((i: any) => ({
        recipeId: recipeId,
        ingredientId: i.ingredient_id || i.ingredientId, // Por si llega en camel o snake
        quantityUsed: String(i.quantity_used || i.quantityUsed),
        unitUsed: String(i.unit_used || i.unitUsed),
        quantityInBaseUnit: String(i.quantity_in_base_unit || i.quantityInBaseUnit),
        sortOrder: Number(i.sort_order || i.sortOrder || 0)
      }));
      await tx.insert(recipeItems).values(mappedItems);
    }
  });

  return c.json({ success: true });
});

// Añadir/Actualizar item (Upsert equivalente)
app.post('/items', async (c) => {
  const body = await c.req.json();
  
  // Drizzle postgres no soporta upsert directo con PK generada fácilmente a menos que usemos ON CONFLICT
  // Evaluamos de forma sencilla: si tiene ID y no es string vacia hacemos update.
  if (body.id) {
    const [updated] = await db.update(recipeItems)
      .set(body)
      .where(eq(recipeItems.id, body.id))
      .returning();
    return c.json(updated);
  } else {
    // Es posible que el ID sea autogenerado, así que omitimos si está vacío
    const { id, ...dataToInsert } = body;
    const [inserted] = await db.insert(recipeItems).values(dataToInsert).returning();
    return c.json(inserted, 201);
  }
});

// Eliminar item de receta
app.delete('/items/:itemId', async (c) => {
  const itemId = c.req.param('itemId');
  await db.delete(recipeItems).where(eq(recipeItems.id, itemId));
  return new Response(null, { status: 204 });
});

export default app;
