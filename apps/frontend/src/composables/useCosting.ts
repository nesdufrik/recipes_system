import { ref, onMounted } from 'vue'
import { fetchApi } from '@/lib/api'

export interface CostingResults {
	ctmp: number
	marginError: number
	subtotal1: number
	fixedCosts: number
	productionCost: number
	laborCost: number
	subtotalSellingPrice: number
	depreciation: number
	profit: number
	suggestedPriceNoTax: number
	unitPrice: number
	tax: number
	finalPvp: number
}

export function useCosting() {
	const params = ref({
		margin_variability: 0.1,
		fixed_costs: 0.4,
		labor_cost: 0.5,
		equipment_depreciation: 0.125,
		profit: 0.25,
		taxes: 0.16,
	})
	const isLoadingParams = ref(true)

	async function fetchParams() {
		isLoadingParams.value = true
		try {
			const data = await fetchApi<any[]>('/api/profiles/costing')

			if (data && Array.isArray(data)) {
				data.forEach((p: any) => {
					;(params.value as Record<string, number>)[p.slug] = Number(
						p.value_percent
					)
				})
			}
		} catch (error) {
			console.error('Error cargando parámetros de costeo:', error)
		} finally {
			isLoadingParams.value = false
		}
	}

	function calculateCascade(
		ctmp: number,
		yieldQuantity: number = 1,
	): CostingResults {
		const p = params.value

		const marginError = ctmp * (p.margin_variability || 0)
		const subtotal1 = ctmp + marginError

		const fixedCosts = subtotal1 * (p.fixed_costs || 0)
		const productionCost = subtotal1 + fixedCosts

		const laborCost = productionCost * (p.labor_cost || 0)
		const subtotalSellingPrice = productionCost + laborCost

		const depreciation = subtotalSellingPrice * (p.equipment_depreciation || 0)
		const profit = subtotalSellingPrice * (p.profit || 0)

		const suggestedPriceNoTax = subtotalSellingPrice + depreciation + profit

		const unitPrice = Math.round(suggestedPriceNoTax / (yieldQuantity || 1))

		const tax = unitPrice * (p.taxes || 0)
		const finalPvp = unitPrice + tax

		return {
			ctmp,
			marginError,
			subtotal1,
			fixedCosts,
			productionCost,
			laborCost,
			subtotalSellingPrice,
			depreciation,
			profit,
			suggestedPriceNoTax,
			unitPrice,
			tax,
			finalPvp,
		}
	}

	onMounted(() => {
		fetchParams()
	})

	return {
		params,
		isLoadingParams,
		calculateCascade,
		fetchParams,
	}
}
