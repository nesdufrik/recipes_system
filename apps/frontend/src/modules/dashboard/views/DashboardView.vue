<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { DashboardService, type DashboardStats } from '../DashboardService'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card'
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { useRouter } from 'vue-router'
import {
	ChefHat,
	ShoppingBasket,
	Clock,
	AlertTriangle,
	Loader2,
	ArrowRight,
} from 'lucide-vue-next'
import { toast } from 'vue-sonner'

const router = useRouter()
const stats = ref<DashboardStats | null>(null)
const isLoading = ref(true)

onMounted(async () => {
	try {
		stats.value = await DashboardService.getStats()
	} catch (error: any) {
		toast.error('Error al cargar datos del panel: ' + error.message)
	} finally {
		isLoading.value = false
	}
})

const formatCurrency = (value: number) => {
	return new Intl.NumberFormat('es-BO', {
		style: 'currency',
		currency: 'BOB',
		minimumFractionDigits: 2,
		maximumFractionDigits: 4,
	}).format(value)
}

const formatDate = (dateString: string) => {
	return new Date(dateString).toLocaleDateString('es-ES', {
		year: 'numeric',
		month: 'short',
		day: 'numeric',
	})
}
</script>

<template>
	<div class="space-y-6">
		<div>
			<h2 class="text-3xl font-bold tracking-tight">Dashboard</h2>
			<p class="text-muted-foreground">
				Bienvenido al resumen de tus Recetas y Almacén.
			</p>
		</div>

		<div
			v-if="isLoading"
			class="flex flex-col items-center justify-center p-12 text-muted-foreground"
		>
			<Loader2 class="h-8 w-8 animate-spin mb-4" />
			<p>Cargando métricas...</p>
		</div>

		<template v-else-if="stats">
			<!-- KPI Cards -->
			<div class="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
				<Card>
					<CardHeader
						class="flex flex-row items-center justify-between space-y-0 pb-2"
					>
						<CardTitle class="text-sm font-medium">
							Total de Recetas
						</CardTitle>
						<ChefHat class="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div class="text-2xl font-bold">{{ stats.totalRecipes }}</div>
						<p class="text-xs text-muted-foreground pt-1">
							Preparaciones estandarizadas.
						</p>
					</CardContent>
				</Card>

				<Card>
					<CardHeader
						class="flex flex-row items-center justify-between space-y-0 pb-2"
					>
						<CardTitle class="text-sm font-medium">
							Total Ingredientes
						</CardTitle>
						<ShoppingBasket class="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div class="text-2xl font-bold">{{ stats.totalIngredients }}</div>
						<p class="text-xs text-muted-foreground pt-1">
							Insumos base registrados.
						</p>
					</CardContent>
				</Card>
			</div>

			<!-- Tablas de Resumen Rapido -->
			<div class="grid gap-4 md:grid-cols-2 lg:grid-cols-7 mt-4">
				<!-- Ingredientes Más Costosos -->
				<Card class="col-span-4">
					<CardHeader>
						<div class="flex items-center gap-2">
							<AlertTriangle class="h-5 w-5 text-amber-500" />
							<CardTitle>Top Insumos Riesgosos</CardTitle>
						</div>
						<CardDescription>
							Ingredientes con mayor peso económico por unidad base
							(Kilo/Litro/Ud).
						</CardDescription>
					</CardHeader>
					<CardContent>
						<Table v-if="stats.topExpensiveIngredients.length > 0">
							<TableHeader>
								<TableRow>
									<TableHead>Ingrediente</TableHead>
									<TableHead class="text-right">Unidad</TableHead>
									<TableHead class="text-right">Precio</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								<TableRow
									v-for="ing in stats.topExpensiveIngredients"
									:key="ing.id"
								>
									<TableCell class="font-medium">{{ ing.name }}</TableCell>
									<TableCell class="text-right">{{
										ing.purchase_unit
									}}</TableCell>
									<TableCell class="text-right text-destructive font-semibold">
										{{ formatCurrency(Number(ing.purchase_price)) }}
									</TableCell>
								</TableRow>
							</TableBody>
						</Table>
						<div v-else class="text-center p-4 text-muted-foreground">
							No hay ingredientes registrados.
						</div>
					</CardContent>
				</Card>

				<!-- Últimas Recetas -->
				<Card class="col-span-3">
					<CardHeader>
						<div class="flex items-center justify-between">
							<div class="flex items-center gap-2">
								<Clock class="h-5 w-5 text-blue-500" />
								<CardTitle>Últimas Recetas</CardTitle>
							</div>
							<Button
								variant="ghost"
								size="sm"
								@click="router.push('/recipes')"
							>
								Ver todo
								<ArrowRight class="ml-2 h-4 w-4" />
							</Button>
						</div>
						<CardDescription> Preparaciones recientes. </CardDescription>
					</CardHeader>
					<CardContent>
						<div class="space-y-4">
							<div
								v-for="recipe in stats.recentRecipes"
								:key="recipe.id"
								class="flex items-center justify-between py-2 border-b last:border-0"
							>
								<div class="space-y-1">
									<p class="text-sm font-medium leading-none">
										{{ recipe.name }}
									</p>
									<p class="text-xs text-muted-foreground">
										{{ formatDate(recipe.created_at) }}
									</p>
								</div>
								<div
									class="text-xs font-semibold px-2 py-1 bg-muted rounded-full"
								>
									Rinde: {{ recipe.yield_quantity }} {{ recipe.yield_unit }}
								</div>
							</div>
						</div>
					</CardContent>
				</Card>
			</div>
		</template>
	</div>
</template>
