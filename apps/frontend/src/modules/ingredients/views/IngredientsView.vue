<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Plus, Search, Loader2, Edit2, Trash2 } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table'
import {
	IngredientsService,
	type Ingredient,
} from '@/modules/ingredients/IngredientsService'
import IngredientSheet from '@/modules/ingredients/components/IngredientSheet.vue'
import { toast } from 'vue-sonner'

const ingredients = ref<Ingredient[]>([])
const isLoading = ref(true)
const searchQuery = ref('')

// Estado del form sheet
const isSheetOpen = ref(false)
const selectedIngredient = ref<Ingredient | null>(null)

/**
 * Cargar ingredientes iniciales
 */
const fetchIngredients = async () => {
	isLoading.value = true
	try {
		ingredients.value = await IngredientsService.getAll()
	} catch (error: any) {
		toast.error('Error al cargar ingredientes: ' + error.message)
	} finally {
		isLoading.value = false
	}
}

/**
 * Abrir modal para crear
 */
const openCreateDialog = () => {
	selectedIngredient.value = null
	isSheetOpen.value = true
}

/**
 * Abrir modal para editar
 */
const openEditDialog = (ingredient: Ingredient) => {
	selectedIngredient.value = ingredient
	isSheetOpen.value = true
}

/**
 * Eliminar ingrediente
 */
const deleteIngredient = async (id: string) => {
	if (!confirm('¿Estás seguro de eliminar este ingrediente?')) return

	try {
		await IngredientsService.delete(id)
		toast.success('Ingrediente eliminado')
		fetchIngredients()
	} catch (error: any) {
		toast.error('Error al eliminar: ' + error.message)
	}
}

const handleSuccess = (savedIngredient?: Ingredient) => {
	if (savedIngredient) {
		selectedIngredient.value = savedIngredient
	}
	fetchIngredients()
}

onMounted(() => {
	fetchIngredients()
})
</script>

<template>
	<div class="space-y-6">
		<div class="flex items-center justify-between gap-4">
			<div>
				<h2 class="text-3xl font-bold tracking-tight">Ingredientes</h2>
				<p class="text-muted-foreground">
					Gestiona tu inventario y precios de compra.
				</p>
			</div>
			<Button @click="openCreateDialog" class="shrink-0">
				<Plus class="mr-2 h-4 w-4" />
				Nuevo Ingrediente
			</Button>
		</div>

		<div class="flex items-center gap-2 max-w-sm">
			<div class="relative w-full">
				<Search
					class="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground"
				/>
				<Input
					type="search"
					placeholder="Buscar ingrediente..."
					class="pl-8"
					v-model="searchQuery"
				/>
			</div>
		</div>

		<div class="rounded-md border bg-background">
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>Nombre</TableHead>
						<TableHead>Unidad Compra</TableHead>
						<TableHead class="text-right">Precio / Cant.</TableHead>
						<TableHead class="text-right">Acciones</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					<TableRow v-if="isLoading">
						<TableCell colspan="4" class="h-24 text-center">
							<div class="flex justify-center items-center gap-2">
								<Loader2 class="h-4 w-4 animate-spin" />
								<span>Cargando ingredientes...</span>
							</div>
						</TableCell>
					</TableRow>

					<TableRow v-else-if="ingredients.length === 0">
						<TableCell
							colspan="4"
							class="h-24 text-center text-muted-foreground"
						>
							No se encontraron ingredientes. Crea uno nuevo para comenzar.
						</TableCell>
					</TableRow>

					<TableRow v-for="item in ingredients" :key="item.id">
						<TableCell class="font-medium">{{ item.name }}</TableCell>
						<TableCell>{{ item.purchase_unit }}</TableCell>
						<TableCell class="text-right font-mono text-sm">
							${{ item.purchase_price.toLocaleString() }} /
							{{ item.purchase_quantity }}
						</TableCell>
						<TableCell class="text-right">
							<div class="flex justify-end gap-2">
								<Button
									variant="ghost"
									size="icon"
									@click="openEditDialog(item)"
								>
									<Edit2 class="h-4 w-4" />
								</Button>
								<Button
									variant="ghost"
									size="icon"
									class="text-destructive hover:text-destructive"
									@click="deleteIngredient(item.id)"
								>
									<Trash2 class="h-4 w-4" />
								</Button>
							</div>
						</TableCell>
					</TableRow>
				</TableBody>
			</Table>
		</div>

		<!-- Formulario y Conversiones -->
		<IngredientSheet
			:ingredient="selectedIngredient"
			v-model:open="isSheetOpen"
			@success="handleSuccess"
		/>
	</div>
</template>
