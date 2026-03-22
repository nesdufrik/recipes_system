<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue'
import { Plus, Trash2, Loader2 } from 'lucide-vue-next'
import { toast } from 'vue-sonner'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import * as zod from 'zod'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from '@/components/ui/form'
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table'
import {
	UnitConversionsService,
	type UnitConversion,
} from '../IngredientsService'

const props = defineProps<{
	ingredientId: string
}>()

const conversions = ref<UnitConversion[]>([])
const isLoadingList = ref(true)
const isSubmitting = ref(false)

// Cargar conversiones
const fetchConversions = async () => {
	isLoadingList.value = true
	try {
		conversions.value = await UnitConversionsService.getByIngredientId(
			props.ingredientId,
		)
	} catch (error: any) {
		toast.error('Error al cargar unidades: ' + error.message)
	} finally {
		isLoadingList.value = false
	}
}

onMounted(() => {
	fetchConversions()
})

const formSchema = toTypedSchema(
	zod.object({
		unit_name: zod
			.string()
			.min(2, 'El nombre debe tener al menos 2 caracteres'),
		grams_factor: zod.number().min(0.1, 'El factor debe ser mayor a 0'),
	}),
)

const { handleSubmit, resetForm } = useForm({
	validationSchema: formSchema,
	initialValues: {
		unit_name: '',
		grams_factor: 100,
	},
})

const onSubmit = handleSubmit(async (values) => {
	isSubmitting.value = true
	try {
		await UnitConversionsService.create({
			ingredient_id: props.ingredientId,
			unit_name: values.unit_name,
			grams_factor: values.grams_factor,
			user_id: '', // Será asignado en el backend o service
		})
		toast.success('Unidad agregada exitosamente')
		resetForm()
		fetchConversions()
		await nextTick()
		const nameInput = document.querySelector('input[name="unit_name"]') as HTMLInputElement
		if (nameInput) nameInput.focus()
	} catch (error: any) {
		toast.error('Error al agregar unidad: ' + error.message)
	} finally {
		isSubmitting.value = false
	}
})

const deleteConversion = async (id: string) => {
	if (!confirm('¿Seguro de eliminar esta unidad?')) return
	try {
		await UnitConversionsService.delete(id)
		toast.success('Unidad eliminada')
		fetchConversions()
	} catch (error: any) {
		toast.error('Error al eliminar: ' + error.message)
	}
}
</script>

<template>
	<div class="space-y-6">
		<div class="bg-muted/50 p-4 rounded-lg -mx-2 sm:mx-0">
			<h3 class="text-sm font-semibold mb-3">Agregar nueva medida</h3>
			<form
				@submit="onSubmit"
				class="flex flex-col sm:flex-row gap-4 items-end"
			>
				<FormField v-slot="{ componentField }" name="unit_name">
					<FormItem class="flex-1 w-full relative">
						<FormLabel>Nombre de la medida</FormLabel>
						<FormControl>
							<Input
								placeholder="Ej: Taza al ras, Cucharilla, Pizca"
								v-bind="componentField"
							/>
						</FormControl>
						<FormMessage class="absolute -bottom-5 text-xs whitespace-nowrap" />
					</FormItem>
				</FormField>

				<FormField v-slot="{ componentField }" name="grams_factor">
					<FormItem class="w-full sm:w-[150px] relative">
						<FormLabel>Es igual a (g/ml)</FormLabel>
						<FormControl>
							<Input type="number" step="0.1" v-bind="componentField" />
						</FormControl>
						<FormMessage class="absolute -bottom-5 text-xs whitespace-nowrap" />
					</FormItem>
				</FormField>

				<Button
					type="submit"
					:disabled="isSubmitting"
					class="w-full sm:w-auto mt-6 sm:mt-0"
				>
					<Loader2 v-if="isSubmitting" class="w-4 h-4 mr-2 animate-spin" />
					<Plus v-else class="w-4 h-4 mr-2" />
					Agregar
				</Button>
			</form>
		</div>

		<div>
			<h3 class="font-semibold text-lg mb-2">Medidas de este ingrediente</h3>
			<div class="border rounded-md">
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Medida</TableHead>
							<TableHead class="text-right"
								>Factor de conversión (g/ml)</TableHead
							>
							<TableHead class="w-[80px]"></TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						<TableRow v-if="isLoadingList">
							<TableCell
								colspan="3"
								class="text-center py-6 text-muted-foreground"
							>
								<Loader2 class="h-5 w-5 animate-spin mx-auto mb-2" />
								Cargando medidas...
							</TableCell>
						</TableRow>
						<TableRow v-else-if="conversions.length === 0">
							<TableCell
								colspan="3"
								class="text-center py-6 text-muted-foreground"
							>
								No hay medidas registradas para este ingrediente.
							</TableCell>
						</TableRow>
						<TableRow v-for="conv in conversions" :key="conv.id">
							<TableCell class="font-medium">{{ conv.unit_name }}</TableCell>
							<TableCell class="text-right">{{ conv.grams_factor }}</TableCell>
							<TableCell>
								<Button
									variant="ghost"
									size="icon"
									class="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
									@click="deleteConversion(conv.id)"
								>
									<Trash2 class="w-4 h-4" />
								</Button>
							</TableCell>
						</TableRow>
					</TableBody>
				</Table>
			</div>
			<p class="text-xs text-muted-foreground mt-2">
				Estas medidas se podrán seleccionar en las recetas que utilicen este
				ingrediente para convertir su costo correctamente dependiendo del peso.
			</p>
		</div>
	</div>
</template>
