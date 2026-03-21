import { fetchApi } from '@/lib/api'
import type { Tables } from '@/types/database.types'

export type Ingredient = Tables<'ingredients'> & {
	unit_conversions?: Tables<'unit_conversions'>[]
}
export type IngredientInsert = Partial<Tables<'ingredients'>>
export type IngredientUpdate = Partial<Tables<'ingredients'>>

export const IngredientsService = {
	async getAll(): Promise<Ingredient[]> {
		return fetchApi<Ingredient[]>('/api/ingredients')
	},

	async create(ingredient: IngredientInsert): Promise<Ingredient> {
		return fetchApi<Ingredient>('/api/ingredients', {
			method: 'POST',
			body: JSON.stringify(ingredient)
		})
	},

	async update(id: string, updates: IngredientUpdate): Promise<Ingredient> {
		return fetchApi<Ingredient>(`/api/ingredients/${id}`, {
			method: 'PUT',
			body: JSON.stringify(updates)
		})
	},

	async delete(id: string): Promise<void> {
		await fetchApi<void>(`/api/ingredients/${id}`, { method: 'DELETE' })
	},
}

export type UnitConversion = Tables<'unit_conversions'>
export type UnitConversionInsert = Partial<Tables<'unit_conversions'>>
export type UnitConversionUpdate = Partial<Tables<'unit_conversions'>>

export const UnitConversionsService = {
	async getByIngredientId(ingredientId: string): Promise<UnitConversion[]> {
		return fetchApi<UnitConversion[]>(`/api/unit-conversions/ingredient/${ingredientId}`)
	},

	async create(conversion: UnitConversionInsert): Promise<UnitConversion> {
		return fetchApi<UnitConversion>('/api/unit-conversions', {
			method: 'POST',
			body: JSON.stringify(conversion)
		})
	},

	async delete(id: string): Promise<void> {
		await fetchApi<void>(`/api/unit-conversions/${id}`, { method: 'DELETE' })
	},
}
