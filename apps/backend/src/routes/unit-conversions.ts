import { Hono } from 'hono';
import { db } from '../db/db.js';
import { unitConversions } from '../db/schema.js';
import { requireAuth } from '../middleware/auth.js';
import { eq } from 'drizzle-orm';

const app = new Hono<{ Variables: { user: any, session: any } }>();

app.use('*', requireAuth);

// Cargar todas las conversiones de un ingrediente especifico
app.get('/ingredient/:ingredientId', async (c) => {
  const user = c.get('user');
  const ingredientId = c.req.param('ingredientId');
  const conversions = await db.query.unitConversions.findMany({
    where: eq(unitConversions.ingredientId, ingredientId),
    orderBy: (conversions, { asc }) => [asc(conversions.unitName)]
  });
  return c.json(conversions);
});

// Crear unit_conversion
app.post('/', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();
  
  const [created] = await db.insert(unitConversions).values({
    ...body,
    userId: user.id
  }).returning();
  
  return c.json(created, 201);
});

// Eliminar unit_conversion
app.delete('/:id', async (c) => {
  const id = c.req.param('id');
  await db.delete(unitConversions).where(eq(unitConversions.id, id));
  return new Response(null, { status: 204 });
});

export default app;
