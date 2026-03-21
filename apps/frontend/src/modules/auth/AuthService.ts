import { authClient } from '@/lib/auth-client'
import { useAuthStore } from '@/stores/auth'

export class AuthService {
	static async signInWithPassword(credentials: { email: string; password: string }) {
		const { data, error } = await authClient.signIn.email({
      email: credentials.email,
      password: credentials.password
    })
		if (error) throw error

		if (data?.user) {
			await AuthService.initAuthListener()
		}

		return data
	}

	static async signUp(credentials: { email: string; password: string; name?: string }) {
		const { data, error } = await authClient.signUp.email({
      email: credentials.email,
      password: credentials.password,
      name: credentials.name || 'Usuario' // Better Auth requiere name por defecto
    })
		if (error) throw error
		
		if (data?.user) {
			await AuthService.initAuthListener()
		}

		return data
	}

	static async signOut() {
		const { error } = await authClient.signOut()
		if (error) throw error

		const authStore = useAuthStore()
		authStore.reset()
	}

	static async getSession() {
		const { data, error } = await authClient.getSession()
		if (error) throw error
		return data?.session || null
	}

	static async getUser() {
		const { data, error } = await authClient.getSession()
		if (error) throw error
		return data?.user || null
	}

	static async initAuthListener() {
		const authStore = useAuthStore()

		// Sustituto al onAuthStateChange: leemos la sesión al iniciar la App
		const { data } = await authClient.getSession()
		
		if (data?.session) {
			authStore.setSession(data.session)
			authStore.setUser(data.user)
			authStore.fetchProfile() 
		} else {
			authStore.reset()
		}
		
		authStore.setReady(true)
	}
}
