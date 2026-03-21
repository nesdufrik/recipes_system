import type { RouteRecordRaw } from 'vue-router'

export const routes: RouteRecordRaw[] = [
	{
		path: '/login',
		name: 'login',
		component: () => import('@/modules/auth/views/LoginView.vue'),
		meta: { layout: 'auth' },
	},
	{
		path: '/register',
		name: 'register',
		component: () => import('@/modules/auth/views/RegisterView.vue'),
		meta: { layout: 'auth' },
	},
	{
		path: '/',
		component: () => import('@/layouts/AppLayout.vue'),
		meta: { requiresAuth: true },
		children: [
			{
				path: '',
				name: 'dashboard',
				component: () => import('@/modules/dashboard/views/DashboardView.vue'),
			},
			{
				path: 'ingredients',
				name: 'ingredients',
				component: () =>
					import('@/modules/ingredients/views/IngredientsView.vue'),
			},
			{
				path: 'recipes',
				name: 'recipes',
				component: () => import('@/modules/recipes/views/RecipesView.vue'),
			},
			{
				path: 'settings',
				name: 'settings',
				component: () => import('@/modules/settings/views/SettingsView.vue'),
			},
		],
	},
	{
		path: '/:pathMatch(.*)*',
		redirect: '/',
	},
]
