import { Hono } from 'hono';
import { db } from '../db/db.js';
import { recipes, ingredients } from '../db/schema.js';
import { requireAuth } from '../middleware/auth.js';
import { eq, desc } from 'drizzle-orm';
import { count } from 'drizzle-orm';

const app = new Hono<{ Variables: { user: any, session: any } }>();

app.use('*', requireAuth);

app.get('/stats', async (c) => {
  const user = c.get('user');
  
  // Total de recetas
  const [{ value: recipesCount }] = await db
    .select({ value: count() })
    .from(recipes)
    .where(eq(recipes.userId, user.id));

  // Total de ingredientes
  const [{ value: ingredientsCount }] = await db
    .select({ value: count() })
    .from(ingredients)
    .where(eq(ingredients.userId, user.id));

  // Últimas 5 recetas
  const recentRecipes = await db.query.recipes.findMany({
    where: eq(recipes.userId, user.id),
    columns: {
        id: true,
        name: true,
        difficulty: true,
        yieldQuantity: true,
        yieldUnit: true,
        createdAt: true
    },
    orderBy: [desc(recipes.createdAt)],
    limit: 5
  });

  // Los 5 ingredientes más caros
  const topExpensiveIngredients = await db.query.ingredients.findMany({
    where: eq(ingredients.userId, user.id),
    columns: {
        id: true,
        name: true,
        purchasePrice: true,
        purchaseUnit: true,
        costPerBaseUnit: true
    },
    orderBy: [desc(ingredients.costPerBaseUnit)],
    limit: 5
  });

  return c.json({
    totalRecipes: recipesCount,
    totalIngredients: ingredientsCount,
    recentRecipes,
    topExpensiveIngredients
  });
});

export default app;
