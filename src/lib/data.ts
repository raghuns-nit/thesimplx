import { supabase } from './supabase';
import type { Category, Product, Settings, Enquiry, ActivityLog, Brand } from '../types';

// ── Categories ──────────────────────────────────────────────

export async function loadCategories(): Promise<Category[]> {
  const [catRes, prodRes] = await Promise.all([
    supabase.from('categories').select('*').order('sort_order', { ascending: true }),
    supabase.from('products').select('category_id'),
  ]);

  if (catRes.error) {
    console.error('loadCategories:', catRes.error);
    return [];
  }

  const counts: Record<string, number> = {};
  if (!prodRes.error) {
    (prodRes.data || []).forEach((p) => {
      counts[p.category_id] = (counts[p.category_id] || 0) + 1;
    });
  }

  return (catRes.data || []).map((c) => ({
    ...c,
    product_count: counts[c.id] || 0,
  }));
}

// ── Brands ─────────────────────────────────────────────────

export async function loadBrands(): Promise<Brand[]> {
  const { data, error } = await supabase
    .from('brands')
    .select('*')
    .order('sort_order', { ascending: true });
  if (error) { console.error('loadBrands:', error); return []; }
  return data || [];
}

export async function loadBrandBySlug(slug: string): Promise<Brand | null> {
  const { data, error } = await supabase
    .from('brands')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();
  if (error) { console.error('loadBrandBySlug:', error); return null; }
  return data;
}

export async function loadProductsByBrandName(brandName: string): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .ilike('brand', brandName)
    .order('sort_order', { ascending: true });
  if (error) { console.error('loadProductsByBrandName:', error); return []; }
  return data || [];
}

// ── Products ────────────────────────────────────────────────

export async function loadProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('sort_order', { ascending: true });
  if (error) { console.error('loadProducts:', error); return []; }
  return data || [];
}

export async function loadProductsByCategory(categoryId: string): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('category_id', categoryId)
    .order('sort_order', { ascending: true });
  if (error) { console.error('loadProductsByCategory:', error); return []; }
  return data || [];
}

export async function loadProductById(id: string): Promise<Product | null> {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error) { console.error('loadProductById:', error); return null; }
  return data;
}

// ── Settings ────────────────────────────────────────────────

export async function loadSettings(): Promise<Settings | null> {
  const { data, error } = await supabase
    .from('settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();
  if (error) { console.error('loadSettings:', error); return null; }
  return data;
}

export async function saveSettings(settings: Partial<Settings>): Promise<boolean> {
  const { error } = await supabase.from('settings').upsert({
    id: 1,
    ...settings,
    updated_at: new Date().toISOString(),
  });
  if (error) { console.error('saveSettings:', error); return false; }
  return true;
}

// ── Enquiries ───────────────────────────────────────────────

export async function loadEnquiries(): Promise<Enquiry[]> {
  const { data, error } = await supabase
    .from('enquiries')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) { console.error('loadEnquiries:', error); return []; }
  return data || [];
}

export async function insertEnquiry(enquiry: {
  name: string;
  email: string | null;
  phone: string;
  message: string;
  attachment_path?: string | null;
  attachment_name?: string | null;
}): Promise<boolean> {
  const { error } = await supabase.from('enquiries').insert(enquiry);
  if (error) { console.error('insertEnquiry:', error); return false; }
  return true;
}

export async function updateEnquiry(
  id: string,
  updates: { assignee?: string; status?: string; comment?: string },
): Promise<boolean> {
  const { error } = await supabase
    .from('enquiries')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) { console.error('updateEnquiry:', error); return false; }
  return true;
}

export async function setEnquiryArchived(id: string, archived: boolean): Promise<boolean> {
  const { error } = await supabase
    .from('enquiries')
    .update({ archived, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) { console.error('setEnquiryArchived:', error); return false; }
  return true;
}

// ── Activity Logs ───────────────────────────────────────────

export async function loadActivityLogs(): Promise<ActivityLog[]> {
  const { data, error } = await supabase
    .from('activity_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) { console.error('loadActivityLogs:', error); return []; }
  return data || [];
}

export async function logActivity(
  action: string,
  entityType: string,
  entityId: string,
  details?: string,
): Promise<void> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from('activity_logs').insert({
      username: user?.email || 'system',
      action,
      entity_type: entityType,
      entity_id: entityId,
      ...(details ? { details } : {}),
    });
    if (error) console.error('logActivity:', error);
  } catch (e) {
    console.error('logActivity exception:', e);
  }
}

// ── Admin Users ────────────────────────────────────────────

export interface AdminUser {
  id: string;
  email: string;
  created_at: string;
}

async function callAdminUsersApi<T>(
  method: 'GET' | 'POST',
  body?: Record<string, unknown>,
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) return { ok: false, error: 'You are signed out. Please sign in again.' };

  const { data, error } = await supabase.functions.invoke<{ error?: string } & Record<string, unknown>>(
    'create-admin-user',
    { method, body },
  );
  if (error) {
    let serverMessage = '';
    const context = (error as { context?: Response }).context;
    if (context && typeof (context as Response).json === 'function') {
      try {
        const payload = await (context as Response).json();
        if (payload && typeof payload.error === 'string') serverMessage = payload.error;
      } catch {
        // body unreadable — fall through to generic handling
      }
    }
    if (serverMessage) return { ok: false, error: serverMessage };
    if (error.name === 'FunctionsHttpError') {
      const status = context?.status ?? 0;
      if (status === 401) return { ok: false, error: 'Your session has expired. Please sign in again.' };
      if (status === 409) return { ok: false, error: 'An account with this email already exists.' };
      return { ok: false, error: 'The server could not complete the request. Please try again.' };
    }
    return { ok: false, error: 'Could not reach the server. Please check your connection and try again.' };
  }
  if (data && typeof data.error === 'string') {
    return { ok: false, error: data.error };
  }
  return { ok: true, data: data as T };
}

export async function listAdminUsers(): Promise<AdminUser[]> {
  const res = await callAdminUsersApi<{ users: AdminUser[] }>('GET');
  if (!res.ok) {
    console.error('listAdminUsers:', res.error);
    return [];
  }
  return Array.isArray(res.data.users) ? res.data.users : [];
}

export async function createAdminUser(
  email: string,
  password: string,
): Promise<{ ok: boolean; error?: string }> {
  const res = await callAdminUsersApi<{ user: AdminUser }>('POST', { email, password });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

// ── Image Upload ───────────────────────────────────────────

export async function uploadEnquiryAttachment(file: File): Promise<string | null> {
  const extension = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `pending/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage
    .from('enquiry-attachments')
    .upload(path, file, { contentType: file.type, upsert: false });

  if (error) {
    console.error('uploadEnquiryAttachment:', error);
    return null;
  }

  return path;
}

export async function createEnquiryAttachmentSignedUrl(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from('enquiry-attachments')
    .createSignedUrl(path, 86400);
  if (error || !data?.signedUrl) {
    console.error('createEnquiryAttachmentSignedUrl:', error);
    return null;
  }
  return data.signedUrl;
}

export async function uploadImage(
  file: File,
  folder: string,
  filename: string,
): Promise<string | null> {
  const path = `${folder}/${filename}`;
  const contentType = file.type || 'image/jpeg';
  const { error } = await supabase.storage
    .from('product-images')
    .upload(path, file, { upsert: true, contentType });

  if (error) {
    console.error('uploadImage:', error);
    return null;
  }

  const { data: urlData } = supabase.storage
    .from('product-images')
    .getPublicUrl(path);

  return urlData.publicUrl;
}

export async function uploadCatalogPdf(
  file: File,
  folder: string,
  filename: string,
): Promise<string | null> {
  const path = `${folder}/${filename}`;
  const contentType = file.type || 'application/pdf';
  const { error } = await supabase.storage
    .from('product-images')
    .upload(path, file, { upsert: true, contentType });

  if (error) {
    console.error('uploadCatalogPdf:', error);
    return null;
  }

  const { data: urlData } = supabase.storage
    .from('product-images')
    .getPublicUrl(path);

  return urlData.publicUrl;
}

function storagePathFromUrl(url: string): string | null {
  try {
    const u = new URL(url);
    const marker = '/product-images/';
    const idx = u.pathname.indexOf(marker);
    if (idx === -1) return null;
    return decodeURIComponent(u.pathname.slice(idx + marker.length));
  } catch {
    return null;
  }
}

export async function deleteStorageImage(url: string): Promise<boolean> {
  const path = storagePathFromUrl(url);
  if (!path) return false;
  const { error } = await supabase.storage.from('product-images').remove([path]);
  if (error) {
    console.error('deleteStorageImage:', error);
    return false;
  }
  return true;
}
