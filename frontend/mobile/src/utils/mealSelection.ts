import type { IngredientEdit, MenuItemDetail, OptionGroup, } from '../types/api';


export type IngredientChoice = { action: 'regular' } | { action: 'remove' } | { action: 'extra'; quantity: number };

export interface MealSelection {
  optionIds: number[];
  ingredients: Record<number, IngredientChoice>; 
  quantity: number;
}

export function emptySelection(): MealSelection {
  return { optionIds: [], ingredients: {}, quantity: 1 };
}


export function toggleOption(selection: MealSelection, group: OptionGroup, optionId: number): MealSelection {
  const groupIds = group.options.map((option) => option.id);
  const chosenInGroup = selection.optionIds.filter((id) => groupIds.includes(id));
  const others = selection.optionIds.filter((id) => !groupIds.includes(id));

  let next: number[];
  if (group.kind === 'single') {
    next = chosenInGroup.includes(optionId) && group.minSelect === 0 ? [] : [optionId];
  } else if (chosenInGroup.includes(optionId)) {
    next = chosenInGroup.filter((id) => id !== optionId);
  } else if (chosenInGroup.length >= group.maxSelect) {
    return selection; 
  } else {
    next = [...chosenInGroup, optionId];
  }
  return { ...selection, optionIds: [...others, ...next] };
}

export function setIngredient(selection: MealSelection, ingredientId: number, choice: IngredientChoice): MealSelection {
  const ingredients = { ...selection.ingredients };
  if (choice.action === 'regular') {
    delete ingredients[ingredientId];
  } else {
    ingredients[ingredientId] = choice;
  }
  return { ...selection, ingredients };
}

export function chosenCount(selection: MealSelection, group: OptionGroup): number {
  return group.options.filter((option) => selection.optionIds.includes(option.id)).length;
}


export function missingChoices(meal: MenuItemDetail, selection: MealSelection): string[] {
  return meal.optionGroups
    .filter((group) => chosenCount(selection, group) < group.minSelect)
    .map((group) =>
      group.minSelect === group.maxSelect
        ? `Choose ${group.minSelect} for ${group.title}`
        : `Choose ${group.minSelect} to ${group.maxSelect} for ${group.title}`,
    );
}


export function unitPriceCents(meal: MenuItemDetail, selection: MealSelection): number {
  let total = meal.priceCents;
  for (const group of meal.optionGroups) {
    if (group.priceMode !== 'addon') continue;
    for (const option of group.options) {
      if (selection.optionIds.includes(option.id)) total += option.priceCents;
    }
  }
  for (const ingredient of meal.recipe) {
    const choice = selection.ingredients[ingredient.ingredientId];
    if (choice?.action === 'extra') total += ingredient.extraPriceCents * choice.quantity;
  }
  return total;
}


export function ingredientEdits(selection: MealSelection): IngredientEdit[] {
  return Object.entries(selection.ingredients).map(([id, choice]) =>
    choice.action === 'extra'
      ? { ingredientId: Number(id), action: 'extra', quantity: choice.quantity }
      : { ingredientId: Number(id), action: 'remove' },
  );
}


export function selectionSummary(meal: MenuItemDetail, selection: MealSelection): string {
  const parts: string[] = [];
  for (const ingredient of meal.recipe) {
    const choice = selection.ingredients[ingredient.ingredientId];
    if (choice?.action === 'remove') parts.push(`No ${ingredient.name}`);
    if (choice?.action === 'extra') parts.push(`Extra ${ingredient.name}${choice.quantity > 1 ? ` ×${choice.quantity}` : ''}`);
  }
  for (const group of meal.optionGroups) {
    const labels = group.options.filter((option) => selection.optionIds.includes(option.id)).map((option) => option.label);
    if (labels.length > 0) parts.push(labels.join(', '));
  }
  return parts.join(' · ');
}


export function lineKey(menuItemId: number, selection: MealSelection): string {
  const options = [...selection.optionIds].sort((a, b) => a - b).join(',');
  const edits = Object.entries(selection.ingredients)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([id, choice]) => `${id}:${choice.action === 'extra' ? `x${choice.quantity}` : 'r'}`)
    .join(',');
  return `${menuItemId}|${options}|${edits}`;
}