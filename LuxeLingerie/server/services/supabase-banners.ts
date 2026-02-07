import { supabase } from "./supabase";
import type { InsertBanner } from "@shared/schema";

// Get all banners
export async function getBanners() {
  const { data, error } = await supabase
    .from("banners")
    .select("*")
    .or("is_active.eq.true,is_active.is.null")
    .order("order", { ascending: true });
  if (error) throw error;
  return data;
}

// Create a banner
export async function createBanner(banner: InsertBanner) {
  const { data, error } = await supabase.from("banners").insert([banner]).select().single();
  if (error) throw error;
  return data;
}

// Update a banner
export async function updateBanner(id: number, updates: Partial<InsertBanner>) {
  const { data, error } = await supabase.from("banners").update(updates).eq("id", id).select().single();
  if (error) throw error;
  return data;
}

// Delete a banner
export async function deleteBanner(id: number) {
  const { error } = await supabase.from("banners").delete().eq("id", id);
  if (error) throw error;
  return true;
} 