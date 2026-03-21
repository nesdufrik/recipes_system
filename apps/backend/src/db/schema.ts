import { pgTable, text, timestamp, boolean, uuid, numeric, integer } from "drizzle-orm/pg-core";

// --- BETTER-AUTH CORE TABLES ---
export const user = pgTable("user", {
	id: text("id").primaryKey(),
	name: text("name").notNull(),
	email: text("email").notNull().unique(),
	emailVerified: boolean("emailVerified").notNull(),
	image: text("image"),
	createdAt: timestamp("createdAt").notNull(),
	updatedAt: timestamp("updatedAt").notNull(),
});

export const session = pgTable("session", {
	id: text("id").primaryKey(),
	expiresAt: timestamp("expiresAt").notNull(),
	token: text("token").notNull().unique(),
	createdAt: timestamp("createdAt").notNull(),
	updatedAt: timestamp("updatedAt").notNull(),
	ipAddress: text("ipAddress"),
	userAgent: text("userAgent"),
	userId: text("userId").notNull().references(() => user.id, { onDelete: "cascade" })
});

export const account = pgTable("account", {
	id: text("id").primaryKey(),
	accountId: text("accountId").notNull(),
	providerId: text("providerId").notNull(),
	userId: text("userId").notNull().references(() => user.id, { onDelete: "cascade" }),
	accessToken: text("accessToken"),
	refreshToken: text("refreshToken"),
	idToken: text("idToken"),
	accessTokenExpiresAt: timestamp("accessTokenExpiresAt"),
	refreshTokenExpiresAt: timestamp("refreshTokenExpiresAt"),
	scope: text("scope"),
	password: text("password"),
	createdAt: timestamp("createdAt").notNull(),
	updatedAt: timestamp("updatedAt").notNull()
});

export const verification = pgTable("verification", {
	id: text("id").primaryKey(),
	identifier: text("identifier").notNull(),
	value: text("value").notNull(),
	expiresAt: timestamp("expiresAt").notNull(),
	createdAt: timestamp("createdAt"),
	updatedAt: timestamp("updatedAt")
});

// --- DOMAIN TABLES (RECIPES SYSTEM) ---

// Removed profiles table. BetterAuth user table is sufficient.

export const costingParams = pgTable("costing_params", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  slug: text("slug").notNull(),
  label: text("label").notNull(),
  valuePercent: numeric("value_percent").notNull(),
  description: text("description"),
});

export const ingredients = pgTable("ingredients", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  purchaseUnit: text("purchase_unit").notNull(),
  purchasePrice: numeric("purchase_price").notNull(),
  purchaseQuantity: numeric("purchase_quantity").default('1'),
  costPerBaseUnit: numeric("cost_per_base_unit"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const unitConversions = pgTable("unit_conversions", {
  // Nota: Esta tabla ahora tiene ingredient_id reflejando tu Supabase real!
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  ingredientId: uuid("ingredient_id").references(() => ingredients.id, { onDelete: "cascade" }),
  unitName: text("unit_name").notNull(),
  gramsFactor: numeric("grams_factor").notNull(),
});

export const recipes = pgTable("recipes", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  yieldQuantity: numeric("yield_quantity").notNull().default('1'),
  yieldUnit: text("yield_unit").default('Unidades'),
  unitWeightGram: numeric("unit_weight_gram"),
  difficulty: text("difficulty"),
  procedureText: text("procedure_text"),
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const recipeItems = pgTable("recipe_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  recipeId: uuid("recipe_id").notNull().references(() => recipes.id, { onDelete: "cascade" }),
  ingredientId: uuid("ingredient_id").notNull().references(() => ingredients.id, { onDelete: "cascade" }),
  quantityUsed: numeric("quantity_used").notNull(),
  unitUsed: text("unit_used").notNull(),
  quantityInBaseUnit: numeric("quantity_in_base_unit").notNull(),
  sortOrder: integer("sort_order").default(0),
});
