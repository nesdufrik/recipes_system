import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { db } from '../db/db.js'
import 'dotenv/config'

export const auth = betterAuth({
	database: drizzleAdapter(db, {
		provider: 'pg', // Utilizamos pg
	}),
	emailAndPassword: {
		enabled: true,
	},
	baseURL: process.env.BETTER_AUTH_URL + '/api/auth', // Construir dinámicamente o por defecto baseUrl
	trustedOrigins: ['http://localhost:5173'],
})
