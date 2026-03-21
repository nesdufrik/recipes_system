<script setup lang="ts">
import { ref, onMounted } from 'vue'
import {
	Plus,
	Search,
	Loader2,
	ChefHat,
	Edit2,
	Trash2,
	ArrowLeft,
} from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
	Card,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from '@/components/ui/card'
import { RecipesService, type Recipe } from '@/modules/recipes/RecipesService'
import RecipeForm from '@/modules/recipes/components/RecipeForm.vue'
import { toast } from 'vue-sonner'

const recipes = ref<Recipe[]>([])
const isLoading = ref(true)
const searchQuery = ref('')

// Estado de la vista (Listado o Formulario)
const isFormOpen = ref(false)
const selectedRecipeId = ref<string | null>(null)

/**
 * Cargar recetas iniciales
 */
const fetchRecipes = async () => {
	isLoading.value = true
	try {
		recipes.value = await RecipesService.getAll()
	} catch (error: any) {
		toast.error('Error al cargar recetas: ' + error.message)
	} finally {
		isLoading.value = false
	}
}

/**
 * Abrir formulario para crear
 */
const openCreateForm = () => {
	selectedRecipeId.value = null
	isFormOpen.value = true
}

/**
 * Abrir formulario para editar
 */
const openEditForm = (id: string) => {
	selectedRecipeId.value = id
	isFormOpen.value = true
}

/**
 * Cerrar formulario
 */
const closeForm = () => {
	isFormOpen.value = false
	selectedRecipeId.value = null
	fetchRecipes()
}

/**
 * Eliminar receta
 */
const deleteRecipe = async (id: string) => {
	if (
		!confirm(
			'¿Estás seguro de eliminar esta receta? Se perderán todos sus ingredientes asociados.',
		)
	)
		return

	try {
		await RecipesService.delete(id)
		toast.success('Receta eliminada')
		fetchRecipes()
	} catch (error: any) {
		toast.error('Error al eliminar: ' + error.message)
	}
}

onMounted(() => {
	fetchRecipes()
})
</script>

<template>
	<div class="space-y-6">
		<!-- CABECERA DINÁMICA -->
		<div class="flex items-center justify-between gap-4">
			<div>
				<h2 class="text-3xl font-bold tracking-tight">
					{{
						isFormOpen
							? selectedRecipeId
								? 'Editar Receta'
								: 'Nueva Receta'
							: 'Recetario'
					}}
				</h2>
				<p class="text-muted-foreground">
					{{
						isFormOpen
							? 'Configura los ingredientes y visualiza el análisis de costos.'
							: 'Gestiona tus preparaciones y calcula sus costos.'
					}}
				</p>
			</div>
			<div class="flex gap-2">
				<Button v-if="isFormOpen" variant="outline" @click="closeForm">
					<ArrowLeft class="mr-2 h-4 w-4" />
					Volver al listado
				</Button>
				<Button v-if="!isFormOpen" @click="openCreateForm" class="shrink-0">
					<Plus class="mr-2 h-4 w-4" />
					Nueva Receta
				</Button>
			</div>
		</div>

		<!-- VISTA DE LISTADO -->
		<template v-if="!isFormOpen">
			<div class="flex items-center gap-2 max-w-sm">
				<div class="relative w-full">
					<Search
						class="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground"
					/>
					<Input
						type="search"
						placeholder="Buscar receta..."
						class="pl-8"
						v-model="searchQuery"
					/>
				</div>
			</div>

			<div
				v-if="isLoading"
				class="flex flex-col items-center justify-center h-64 text-muted-foreground"
			>
				<Loader2 class="h-8 w-8 animate-spin mb-2" />
				<span>Cargando recetario...</span>
			</div>

			<div
				v-else-if="recipes.length === 0"
				class="flex flex-col items-center justify-center h-64 border-2 border-dashed rounded-lg bg-muted/20"
			>
				<ChefHat class="h-12 w-12 text-muted-foreground mb-4" />
				<p class="text-lg font-medium">Aún no tienes recetas</p>
				<p class="text-muted-foreground mb-4">
					Empieza creando tu primera preparación.
				</p>
				<Button variant="outline" @click="openCreateForm"
					>Crear mi primera receta</Button
				>
			</div>

			<div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
				<Card
					v-for="recipe in recipes"
					:key="recipe.id"
					class="group overflow-hidden transition-all hover:shadow-md"
				>
					<div
						class="aspect-video w-full bg-muted relative flex items-center justify-center overflow-hidden"
					>
						<img
							v-if="recipe.image_url"
							:src="recipe.image_url"
							class="object-cover w-full h-full transition-transform group-hover:scale-105"
							alt="Previsualización de receta"
						/>
						<ChefHat v-else class="h-12 w-12 text-muted-foreground/50" />
						<div class="absolute top-2 right-2">
							<span
								class="inline-flex items-center rounded-full bg-background/90 px-2.5 py-0.5 text-xs font-semibold shadow-sm"
							>
								{{ recipe.difficulty }}
							</span>
						</div>
					</div>
					<CardHeader class="p-4 space-y-1">
						<CardTitle class="text-xl">{{ recipe.name }}</CardTitle>
						<CardDescription
							>{{ recipe.yield_quantity }}
							{{ recipe.yield_unit }}</CardDescription
						>
					</CardHeader>
					<CardFooter class="p-4 pt-0 flex justify-end gap-2">
						<Button
							variant="ghost"
							size="icon"
							@click="openEditForm(recipe.id)"
						>
							<Edit2 class="h-4 w-4" />
						</Button>
						<Button
							variant="ghost"
							size="icon"
							class="text-destructive hover:text-destructive"
							@click="deleteRecipe(recipe.id)"
						>
							<Trash2 class="h-4 w-4" />
						</Button>
					</CardFooter>
				</Card>
			</div>
		</template>

		<!-- VISTA DE FORMULARIO -->
		<template v-else>
			<RecipeForm
				:recipe-id="selectedRecipeId"
				@success="closeForm"
				@cancel="closeForm"
			/>
		</template>
	</div>
</template>
