<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useForm, useFieldArray } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import * as zod from 'zod'
import {
	Plus,
	Trash2,
	Loader2,
	Check,
	ChevronDown,
	ChevronUp,
	UploadCloud,
	X,
	DownloadCloud,
	ChevronsUpDown,
} from 'lucide-vue-next'
import { toast } from 'vue-sonner'

import { Button } from '@/components/ui/button'
import {
	Card,
	CardContent,
	CardDescription,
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
import { Textarea } from '@/components/ui/textarea'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
	SelectGroup,
	SelectLabel,
	SelectSeparator,
} from '@/components/ui/select'
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from '@/components/ui/command'
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from '@/components/ui/popover'
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'
import { RecipesService } from '../RecipesService'
import {
	IngredientsService,
	type Ingredient,
} from '@/modules/ingredients/IngredientsService'
import { useCosting } from '@/composables/useCosting'
import { fetchApi } from '@/lib/api'
import { RecipeExportService } from '../RecipeExportService'

interface RecipeItemField {
	ingredient_id: string
	quantity_used: number
	unit_used: string
	quantity_in_base_unit: number
	ingredient_name?: string
	cost_per_base_unit?: number
}

interface Props {
	recipeId?: string | null
}

const props = defineProps<Props>()
const emit = defineEmits(['success', 'cancel'])
const isLoading = ref(false)
const ingredients = ref<Ingredient[]>([])
const { calculateCascade, isLoadingParams, params } = useCosting()

// Esquema de validación
const formSchema = toTypedSchema(
	zod.object({
		name: zod.string().min(2, 'El nombre es obligatorio'),
		yield_quantity: zod.number().min(0.01, 'El rendimiento debe ser mayor a 0'),
		yield_unit: zod.string().default('Unidades'),
		unit_weight_gram: zod
			.number()
			.min(0.1, 'Debe ser mayor a 0')
			.optional()
			.nullable(),
		difficulty: zod
			.enum(['Fácil', 'Media', 'Difícil', 'Muy Difícil'])
			.default('Media'),
		procedure_text: zod.string().optional().nullable(),
		image_url: zod
			.string()
			.url('Debe ser una URL válida')
			.optional()
			.or(zod.literal('')),
		items: zod
			.array(
				zod.object({
					ingredient_id: zod.string().min(1, 'Selecciona un ingrediente'),
					quantity_used: zod.number().min(0.001, 'La cantidad es obligatoria'),
					unit_used: zod.string().min(1, 'La unidad es obligatoria'),
					quantity_in_base_unit: zod.number().min(0), // Calculado
					ingredient_name: zod.string().optional(), // Para visualización
					cost_per_base_unit: zod.number().optional(), // Para visualización
				}),
			)
			.min(1, 'Debes agregar al menos un ingrediente'),
	}),
)

const form = useForm({
	validationSchema: formSchema,
	keepValuesOnUnmount: true,
	initialValues: {
		name: '',
		yield_quantity: 1,
		yield_unit: 'Unidades',
		unit_weight_gram: null,
		difficulty: 'Media',
		procedure_text: '',
		image_url: '',
		items: [],
	},
})

const { fields, push, remove } = useFieldArray<RecipeItemField>('items')

// Estado del buscador de ingredientes
const openSearch = ref(false)

/**
 * Cargar datos iniciales
 */
onMounted(async () => {
	console.log('RecipeForm: Mounting...')
	isLoading.value = true
	try {
		const fetchedIngredients = await IngredientsService.getAll()
		ingredients.value = fetchedIngredients
		console.log('RecipeForm: Ingredients loaded', fetchedIngredients.length)

		if (props.recipeId) {
			console.log('RecipeForm: Loading recipe', props.recipeId)
			const fullRecipe = await RecipesService.getById(props.recipeId)
			form.setValues({
				name: fullRecipe.name,
				yield_quantity: Number(fullRecipe.yield_quantity),
				yield_unit: fullRecipe.yield_unit || 'Unidades',
				unit_weight_gram: fullRecipe.unit_weight_gram
					? Number(fullRecipe.unit_weight_gram)
					: null,
				difficulty: (fullRecipe.difficulty as any) || 'Media',
				procedure_text: fullRecipe.procedure_text || '',
				image_url: fullRecipe.image_url || '',
				items: fullRecipe.recipe_items.map((item) => ({
					ingredient_id: item.ingredient_id,
					quantity_used: Number(item.quantity_used),
					unit_used: item.unit_used,
					quantity_in_base_unit: Number(item.quantity_in_base_unit),
					ingredient_name: item.ingredients?.name,
					cost_per_base_unit: Number(item.ingredients?.cost_per_base_unit || 0),
				})),
			})
		}
	} catch (error: any) {
		console.error('RecipeForm: Error in onMounted', error)
		toast.error('Error al cargar datos: ' + error.message)
	} finally {
		isLoading.value = false
	}
})

/**
 * Agregar ingrediente a la lista
 */
const addIngredient = (ing: Ingredient) => {
	push({
		ingredient_id: ing.id,
		quantity_used: 1,
		unit_used: ing.purchase_unit, // Default to purchase_unit
		quantity_in_base_unit:
			1 * (['Kilo', 'Litro'].includes(ing.purchase_unit) ? 1000 : 1), // factor
		ingredient_name: ing.name,
		cost_per_base_unit: Number(ing.cost_per_base_unit || 0),
	})
	openSearch.value = false
}

// Helpers para Unidades Dinámicas
const getStandardUnits = (ingredientId: string) => {
	const ing = ingredients.value.find((i) => i.id === ingredientId)
	if (!ing) return []

	if (['Kilo', 'Gramo'].includes(ing.purchase_unit)) {
		return [
			{ value: 'Kilo', label: 'Kilo (kg)' },
			{ value: 'Gramo', label: 'Gramo (g)' },
		]
	}
	if (['Litro', 'Mililitro'].includes(ing.purchase_unit)) {
		return [
			{ value: 'Litro', label: 'Litro (l)' },
			{ value: 'Mililitro', label: 'Mililitro (ml)' },
		]
	}
	return [{ value: 'Unidad', label: 'Unidad (ud)' }]
}

const getCustomUnits = (ingredientId: string) => {
	const ing = ingredients.value.find((i) => i.id === ingredientId)
	return ing?.unit_conversions || []
}

const getQuantityInBaseUnit = (
	ingredientId: string,
	quantity: number,
	unitName: string,
) => {
	const ing = ingredients.value.find((i) => i.id === ingredientId)
	if (!ing) return quantity

	let factor = 1
	if (unitName === 'Kilo' || unitName === 'Litro') {
		factor = 1000
	} else if (['Gramo', 'Mililitro', 'Unidad'].includes(unitName)) {
		factor = 1
	} else {
		const customUnit = ing.unit_conversions?.find(
			(u: any) => u.unit_name === unitName,
		)
		if (customUnit) {
			factor = customUnit.grams_factor
		}
	}
	return quantity * factor
}

/**
 * Cálculo del CTMP
 */
const ctmp = computed(() => {
	return (
		form.values.items?.reduce((acc, item) => {
			const qtyBase = getQuantityInBaseUnit(
				item.ingredient_id,
				item.quantity_used,
				item.unit_used,
			)
			return acc + qtyBase * (item.cost_per_base_unit || 0)
		}, 0) || 0
	)
})

const isUploadingImage = ref(false)
const fileInputRef = ref<HTMLInputElement | null>(null)

const triggerImageUpload = () => {
	fileInputRef.value?.click()
}

const handleImageUpload = async (event: Event) => {
	const input = event.target as HTMLInputElement
	if (!input.files || input.files.length === 0) return
	const file = input.files[0]
	if (!file) return

	isUploadingImage.value = true
	try {
		const formData = new FormData()
		formData.append('file', file)

		// Llamada a nuestro nuevo endpoint Hono -> S3 Integrado
		const data = await fetchApi<{ url: string }>('/api/upload/image', {
			method: 'POST',
			body: formData as any, // fetchApi usa fetch nativo que acepta FormData
			// OJO: No debemos poner Content-Type 'application/json' ni 'multipart/form-data' acá. 
			// Fetch + FormData asigna el Boundary automáticamente.
		})

		form.setFieldValue('image_url', data.url)
		toast.success('Imagen subida correctamente a RustFS')
	} catch (error: any) {
		toast.error('Error al subir imagen: ' + error.message)
	} finally {
		isUploadingImage.value = false
		if (fileInputRef.value) fileInputRef.value.value = ''
	}
}

const removeImage = () => {
	form.setFieldValue('image_url', '')
}

/**
 * Resultados de la cascada de costos
 */
const costingResults = computed(() =>
	calculateCascade(ctmp.value, form.values.yield_quantity),
)

/**
 * Guardar receta
 */
const onSubmit = form.handleSubmit(async (values) => {
	isLoading.value = true
	try {
		// 1. Crear/Actualizar Cabecera
		let recipeId = props.recipeId
		const recipeData = {
			name: values.name,
			yield_quantity: values.yield_quantity,
			yield_unit: values.yield_unit,
			unit_weight_gram: values.unit_weight_gram || null,
			difficulty: values.difficulty,
			procedure_text: values.procedure_text,
			image_url: values.image_url,
		}

		if (recipeId) {
			await RecipesService.update(recipeId, recipeData)
		} else {
			const newRecipe = await RecipesService.create(recipeData as any)
			recipeId = newRecipe.id
		}

		// 2. Sincronizar ítems (Simplificado: Borrar todo e insertar de nuevo)
		// Sustituto de Supabase: Llamamos a un endpoint especial para bulk o insertamos iterativamente.
		// Para simplificar, insertaremos los items uno por uno usando upsertItem temporalmente
    // Nota: Necesitarás implementar un bulk insert real en backend si son muchos items.
    
    // Aquí podríamos crear un endpoint nuevo en Hono. 
    // Por ahora enviamos a api/recipes/items
		const itemsToInsert = values.items.map((item, index) => ({
			recipeId: recipeId!,
			ingredientId: item.ingredient_id,
			quantityUsed: item.quantity_used,
			unitUsed: item.unit_used,
			quantityInBaseUnit: getQuantityInBaseUnit(
				item.ingredient_id,
				item.quantity_used,
				item.unit_used,
			),
			sortOrder: index,
		}))

    // Usar el nuevo endpoint de sincronización en masa
		await fetchApi(`/api/recipes/${recipeId}/sync-items`, {
			method: 'POST',
			body: JSON.stringify(itemsToInsert),
		})

		toast.success('Receta guardada exitosamente')
		emit('success')
	} catch (error: any) {
		toast.error('Error al guardar: ' + error.message)
	} finally {
		isLoading.value = false
	}
})

const handleExportPDF = () => {
	try {
		const payload = {
			recipeName: form.values.name || 'Sin Nombre',
			yieldQuantity: form.values.yield_quantity || 1,
			yieldUnit: form.values.yield_unit || 'Unidades',
			difficulty: form.values.difficulty || 'Media',
			procedureText: form.values.procedure_text || '',
			imageUrl: form.values.image_url,
			items: (form.values.items || []).map((i) => ({
				name: i.ingredient_name || '',
				quantity_used: i.quantity_used,
				unit_used: i.unit_used,
				cost_per_base_unit: i.cost_per_base_unit || 0,
				quantity_in_base_unit: i.quantity_in_base_unit || 0,
			})),
		}
		RecipeExportService.exportToPDF(payload, costingResults.value as any)
	} catch (err: any) {
		toast.error('Error exportando PDF: ' + err.message)
	}
}

const isCostingOpen = ref(true)
</script>

<template>
	<div class="space-y-6">
		<!-- HEADER -->
		<div class="flex flex-col md:flex-row md:items-start justify-between gap-4">
			<div class="flex flex-wrap items-center gap-3">
				<Button
					type="submit"
					form="recipe-form"
					:disabled="isLoading || isLoadingParams"
				>
					<Loader2 v-if="isLoading" class="mr-2 h-4 w-4 animate-spin" />
					Guardar Receta
				</Button>
				<Button
					v-if="props.recipeId"
					type="button"
					variant="outline"
					@click="handleExportPDF"
					class="bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100"
				>
					<DownloadCloud class="mr-2 h-4 w-4" />
					Exportar a PDF
				</Button>
			</div>
		</div>

		<form @submit="onSubmit" id="recipe-form" @keydown.enter="(e: KeyboardEvent) => { if ((e.target as HTMLElement).tagName !== 'TEXTAREA') e.preventDefault() }">
			<div class="grid grid-cols-1 xl:grid-cols-3 gap-8">
				<!-- Columna Izquierda: Formulario Principal -->
				<div class="xl:col-span-2 space-y-6">
					<!-- Información General -->
					<Card>
						<CardHeader>
							<CardTitle>Información General</CardTitle>
							<CardDescription
								>Detalles básicos de la receta y rendimiento.</CardDescription
							>
						</CardHeader>
						<CardContent>
							<div class="grid grid-cols-1 md:grid-cols-3 gap-8">
								<!-- Left Data Info -->
								<div class="md:col-span-2 space-y-4">
									<FormField v-slot="{ componentField }" name="name">
										<FormItem>
											<FormLabel>Nombre de la Receta</FormLabel>
											<FormControl>
												<Input
													placeholder="Ej: Pastel de Chocolate"
													v-bind="componentField"
													:disabled="isLoading"
												/>
											</FormControl>
											<FormMessage />
										</FormItem>
									</FormField>

									<div class="grid grid-cols-2 gap-4">
										<FormField v-slot="{ componentField }" name="yield_unit">
											<FormItem>
												<FormLabel>Unidad</FormLabel>
												<FormControl>
													<Input
														placeholder="Ej: Unidades, Porciones"
														v-bind="componentField"
														:disabled="isLoading"
													/>
												</FormControl>
												<FormMessage />
											</FormItem>
										</FormField>

										<FormField
											v-slot="{ componentField }"
											name="unit_weight_gram"
										>
											<FormItem>
												<FormLabel>Peso Unitario (Gr) - Opcional</FormLabel>
												<FormControl>
													<Input
														type="number"
														step="0.01"
														placeholder="Ej: 150"
														v-bind="componentField"
														:disabled="isLoading"
													/>
												</FormControl>
												<FormMessage />
											</FormItem>
										</FormField>
									</div>

									<div class="grid grid-cols-2 gap-4">
										<FormField
											v-slot="{ componentField }"
											name="yield_quantity"
										>
											<FormItem>
												<FormLabel>Rendimiento</FormLabel>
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

										<FormField v-slot="{ componentField }" name="difficulty">
											<FormItem>
												<FormLabel>Dificultad</FormLabel>
												<Select v-bind="componentField" :disabled="isLoading">
													<FormControl>
														<SelectTrigger>
															<SelectValue placeholder="Seleccionar" />
														</SelectTrigger>
													</FormControl>
													<SelectContent>
														<SelectItem value="Fácil">Fácil</SelectItem>
														<SelectItem value="Media">Media</SelectItem>
														<SelectItem value="Difícil">Difícil</SelectItem>
														<SelectItem value="Muy Difícil"
															>Muy Difícil</SelectItem
														>
													</SelectContent>
												</Select>
												<FormMessage />
											</FormItem>
										</FormField>
									</div>
								</div>

								<!-- Right Image -->
								<div
									class="md:col-span-1 border rounded-lg overflow-hidden relative flex flex-col items-center justify-center bg-muted/20 min-h-[160px] md:min-h-full"
								>
									<FormField v-slot="{ componentField }" name="image_url">
										<FormItem
											class="w-full h-full p-0 flex flex-col space-y-0 m-0"
										>
											<FormControl class="grow w-full h-full">
												<div
													v-if="componentField.modelValue"
													class="relative group w-full h-full min-h-[160px]"
												>
													<img
														:src="componentField.modelValue"
														class="absolute inset-0 w-full h-full object-cover"
													/>
													<div
														class="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
													>
														<Button
															type="button"
															variant="destructive"
															size="sm"
															@click="removeImage"
														>
															<X class="h-4 w-4 mr-2" /> Eliminar
														</Button>
													</div>
												</div>
												<div
													v-else
													class="w-full h-full flex flex-col items-center justify-center text-center p-4 cursor-pointer hover:bg-muted/50 transition-colors py-12"
													@click="triggerImageUpload"
												>
													<input
														type="file"
														ref="fileInputRef"
														class="hidden"
														accept="image/*"
														@change="handleImageUpload"
													/>
													<Loader2
														v-if="isUploadingImage"
														class="h-8 w-8 animate-spin mb-2 text-muted-foreground"
													/>
													<UploadCloud
														v-else
														class="h-8 w-8 mb-2 text-muted-foreground opacity-50 transition-transform group-hover:scale-110"
													/>
													<span
														class="text-xs text-muted-foreground font-medium"
													>
														{{ isUploadingImage ? 'Subiendo...' : 'Haz clic' }}
													</span>
												</div>
											</FormControl>
											<FormMessage
												class="px-2 pb-2 text-center absolute bottom-0 w-full"
											/>
										</FormItem>
									</FormField>
								</div>
							</div>
						</CardContent>
					</Card>

					<Tabs defaultValue="ingredientes" class="w-full">
						<TabsList class="grid w-full grid-cols-2 max-w-[450px]">
							<TabsTrigger value="ingredientes">Ingredientes</TabsTrigger>
							<TabsTrigger value="instrucciones"
								>Instrucciones y Procedimiento</TabsTrigger
							>
						</TabsList>

						<TabsContent
							value="ingredientes"
							class="mt-4 border-none p-0 outline-none"
						>
							<!-- Tabla de Ingredientes -->
							<Card>
								<CardHeader
									class="flex flex-row items-center justify-between space-y-0"
								>
									<div>
										<CardTitle>Ingredientes</CardTitle>
										<CardDescription
											>Agrega y ajusta los ingredientes de tu
											receta.</CardDescription
										>
									</div>

									<Popover v-model:open="openSearch">
										<PopoverTrigger as-child>
											<Button
												variant="outline"
												class="w-[200px] justify-between"
											>
												<Plus class="mr-2 h-4 w-4" />
												Agregar Ingrediente
												<ChevronsUpDown class="h-4 w-4 shrink-0 opacity-50" />
											</Button>
										</PopoverTrigger>
										<PopoverContent class="w-[300px] p-0" align="end">
											<Command>
												<CommandInput placeholder="Buscar ingrediente..." />
												<CommandList>
													<CommandEmpty
														>No se encontraron ingredientes.</CommandEmpty
													>
													<CommandGroup>
														<CommandItem
															v-for="ing in ingredients"
															:key="ing.id"
															:value="ing.name"
															@select="() => addIngredient(ing)"
														>
															<Check
																:class="
																	cn(
																		'mr-2 h-4 w-4',
																		form.values.items?.some(
																			(i) => i.ingredient_id === ing.id,
																		)
																			? 'opacity-100'
																			: 'opacity-0',
																	)
																"
															/>
															{{ ing.name }}
														</CommandItem>
													</CommandGroup>
												</CommandList>
											</Command>
										</PopoverContent>
									</Popover>
								</CardHeader>
								<CardContent>
									<div class="rounded-md border">
										<Table>
											<TableHeader>
												<TableRow>
													<TableHead>Ingrediente</TableHead>
													<TableHead class="w-[120px]">Cantidad</TableHead>
													<TableHead class="w-[120px]">Unidad</TableHead>
													<TableHead class="text-right">Costo Línea</TableHead>
													<TableHead class="w-[50px]"></TableHead>
												</TableRow>
											</TableHeader>
											<TableBody>
												<TableRow
													v-for="(field, index) in fields"
													:key="field.key"
												>
													<TableCell class="font-medium">
														{{ field.value.ingredient_name }}
													</TableCell>
													<TableCell>
														<Input
															type="number"
															step="0.001"
															v-model.number="field.value.quantity_used"
															class="h-8"
														/>
													</TableCell>
													<TableCell>
														<Select v-model="field.value.unit_used">
															<SelectTrigger class="h-8">
																<SelectValue />
															</SelectTrigger>
															<SelectContent>
																<SelectGroup>
																	<SelectLabel>Estándar</SelectLabel>
																	<SelectItem
																		v-for="opt in getStandardUnits(
																			field.value.ingredient_id,
																		)"
																		:value="opt.value"
																		:key="opt.value"
																	>
																		{{ opt.label }}
																	</SelectItem>
																</SelectGroup>
																<SelectGroup
																	v-if="
																		getCustomUnits(field.value.ingredient_id)
																			.length > 0
																	"
																>
																	<SelectSeparator />
																	<SelectLabel>Personalizada</SelectLabel>
																	<SelectItem
																		v-for="opt in getCustomUnits(
																			field.value.ingredient_id,
																		)"
																		:value="opt.unit_name"
																		:key="opt.unit_name"
																	>
																		{{ opt.unit_name }}
																	</SelectItem>
																</SelectGroup>
															</SelectContent>
														</Select>
													</TableCell>
													<TableCell class="text-right font-mono text-sm">
														${{
															(
																getQuantityInBaseUnit(
																	field.value.ingredient_id,
																	field.value.quantity_used,
																	field.value.unit_used,
																) * (field.value.cost_per_base_unit || 0)
															).toFixed(2)
														}}
													</TableCell>
													<TableCell>
														<Button
															variant="ghost"
															size="icon"
															@click="remove(index)"
															class="h-8 w-8 text-destructive"
														>
															<Trash2 class="h-4 w-4" />
														</Button>
													</TableCell>
												</TableRow>
												<TableRow v-if="fields.length === 0">
													<TableCell
														colspan="5"
														class="h-24 text-center text-muted-foreground"
													>
														Haz clic en "Agregar Ingrediente" para empezar.
													</TableCell>
												</TableRow>
											</TableBody>
										</Table>
									</div>
									<div
										v-if="(form.errors as any).items"
										class="mt-2 text-sm text-destructive font-medium"
									>
										{{ (form.errors as any).items }}
									</div>
								</CardContent>
							</Card>
						</TabsContent>

						<TabsContent
							value="instrucciones"
							class="mt-4 border-none p-0 outline-none"
						>
							<Card class="min-h-[400px]">
								<CardHeader>
									<CardTitle>Instrucciones y Procedimiento</CardTitle>
									<CardDescription
										>Detalla los pasos para cocinar esta receta. Se imprimirán
										en la Ficha Técnica.</CardDescription
									>
								</CardHeader>
								<CardContent>
									<FormField v-slot="{ componentField }" name="procedure_text">
										<FormItem>
											<FormControl>
												<Textarea
													placeholder="Paso 1: Preparar la masa..."
													class="min-h-[250px] resize-y"
													v-bind="componentField"
													:disabled="isLoading"
												/>
											</FormControl>
											<FormMessage />
										</FormItem>
									</FormField>
								</CardContent>
							</Card>
						</TabsContent>
					</Tabs>
				</div>

				<!-- Columna Derecha: Cascada de Costos & Resumen -->
				<div class="space-y-6">
					<Card class="sticky top-24">
						<CardHeader class="pb-3 border-b">
							<div class="flex items-center justify-between">
								<CardTitle class="text-lg">Análisis de Costos</CardTitle>
								<Button
									variant="ghost"
									size="sm"
									@click="isCostingOpen = !isCostingOpen"
								>
									<ChevronDown v-if="!isCostingOpen" />
									<ChevronUp v-else />
								</Button>
							</div>
						</CardHeader>
						<CardContent
							:class="['pt-6 space-y-4', !isCostingOpen && 'hidden']"
						>
							<div class="flex justify-between items-center text-sm">
								<span class="text-muted-foreground">CTMP</span>
								<span class="font-medium"
									>${{ costingResults.ctmp.toFixed(2) }}</span
								>
							</div>
							<div class="flex justify-between items-center text-sm">
								<span class="text-muted-foreground"
									>Margen Error ({{
										(params.margin_variability * 100).toFixed(0)
									}}%)</span
								>
								<span class="font-medium"
									>${{ costingResults.marginError.toFixed(2) }}</span
								>
							</div>
							<div
								class="border-t pt-2 flex justify-between items-center font-semibold"
							>
								<span>Subtotal 1</span>
								<span>${{ costingResults.subtotal1.toFixed(2) }}</span>
							</div>

							<div class="flex justify-between items-center text-sm">
								<span class="text-muted-foreground"
									>Costos Fijos ({{
										(params.fixed_costs * 100).toFixed(0)
									}}%)</span
								>
								<span class="font-medium"
									>${{ costingResults.fixedCosts.toFixed(2) }}</span
								>
							</div>
							<div
								class="border-t pt-2 flex justify-between items-center font-semibold"
							>
								<span>Costo Producción</span>
								<span>${{ costingResults.productionCost.toFixed(2) }}</span>
							</div>

							<div class="flex justify-between items-center text-sm">
								<span class="text-muted-foreground"
									>Mano de Obra ({{
										(params.labor_cost * 100).toFixed(0)
									}}%)</span
								>
								<span class="font-medium"
									>${{ costingResults.laborCost.toFixed(2) }}</span
								>
							</div>
							<div
								class="border-t pt-2 flex justify-between items-center font-semibold text-primary"
							>
								<span>Subtotal Venta</span>
								<span
									>${{ costingResults.subtotalSellingPrice.toFixed(2) }}</span
								>
							</div>

							<div class="flex justify-between items-center text-sm">
								<span class="text-muted-foreground"
									>Depreciación ({{
										(params.equipment_depreciation * 100).toFixed(1)
									}}%)</span
								>
								<span class="font-medium"
									>${{ costingResults.depreciation.toFixed(2) }}</span
								>
							</div>
							<div class="flex justify-between items-center text-sm">
								<span class="text-muted-foreground"
									>Utilidad ({{ (params.profit * 100).toFixed(0) }}%)</span
								>
								<span class="font-medium"
									>${{ costingResults.profit.toFixed(2) }}</span
								>
							</div>
						</CardContent>
						<div class="bg-primary/5 p-6 rounded-b-lg border-t space-y-4">
							<div class="flex flex-col gap-1">
								<span class="text-sm text-muted-foreground font-medium"
									>PRECIO DE VENTA SUGERIDO (TOTAL)</span
								>
								<span class="text-3xl font-bold text-primary"
									>${{ costingResults.suggestedPriceNoTax.toFixed(2) }}</span
								>
							</div>
							<div class="grid grid-cols-2 gap-4 pt-2">
								<div class="bg-background p-3 rounded border">
									<span
										class="text-[10px] text-muted-foreground uppercase block"
										>PVP UNITARIO (CON IMP.)</span
									>
									<span class="font-bold text-lg"
										>${{ costingResults.finalPvp.toFixed(2) }}</span
									>
								</div>
								<div class="bg-background p-3 rounded border">
									<span
										class="text-[10px] text-muted-foreground uppercase block"
										>Margen Neto</span
									>
									<span class="font-bold text-green-600 text-lg"
										>${{
											(
												(costingResults.profit /
													costingResults.suggestedPriceNoTax) *
												100
											).toFixed(1)
										}}%</span
									>
								</div>
							</div>
						</div>
					</Card>
				</div>
			</div>
		</form>
	</div>
</template>
