<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'
import { AuthService } from '@/modules/auth/AuthService'
import { useRouter } from 'vue-router'
import {
	LayoutDashboard,
	ShoppingBasket,
	ChefHat,
	LogOut,
	ChevronUp,
	User2,
	Settings,
} from 'lucide-vue-next'
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarInset,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarProvider,
	SidebarTrigger,
} from '@/components/ui/sidebar'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const authStore = useAuthStore()
const router = useRouter()

const navItems = [
	{ title: 'Dashboard', icon: LayoutDashboard, route: 'dashboard' },
	{ title: 'Ingredientes', icon: ShoppingBasket, route: 'ingredients' },
	{ title: 'Recetas', icon: ChefHat, route: 'recipes' },
	{ title: 'Configuración', icon: Settings, route: 'settings' },
]

const handleLogout = async () => {
	await AuthService.signOut()
	router.push({ name: 'login' })
}
</script>

<template>
	<SidebarProvider>
		<Sidebar collapsible="icon">
			<SidebarHeader class="p-4 border-b">
				<div class="flex items-center gap-2 px-1">
					<div
						class="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground"
					>
						<ChefHat class="h-5 w-5" />
					</div>
					<span class="font-bold text-lg group-data-[collapsible=icon]:hidden"
						>Recetas & Costos</span
					>
				</div>
			</SidebarHeader>

			<SidebarContent>
				<SidebarGroup>
					<SidebarGroupLabel>Principal</SidebarGroupLabel>
					<SidebarGroupContent>
						<SidebarMenu>
							<SidebarMenuItem v-for="item in navItems" :key="item.title">
								<SidebarMenuButton as-child :tooltip="item.title">
									<router-link :to="{ name: item.route }">
										<component :is="item.icon" />
										<span>{{ item.title }}</span>
									</router-link>
								</SidebarMenuButton>
							</SidebarMenuItem>
						</SidebarMenu>
					</SidebarGroupContent>
				</SidebarGroup>
			</SidebarContent>

			<SidebarFooter>
				<SidebarMenu>
					<SidebarMenuItem>
						<DropdownMenu>
							<DropdownMenuTrigger as-child>
								<SidebarMenuButton
									size="lg"
									class="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
								>
									<div
										class="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-muted-foreground"
									>
										<User2 class="h-4 w-4" />
									</div>
									<div
										class="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden"
									>
										<span class="truncate font-semibold">{{
											authStore.user?.name || 'Usuario'
										}}</span>
										<span class="truncate text-xs">{{
											authStore.user?.email
										}}</span>
									</div>
									<ChevronUp
										class="ml-auto size-4 group-data-[collapsible=icon]:hidden"
									/>
								</SidebarMenuButton>
							</DropdownMenuTrigger>
							<DropdownMenuContent
								side="top"
								class="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
								align="end"
								:side-offset="4"
							>
								<DropdownMenuItem
									@click="handleLogout"
									class="text-destructive"
								>
									<LogOut class="mr-2 h-4 w-4" />
									Cerrar Sesión
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					</SidebarMenuItem>
				</SidebarMenu>
			</SidebarFooter>
		</Sidebar>

		<SidebarInset>
			<header
				class="flex h-16 shrink-0 items-center gap-2 border-b px-4 sticky top-0 bg-background z-10"
			>
				<SidebarTrigger class="-ml-1" />
				<div class="h-4 w-px bg-border mx-2" />
				<h1 class="text-sm font-medium">Panel de Gestión</h1>
			</header>
			<main class="flex-1 p-6 md:p-8">
				<router-view />
			</main>
		</SidebarInset>
	</SidebarProvider>
</template>
