<script setup lang="ts">
import CostingParamsForm from '../components/CostingParamsForm.vue'
</script>

<template>
	<div class="space-y-6">
		<div>
			<h2 class="text-3xl font-bold tracking-tight">Configuraciones</h2>
			<p class="text-muted-foreground mt-2">
				Ajusta los parámetros financieros y reglas de negocio para calcular tus
				ganancias.
			</p>
		</div>

		<CostingParamsForm />
	</div>
</template>
