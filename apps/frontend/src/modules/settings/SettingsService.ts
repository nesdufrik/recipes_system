import { fetchApi } from '@/lib/api'
import type { Tables } from '@/types/database.types'

export type CostingParam = Tables<'costing_params'>
export type CostingParamUpdate = Partial<Omit<CostingParam, 'id' | 'userId'>>

export class SettingsService {
	static async getCostingParams(): Promise<CostingParam[]> {
		return fetchApi<CostingParam[]>('/api/profiles/costing')
	}

	static async updateCostingParam(
		id: string,
		updates: CostingParamUpdate,
	): Promise<CostingParam> {
		return fetchApi<CostingParam>(`/api/profiles/costing/${id}`, {
			method: 'PUT',
			body: JSON.stringify(updates)
		})
	}

	static async updateMultipleCostingParams(
		params: { id: string; value_percent: number | string }[],
	): Promise<void> {
		await fetchApi<void>('/api/profiles/costing/batch', {
			method: 'POST',
			body: JSON.stringify(params)
		})
	}
}

