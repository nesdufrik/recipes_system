<script setup lang="ts">
import { ref, watch } from 'vue'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import * as zod from 'zod'
import { Loader2 } from 'lucide-vue-next'
import { toast } from 'vue-sonner'

import { Button } from '@/components/ui/button'
import {
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select'
import {
	IngredientsService,
	type Ingredient,
	type IngredientInsert,
} from '../IngredientsService'

interface Props {
	ingredient?: Ingredient | null
}

const props = defineProps<Props>()
const emit = defineEmits(['success', 'cancel'])
const isLoading = ref(false)

// Categorias eliminadas de la UI porque ahora es por ingrediente

// Esquema de validación
const formSchema = toTypedSchema(
	zod.object({
		name: zod.string().min(2, 'El nombre es obligatorio'),
		purchase_unit: zod.string().min(1, 'La unidad es obligatoria'),
		purchase_price: zod.number().min(0, 'El precio no puede ser negativo'),
		purchase_quantity: zod
			.number()
			.min(0.001, 'La cantidad debe ser mayor a 0'),
	}),
)

const form = useForm({
	validationSchema: formSchema,
	initialValues: {
		name: '',
		purchase_unit: 'Kilo',
		purchase_price: 0,
		purchase_quantity: 1,
	},
})

// Cargar datos si estamos editando
watch(
	() => props.ingredient,
	(newVal) => {
		if (newVal) {
			form.setValues({
				name: newVal.name,
				purchase_unit: newVal.purchase_unit,
				purchase_price: Number(newVal.purchase_price),
				purchase_quantity: Number(newVal.purchase_quantity || 1),
			})
		} else {
			form.resetForm()
		}
	},
	{ immediate: true },
)

const onSubmit = form.handleSubmit(async (values) => {
	isLoading.value = true
	try {
		let factor = 1
		if (values.purchase_unit === 'Kilo' || values.purchase_unit === 'Litro')
			factor = 1000
		const cost_per_base_unit =
			values.purchase_price / (values.purchase_quantity * factor)

		const dataToSave = {
			...values,
			cost_per_base_unit,
		} as unknown as IngredientInsert

		let savedIngredient: Ingredient
		if (props.ingredient) {
			savedIngredient = await IngredientsService.update(
				props.ingredient.id,
				dataToSave,
			)
			toast.success('Ingrediente actualizado')
		} else {
			savedIngredient = await IngredientsService.create(dataToSave)
			toast.success('Ingrediente creado')
		}
		emit('success', savedIngredient)
	} catch (error: any) {
		toast.error('Error al guardar: ' + error.message)
	} finally {
		isLoading.value = false
	}
})
</script>

<template>
	<form @submit="onSubmit" class="space-y-4">
		<FormField v-slot="{ componentField }" name="name">
			<FormItem>
				<FormLabel>Nombre del Ingrediente</FormLabel>
				<FormControl>
					<Input
						placeholder="Ej: Harina 000"
						v-bind="componentField"
						:disabled="isLoading"
					/>
				</FormControl>
				<FormMessage />
			</FormItem>
		</FormField>

		<div class="grid grid-cols-1 gap-4">
			<FormField v-slot="{ componentField }" name="purchase_unit">
				<FormItem>
					<FormLabel>Unidad de Compra</FormLabel>
					<Select v-bind="componentField" :disabled="isLoading">
						<FormControl>
							<SelectTrigger>
								<SelectValue placeholder="Seleccionar unidad" />
							</SelectTrigger>
						</FormControl>
						<SelectContent>
							<SelectItem value="Kilo">Kilo (kg)</SelectItem>
							<SelectItem value="Litro">Litro (l)</SelectItem>
							<SelectItem value="Gramo">Gramo (g)</SelectItem>
							<SelectItem value="Mililitro">Mililitro (ml)</SelectItem>
							<SelectItem value="Unidad">Unidad (ud)</SelectItem>
						</SelectContent>
					</Select>
					<FormMessage />
				</FormItem>
			</FormField>
		</div>

		<div class="grid grid-cols-2 gap-4">
			<FormField v-slot="{ componentField }" name="purchase_price">
				<FormItem>
					<FormLabel>Precio de Compra ($)</FormLabel>
					<FormControl>
						<Input
							type="number"
							step="0.01"
							v-bind="componentField"
							:disabled="isLoading"
						/>
					</FormControl>
					<FormMessage />
				</FormItem>
			</FormField>

			<FormField v-slot="{ componentField }" name="purchase_quantity">
				<FormItem>
					<FormLabel>Cantidad comprada</FormLabel>
					<FormControl>
						<Input
							type="number"
							step="0.001"
							v-bind="componentField"
							:disabled="isLoading"
						/>
					</FormControl>
					<FormMessage />
				</FormItem>
			</FormField>
		</div>

		<div class="flex justify-end gap-3 pt-4">
			<Button
				type="button"
				variant="outline"
				@click="$emit('cancel')"
				:disabled="isLoading"
			>
				Cancelar
			</Button>
			<Button type="submit" :disabled="isLoading">
				<Loader2 v-if="isLoading" class="mr-2 h-4 w-4 animate-spin" />
				{{ ingredient ? 'Actualizar' : 'Guardar' }} Ingrediente
			</Button>
		</div>
	</form>
</template>
