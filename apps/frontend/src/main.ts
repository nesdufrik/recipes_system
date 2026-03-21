import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import { AuthService } from '@/modules/auth/AuthService'
import './style.css'
import App from './App.vue'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

// Inicializar Auth Listener (Corre en background)
AuthService.initAuthListener()

app.mount('#app')
