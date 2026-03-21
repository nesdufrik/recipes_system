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
	zod
		.object({
			fullName: zod
				.string()
				.min(3, 'El nombre debe tener al menos 3 caracteres'),
			email: zod.string().email('Email inválido'),
			password: zod
				.string()
				.min(6, 'La contraseña debe tener al menos 6 caracteres'),
			confirmPassword: zod
				.string()
				.min(6, 'La contraseña debe tener al menos 6 caracteres'),
		})
		.refine((data) => data.password === data.confirmPassword, {
			message: 'Las contraseñas no coinciden',
			path: ['confirmPassword'],
		}),
)

const form = useForm({
	validationSchema: formSchema,
})

const onSubmit = form.handleSubmit(async (values) => {
	isLoading.value = true

	try {
		const data = await AuthService.signUp({
			email: values.email,
			password: values.password,
			name: values.fullName
		})

		if (data.user) {
			toast.success('Cuenta creada exitosamente. ¡Bienvenido!')
			router.push({ name: 'dashboard' })
		}
	} catch (error: any) {
		toast.error(error.message || 'Error al crear la cuenta')
	} finally {
		isLoading.value = false
	}
})
</script>

<template>
	<Card class="border-none shadow-lg">
		<CardHeader class="space-y-1">
			<CardTitle class="text-2xl font-bold">Crear una cuenta</CardTitle>
			<CardDescription>
				Ingresa tus datos para empezar a gestionar tus recetas.
			</CardDescription>
		</CardHeader>
		<CardContent>
			<form @submit="onSubmit" class="space-y-4">
				<FormField v-slot="{ componentField }" name="fullName">
					<FormItem>
						<FormLabel>Nombre Completo</FormLabel>
						<FormControl>
							<Input
								placeholder="Ej: Juan Pérez"
								v-bind="componentField"
								:disabled="isLoading"
							/>
						</FormControl>
						<FormMessage />
					</FormItem>
				</FormField>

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

				<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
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

					<FormField v-slot="{ componentField }" name="confirmPassword">
						<FormItem>
							<FormLabel>Confirmar Contraseña</FormLabel>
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
				</div>

				<Button type="submit" class="w-full mt-2" :disabled="isLoading">
					<Loader2 v-if="isLoading" class="mr-2 h-4 w-4 animate-spin" />
					Registrarse
				</Button>
			</form>
		</CardContent>
		<CardFooter class="flex flex-col gap-4">
			<div class="text-sm text-muted-foreground text-center">
				¿Ya tienes una cuenta?
				<router-link
					:to="{ name: 'login' }"
					class="text-primary hover:underline font-medium"
				>
					Inicia sesión
				</router-link>
			</div>
		</CardFooter>
	</Card>
</template>
