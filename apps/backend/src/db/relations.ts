import { relations } from 'drizzle-orm';
import { ingredients, unitConversions, recipes, recipeItems } from './schema.js';

export const ingredientsRelations = relations(ingredients, ({ many }) => ({
	unitConversions: many(unitConversions),
	recipeItems: many(recipeItems),
}));

export const unitConversionsRelations = relations(unitConversions, ({ one }) => ({
	ingredient: one(ingredients, {
		fields: [unitConversions.ingredientId],
		references: [ingredients.id],
	}),
}));

export const recipesRelations = relations(recipes, ({ many }) => ({
	recipeItems: many(recipeItems),
}));

export const recipeItemsRelations = relations(recipeItems, ({ one }) => ({
	recipe: one(recipes, {
		fields: [recipeItems.recipeId],
		references: [recipes.id],
	}),
	ingredient: one(ingredients, {
		fields: [recipeItems.ingredientId],
		references: [ingredients.id],
	}),
}));
