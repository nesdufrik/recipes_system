import { fetchApi } from '@/lib/api'

export interface DashboardStats {
	totalRecipes: number
	totalIngredients: number
	recentRecipes: any[]
	topExpensiveIngredients: any[]
}

export const DashboardService = {
	async getStats(): Promise<DashboardStats> {
		const data = await fetchApi<any>('/api/dashboard/stats')
		return {
			totalRecipes: data.total_recipes || 0,
			totalIngredients: data.total_ingredients || 0,
			recentRecipes: data.recent_recipes || [],
			topExpensiveIngredients: data.top_expensive_ingredients || []
		}
	},
}

