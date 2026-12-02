import { supabase } from "@/lib/supabase/client";

import type {
  categoryType,
  createCategoryInput,
  financialCategory,
  updateCategoryInput,
} from "@/types/finances";

type categoryRow = {
  id: string;
  user_id: string | null;
  name: string;
  type: categoryType;
  icon: string | null;
  color: string | null;
  is_default: boolean;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
};

function mapCategory(row: categoryRow): financialCategory {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    type: row.type,
    icon: row.icon,
    color: row.color,
    isDefault: row.is_default,
    isArchived: row.is_archived,
  };
}

async function getAuthenticatedUserId(): Promise<string> {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) throw error;

  if (!user) {
    throw new Error("You must be signed in to manage categories.");
  }

  return user.id;
}

function validateCategoryName(name: string): string {
  const trimmedName = name.trim();

  if (!trimmedName) {
    throw new Error("Category name cannot be empty.");
  }

  return trimmedName;
}

function handleCategoryError(error: { code?: string; message: string }): never {
  if (error.code === "23505") {
    throw new Error("A category with this name already exists for this type.");
  }

  throw error;
}

// Fetch all active categories visible to the current user.
export async function getCategories(
  type?: categoryType,
): Promise<financialCategory[]> {
  let query = supabase
    .from("categories")
    .select("*")
    .eq("is_archived", false)
    .order("name", { ascending: true });

  if (type) {
    query = query.eq("type", type);
  }

  const { data, error } = await query;

  if (error) throw error;

  return (data as categoryRow[]).map(mapCategory);
}

// Create a custom category for the authenticated user.
export async function createCategory(
  input: createCategoryInput,
): Promise<financialCategory> {
  const userId = await getAuthenticatedUserId();
  const name = validateCategoryName(input.name);

  const { data, error } = await supabase
    .from("categories")
    .insert({
      user_id: userId,
      name,
      type: input.type,
      icon: input.icon?.trim() || null,
      color: input.color ?? null,
      is_default: false,
      is_archived: false,
    })
    .select("*")
    .single();

  if (error) handleCategoryError(error);

  return mapCategory(data as categoryRow);
}

// Update an existing custom category.
export async function updateCategory(
  categoryId: string,
  input: updateCategoryInput,
): Promise<financialCategory> {
  const userId = await getAuthenticatedUserId();

  const updates: {
    name?: string;
    icon?: string | null;
    color?: string | null;
  } = {};

  if (input.name !== undefined) {
    updates.name = validateCategoryName(input.name);
  }

  if (input.icon !== undefined) {
    updates.icon = input.icon?.trim() || null;
  }

  if (input.color !== undefined) {
    updates.color = input.color;
  }

  if (Object.keys(updates).length === 0) {
    throw new Error("No category changes were provided.");
  }

  const { data, error } = await supabase
    .from("categories")
    .update(updates)
    .eq("id", categoryId)
    .eq("user_id", userId)
    .eq("is_default", false)
    .eq("is_archived", false)
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      handleCategoryError(error);
    }

    if (error.code === "PGRST116") {
      throw new Error(
        "Category not found or you do not have permission to edit it.",
      );
    }

    throw error;
  }

  return mapCategory(data as categoryRow);
}

// Archive a custom category without deleting its historical references.
export async function archiveCategory(
  categoryId: string,
): Promise<financialCategory> {
  const userId = await getAuthenticatedUserId();

  const { data, error } = await supabase
    .from("categories")
    .update({ is_archived: true })
    .eq("id", categoryId)
    .eq("user_id", userId)
    .eq("is_default", false)
    .eq("is_archived", false)
    .select("*")
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      throw new Error(
        "Category not found or you do not have permission to archive it.",
      );
    }

    throw error;
  }

  return mapCategory(data as categoryRow);
}
