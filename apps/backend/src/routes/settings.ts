import { Hono } from 'hono';
import { db } from '../db/db.js';
import { costingParams, user as usersTable } from '../db/schema.js';
import { requireAuth } from '../middleware/auth.js';
import { eq } from 'drizzle-orm';

const app = new Hono<{ Variables: { user: any, session: any } }>();

app.use('*', requireAuth);

// Perfiles para el store.auth
app.get('/me', async (c) => {
  const user = c.get('user');
  
  // Ahora usamos la tabla "user" directamente creada por Better-Auth
  const userProfile = await db.query.user.findFirst({
    where: eq(usersTable.id, user.id)
  });
  
  return c.json(userProfile);
});

// Obtener parámetros de costeo
app.get('/costing', async (c) => {
  const user = c.get('user');
  let currentParams = await db.query.costingParams.findMany({
    where: eq(costingParams.userId, user.id),
    orderBy: (p, { asc }) => [asc(p.slug)]
  });

  // Si no hay parámetros (usuario nuevo), los insertamos auto
  if (currentParams.length === 0) {
    const defaultParams = [
      { userId: user.id, slug: 'margin_variability', label: 'Margen de Variabilidad', valuePercent: '0.1000' },
      { userId: user.id, slug: 'fixed_costs', label: 'Costos Fijos', valuePercent: '0.4000' },
      { userId: user.id, slug: 'labor_cost', label: 'Costo de Mano de Obra', valuePercent: '0.5000' },
      { userId: user.id, slug: 'equipment_depreciation', label: 'Depreciación de Equipos', valuePercent: '0.1250' },
      { userId: user.id, slug: 'profit', label: 'Utilidad Esperada', valuePercent: '0.2500' },
      { userId: user.id, slug: 'taxes', label: 'Impuestos', valuePercent: '0.1600' }
    ];
    
    currentParams = await db.insert(costingParams).values(defaultParams).returning();
  }

  return c.json(currentParams);
});

// Actualizar 1 parámetro
app.put('/costing/:id', async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json();
  
  const [updated] = await db.update(costingParams)
    .set(body)
    .where(eq(costingParams.id, id))
    .returning();
    
  return c.json(updated);
});

// Update batch de params
app.post('/costing/batch', async (c) => {
  const body = await c.req.json(); // Array de obj: [{ id, value_percent }]
  
  if (!Array.isArray(body)) return c.json({ error: 'Body must be array' }, 400);

  // Ejecutamos varios updates secuenciales
  for (const item of body) {
    const val = item.valuePercent !== undefined ? item.valuePercent : item.value_percent;
    if (item.id && val !== undefined) {
      await db.update(costingParams)
        .set({ valuePercent: val.toString() })
        .where(eq(costingParams.id, item.id));
    }
  }

  return new Response(null, { status: 204 });
});

export default app;
