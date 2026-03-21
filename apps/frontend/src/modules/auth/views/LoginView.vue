<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import * as zod from 'zod'
import { AuthService } from '../AuthService'
import { toast } from 'vue-sonner'

import { Button } from '@/components/ui/button'
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from '@/components/ui/card'
import {
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Loader2 } from 'lucide-vue-next'

const router = useRouter()
const isLoading = ref(false)

// Esquema de validación con Zod
const formSchema = toTypedSchema(
	zod.object({
		email: zod.string().email('Email inválido'),
		password: zod.string().min(6, 'La contraseña es obligatoria'),
	}),
)

const form = useForm({
	validationSchema: formSchema,
})

const onSubmit = form.handleSubmit(async (values) => {
	isLoading.value = true

	try {
		const data = await AuthService.signInWithPassword({
			email: values.email,
			password: values.password,
		})

		if (data.user) {
			toast.success('Sesión iniciada correctamente.')
			router.push({ name: 'dashboard' })
		}
	} catch (error: any) {
		toast.error(error.message || 'Credenciales inválidas')
	} finally {
		isLoading.value = false
	}
})
</script>

<template>
	<Card class="border-none shadow-lg">
		<CardHeader class="space-y-1">
			<CardTitle class="text-2xl font-bold">Iniciar sesión</CardTitle>
			<CardDescription>
				Ingresa tus credenciales para gestionar tus recetas.
			</CardDescription>
		</CardHeader>
		<CardContent>
			<form @submit="onSubmit" class="space-y-4">
				<FormField v-slot="{ componentField }" name="email">
					<FormItem>
						<FormLabel>Correo Electrónico</FormLabel>
						<FormControl>
							<Input
								type="email"
								placeholder="correo@ejemplo.com"
								v-bind="componentField"
								:disabled="isLoading"
							/>
						</FormControl>
						<FormMessage />
					</FormItem>
				</FormField>

				<FormField v-slot="{ componentField }" name="password">
					<FormItem>
						<FormLabel>Contraseña</FormLabel>
						<FormControl>
							<Input
								type="password"
								v-bind="componentField"
								:disabled="isLoading"
							/>
						</FormControl>
						<FormMessage />
					</FormItem>
				</FormField>

				<Button type="submit" class="w-full mt-2" :disabled="isLoading">
					<Loader2 v-if="isLoading" class="mr-2 h-4 w-4 animate-spin" />
					Ingresar
				</Button>
			</form>
		</CardContent>
		<CardFooter class="flex flex-col gap-4">
			<div class="text-sm text-muted-foreground text-center">
				¿Aún no tienes cuenta?
				<router-link
					:to="{ name: 'register' }"
					class="text-primary hover:underline font-medium"
				>
					Regístrate aquí
				</router-link>
			</div>
		</CardFooter>
	</Card>
</template>
