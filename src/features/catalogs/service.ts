import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';
import type { Category, Brand, UnitOfMeasure } from './types';

/**
 * Catálogos de soporte (categorías, marcas, unidades). Se consultan para
 * poblar los selectores del formulario de producto y se gestionan desde
 * la pantalla de Configuración de catálogos.
 */
export const catalogsService = {
  async listCategories(): Promise<Category[]> {
    const { data, error } = await supabase
      .from('categories')
      .select('id, code, name, description, status')
      .order('name');
    if (error) throw error;
    return (data ?? []) as Category[];
  },

  async createCategory(input: {
    code: string;
    name: string;
    description?: string | null;
  }, companyId: string): Promise<Category> {
    const payload: Database['public']['Tables']['categories']['Insert'] = {
      company_id: companyId,
      code: input.code.trim(),
      name: input.name.trim(),
      description: input.description?.trim() || null,
    };
    const { data, error } = await supabase
      .from('categories')
      .insert(payload)
      .select('id, code, name, description, status')
      .single();
    if (error) throw error;
    return data as Category;
  },

  async listBrands(): Promise<Brand[]> {
    const { data, error } = await supabase
      .from('brands')
      .select('id, code, name, status')
      .order('name');
    if (error) throw error;
    return (data ?? []) as Brand[];
  },

  async createBrand(
    input: { code: string; name: string },
    companyId: string,
  ): Promise<Brand> {
    const payload: Database['public']['Tables']['brands']['Insert'] = {
      company_id: companyId,
      code: input.code.trim(),
      name: input.name.trim(),
    };
    const { data, error } = await supabase
      .from('brands')
      .insert(payload)
      .select('id, code, name, status')
      .single();
    if (error) throw error;
    return data as Brand;
  },

  async listUnits(): Promise<UnitOfMeasure[]> {
    const { data, error } = await supabase
      .from('units_of_measure')
      .select('id, code, name, abbreviation, status')
      .order('name');
    if (error) throw error;
    return (data ?? []) as UnitOfMeasure[];
  },

  async createUnit(
    input: { code: string; name: string; abbreviation: string },
    companyId: string,
  ): Promise<UnitOfMeasure> {
    const payload: Database['public']['Tables']['units_of_measure']['Insert'] = {
      company_id: companyId,
      code: input.code.trim(),
      name: input.name.trim(),
      abbreviation: input.abbreviation.trim(),
    };
    const { data, error } = await supabase
      .from('units_of_measure')
      .insert(payload)
      .select('id, code, name, abbreviation, status')
      .single();
    if (error) throw error;
    return data as UnitOfMeasure;
  },
};
