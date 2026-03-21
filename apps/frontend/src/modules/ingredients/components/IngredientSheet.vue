<script setup lang="ts">
import { ref, watch } from 'vue'
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import IngredientForm from './IngredientForm.vue'
import UnitConversionsForm from './UnitConversionsForm.vue'
import type { Ingredient } from '../IngredientsService'

const props = defineProps<{
	ingredient: Ingredient | null
	open: boolean
}>()

const emit = defineEmits(['update:open', 'success', 'cancel'])

const activeTab = ref('details')

// Si cambia a cerrado o se abre sin ingrediente, volvemos al tab details
watch(
	() => props.open,
	(isOpen) => {
		if (isOpen && !props.ingredient) {
			activeTab.value = 'details'
		}
	},
)

const handleSuccess = (savedIngredient?: Ingredient) => {
	// Cuando se guarda un nuevo ingrediente, emitimos success al padre (para recargar tabla)
	// Opcionalmente podríamos forzar la actualización del props.ingredient si quisiéramos mantener el sheet abierto
	emit('success', savedIngredient)
}
</script>

<template>
	<Sheet :open="open" @update:open="$emit('update:open', $event)">
		<SheetContent class="sm:max-w-[500px] sm:w-[90vw] overflow-y-auto">
			<SheetHeader class="mb-4">
				<SheetTitle>{{
					ingredient ? 'Editar Ingrediente' : 'Nuevo Ingrediente'
				}}</SheetTitle>
				<SheetDescription>
					Completa los datos del ingrediente en tu almacén y sus conversiones de
					medida.
				</SheetDescription>
			</SheetHeader>

			<Tabs v-model="activeTab" class="w-full">
				<TabsList class="grid w-full grid-cols-2">
					<TabsTrigger value="details">Detalles</TabsTrigger>
					<TabsTrigger value="conversions" :disabled="!ingredient"
						>Unidades</TabsTrigger
					>
				</TabsList>
				<TabsContent value="details" class="pt-4 space-y-4">
					<IngredientForm
						:ingredient="ingredient"
						@success="handleSuccess"
						@cancel="$emit('update:open', false)"
					/>
				</TabsContent>
				<TabsContent value="conversions" class="pt-4">
					<div
						v-if="!ingredient"
						class="text-sm text-center py-6 text-muted-foreground"
					>
						Debes guardar el ingrediente primero para poder agregar unidades de
						medida.
					</div>
					<UnitConversionsForm v-else :ingredientId="ingredient.id" />
				</TabsContent>
			</Tabs>
		</SheetContent>
	</Sheet>
</template>
