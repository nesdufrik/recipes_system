import { Hono } from 'hono';
import { db } from '../db/db.js';
import { ingredients, unitConversions } from '../db/schema.js';
import { requireAuth } from '../middleware/auth.js';
import { eq } from 'drizzle-orm';

const app = new Hono<{ Variables: { user: any, session: any } }>();

app.use('*', requireAuth);

// Obtener todos los ingredientes con conversiones
app.get('/', async (c) => {
  const user = c.get('user');
  const allIngredients = await db.query.ingredients.findMany({
    where: eq(ingredients.userId, user.id),
    with: {
      unitConversions: true
    },
    orderBy: (ingredients, { asc }) => [asc(ingredients.name)]
  });
  return c.json(allIngredients);
});

// Crear ingrediente
app.post('/', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();
  
  const [created] = await db.insert(ingredients).values({
    ...body,
    userId: user.id
  }).returning();
  
  return c.json(created, 201);
});

// Actualizar ingrediente
app.put('/:id', async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json();
  
  const [updated] = await db.update(ingredients)
    .set({ ...body, updatedAt: new Date() })
    .where(eq(ingredients.id, id))
    .returning();
    
  return c.json(updated);
});

// Eliminar ingrediente
app.delete('/:id', async (c) => {
  const id = c.req.param('id');
  await db.delete(ingredients).where(eq(ingredients.id, id));
  return new Response(null, { status: 204 });
});

export default app;
