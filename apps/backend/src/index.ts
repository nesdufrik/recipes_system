import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { auth } from './auth/auth.js'

const app = new Hono()
const corsOrigins = process.env.CORS_ORIGINS?.split(',') || [
	'http://localhost:5173',
]

// Middlewares
app.use(
	'*',
	cors({
		origin: corsOrigins,
		allowHeaders: ['Content-Type', 'Authorization'],
		allowMethods: ['POST', 'GET', 'OPTIONS', 'PUT', 'DELETE'],
		exposeHeaders: ['Content-Length'],
		maxAge: 600,
		credentials: true,
	}),
)

// Better-Auth handler
app.on(['POST', 'GET', 'OPTIONS'], '/api/auth/*', (c) => {
	return auth.handler(c.req.raw)
})

// Rutas de prueba
app.get('/', (c) => {
	return c.text('¡Bienvenido al Backend de Recetas con Hono y Better-Auth!')
})

// Example: Ruta protegida para comprobar usuario
app.get('/api/me', async (c) => {
	const session = await auth.api.getSession({
		headers: c.req.raw.headers,
	})

	if (!session) {
		return c.json({ error: 'No autorizado' }, 401)
	}

	return c.json({ user: session.user })
})

// Import sub-routers
import ingredientsRouter from './routes/ingredients.js'
import unitConversionsRouter from './routes/unit-conversions.js'
import recipesRouter from './routes/recipes.js'
import dashboardRouter from './routes/dashboard.js'
import settingsRouter from './routes/settings.js'
import uploadRouter from './routes/upload.js'

app.route('/api/ingredients', ingredientsRouter)
app.route('/api/unit-conversions', unitConversionsRouter)
app.route('/api/recipes', recipesRouter)
app.route('/api/dashboard', dashboardRouter)
app.route('/api/profiles', settingsRouter) // El router settings trae me y costing
app.route('/api/upload', uploadRouter) // RustFS/S3 uploads

const port = 3000
console.log(`Server is running on http://localhost:${port}`)

serve({
	fetch: app.fetch,
	port,
})
