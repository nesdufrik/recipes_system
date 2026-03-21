<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { SettingsService, type CostingParam } from '../SettingsService'
import { toast } from 'vue-sonner'
import { Button } from '@/components/ui/button'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Loader2, Save } from 'lucide-vue-next'

type CostingParamDisplay = CostingParam & { display_percent: number }
const paramsList = ref<CostingParamDisplay[]>([])
const isLoading = ref(true)
const isSaving = ref(false)

// Cargar parámetros al iniciar
async function fetchParams() {
	isLoading.value = true
	try {
		const data = await SettingsService.getCostingParams()
		paramsList.value = data.map((p: any) => ({
			...p,
			display_percent: Number((Number(p.valuePercent || p.value_percent || 0) * 100).toFixed(2)),
		}))
	} catch (error: any) {
		toast.error('Error cargando parámetros de costeo: ' + error.message)
	} finally {
		isLoading.value = false
	}
}

// Guardar todos los parámetros de golpe
async function saveParams() {
	isSaving.value = true
	try {
		// Enviar solo el id y el nuevo valor porcentual modificado a BD
		const updates = paramsList.value.map((p) => ({
			id: p.id,
			value_percent: Number((Number(p.display_percent) / 100).toFixed(4)),
		}))

		await SettingsService.updateMultipleCostingParams(updates)
		toast.success('Parámetros de costeo actualizados correctamente.')
	} catch (error: any) {
		toast.error('Error guardando los parámetros: ' + error.message)
	} finally {
		isSaving.value = false
	}
}

onMounted(() => {
	fetchParams()
})
</script>

<template>
	<Card>
		<CardHeader>
			<div class="flex items-center justify-between">
				<div>
					<CardTitle>Parámetros Globales de Costeo</CardTitle>
					<CardDescription>
						Estos porcentajes aplican para los cálculos de la Cascada de Costos
						de todas tus recetas.
					</CardDescription>
				</div>
				<Button @click="saveParams" :disabled="isSaving || isLoading">
					<Loader2 v-if="isSaving" class="mr-2 h-4 w-4 animate-spin" />
					<Save v-else class="mr-2 h-4 w-4" />
					Guardar Cambios
				</Button>
			</div>
		</CardHeader>
		<CardContent>
			<div v-if="isLoading" class="flex justify-center p-8">
				<Loader2 class="h-8 w-8 animate-spin text-muted-foreground" />
			</div>

			<div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
				<!-- Mostramos cada parámetro como una tarjeta pequeña editable -->
				<div
					v-for="param in paramsList"
					:key="param.slug"
					class="space-y-3 p-4 border rounded-lg bg-card"
				>
					<div class="space-y-1">
						<Label class="text-base font-semibold">{{ param.label }}</Label>
						<p class="text-[0.8rem] text-muted-foreground min-h-[40px]">
							{{ param.description }}
						</p>
					</div>
					<div class="relative">
						<Input
							type="number"
							step="0.01"
							min="0"
							v-model="param.display_percent"
							class="pr-8"
						/>
						<span
							class="absolute inset-y-0 right-3 flex items-center text-muted-foreground text-sm pointer-events-none"
						>
							%
						</span>
					</div>
					<p class="text-xs text-muted-foreground pt-1">
						(Valor matemático:
						{{ (Number(param.display_percent) / 100).toFixed(4) }})
					</p>
				</div>
			</div>
		</CardContent>
	</Card>
</template>
