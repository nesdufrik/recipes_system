import { fetchApi } from '@/lib/api'
import type { Tables } from '@/types/database.types'

export type Recipe = Tables<'recipes'>
export type RecipeInsert = Partial<Tables<'recipes'>>
export type RecipeUpdate = Partial<Tables<'recipes'>>

export type RecipeItem = Tables<'recipe_items'> & {
	ingredients?: Tables<'ingredients'> | null
}
export type RecipeItemInsert = Partial<Tables<'recipe_items'>>
export type RecipeItemUpdate = Partial<Tables<'recipe_items'>>

export type FullRecipe = Recipe & {
	recipe_items: RecipeItem[]
}

export const RecipesService = {
	async getAll(): Promise<Recipe[]> {
		return fetchApi<Recipe[]>('/api/recipes')
	},

	async getById(id: string): Promise<FullRecipe> {
		return fetchApi<FullRecipe>(`/api/recipes/${id}`)
	},

	async create(recipe: RecipeInsert): Promise<Recipe> {
		return fetchApi<Recipe>('/api/recipes', {
			method: 'POST',
			body: JSON.stringify(recipe)
		})
	},

	async update(id: string, updates: RecipeUpdate): Promise<Recipe> {
		return fetchApi<Recipe>(`/api/recipes/${id}`, {
			method: 'PUT',
			body: JSON.stringify(updates)
		})
	},

	async upsertItem(item: RecipeItemInsert | RecipeItemUpdate): Promise<void> {
		await fetchApi<void>('/api/recipes/items', {
			method: 'POST',
			body: JSON.stringify(item)
		})
	},

	async deleteItem(id: string): Promise<void> {
		await fetchApi<void>(`/api/recipes/items/${id}`, { method: 'DELETE' })
	},

	async delete(id: string): Promise<void> {
		await fetchApi<void>(`/api/recipes/${id}`, { method: 'DELETE' })
	},
}

