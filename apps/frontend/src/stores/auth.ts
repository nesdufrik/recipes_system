import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useAuthStore = defineStore('auth', () => {
	const user = ref<any>(null)
	const session = ref<any>(null)
	const profile = ref<any>(null)
	const isReady = ref(false)

	function setUser(newUser: any) {
		user.value = newUser
	}

	function setSession(newSession: any) {
		session.value = newSession
	}

	function setReady(ready: boolean) {
		isReady.value = ready
	}

	function reset() {
		user.value = null
		session.value = null
		profile.value = null
	}

	async function fetchProfile() {
		if (!user.value) {
			profile.value = null
			return
		}

		try {
      // Dejaremos esto listo para que consulte tu nuevo backend en lugar de Supabase
			// const res = await fetch('http://localhost:3000/api/profiles/me');
      // const data = await res.json();
			// profile.value = data;
		} catch (e) {
			console.error('Exception fetching profile:', e)
		}
	}

	return {
		user,
		session,
		profile,
		isReady,
		setUser,
		setSession,
		setReady,
		reset,
		fetchProfile,
	}
})
