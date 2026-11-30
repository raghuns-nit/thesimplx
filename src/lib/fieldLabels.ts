import type { Settings } from '../types';

export type FieldLabelKey =
  // Inventory list columns
  | 'inv_sku' | 'inv_image' | 'inv_product' | 'inv_category' | 'inv_brand' | 'inv_size'
  | 'inv_price' | 'inv_unit' | 'inv_stock' | 'inv_on_sale' | 'inv_liquidate' | 'inv_alt_unit' | 'inv_actions'
  // Product form
  | 'form_name' | 'form_category' | 'form_brand' | 'form_size' | 'form_size_unit'
  | 'form_finish' | 'form_stock_status' | 'form_price' | 'form_stock' | 'form_unit'
  | 'form_alt_unit' | 'form_alt_qty' | 'form_colour' | 'form_thickness' | 'form_material'
  | 'form_discount' | 'form_notes' | 'form_images' | 'form_catalog' | 'form_on_sale' | 'form_liquidate'
  | 'form_save_product' | 'form_add_product' | 'form_edit_product'
  // Inventory buttons
  | 'inv_add_product' | 'inv_add_category' | 'inv_add_brand'
  | 'inv_edit' | 'inv_delete' | 'inv_search' | 'inv_all_categories'
  // Enquiries
  | 'enq_date' | 'enq_customer' | 'enq_phone' | 'enq_message' | 'enq_notes' | 'enq_status'
  | 'enq_assign_to' | 'enq_comment' | 'enq_update' | 'enq_assigned_to' | 'enq_unassigned'
  // Public product pages
  | 'pub_price_on_request' | 'pub_get_quote' | 'pub_details' | 'pub_pay_advance'
  | 'pub_open_catalog' | 'pub_specifications' | 'pub_notes' | 'pub_back_to_products'
  | 'pub_load_more' | 'pub_search_products' | 'pub_all_products' | 'pub_in_stock_label'
  // Public contact form
  | 'pub_contact_title' | 'pub_full_name' | 'pub_email' | 'pub_phone' | 'pub_message';

export type FieldOptionKey =
  | 'units' | 'size_units' | 'alt_units' | 'stock_statuses' | 'enquiry_statuses';

export interface FieldLabels {
  label: (key: FieldLabelKey) => string;
  option: (key: FieldOptionKey) => string[];
}

export const DEFAULT_LABELS: Record<FieldLabelKey, string> = {
  inv_sku: 'SKU',
  inv_image: 'Image',
  inv_product: 'Product',
  inv_category: 'Category',
  inv_brand: 'Brand',
  inv_size: 'Size',
  inv_price: 'Price',
  inv_unit: 'Unit',
  inv_stock: 'Stock',
  inv_on_sale: 'On Sale',
  inv_liquidate: 'Liquidate',
  inv_alt_unit: 'Alt. Unit / Qty',
  inv_actions: 'Actions',
  form_name: 'Name',
  form_category: 'Category',
  form_brand: 'Brand',
  form_size: 'Size',
  form_size_unit: 'Size Unit',
  form_finish: 'Finish',
  form_stock_status: 'Stock Status',
  form_price: 'Price',
  form_stock: 'Stock',
  form_unit: 'Unit',
  form_alt_unit: 'Alternate Unit',
  form_alt_qty: 'Quantity per Alternate Unit',
  form_colour: 'Colour',
  form_thickness: 'Thickness',
  form_material: 'Material',
  form_discount: 'Discount %',
  form_notes: 'Notes',
  form_images: 'Product Images',
  form_catalog: 'Catalog (PDF)',
  form_on_sale: 'Mark as "On Sale"',
  form_liquidate: 'Mark as "Liquidate Stock"',
  form_save_product: 'Save Product',
  form_add_product: 'Add Product',
  form_edit_product: 'Edit Product',
  inv_add_product: 'Add Product',
  inv_add_category: 'Add Category',
  inv_add_brand: 'Add Brand',
  inv_edit: 'Edit',
  inv_delete: 'Delete',
  inv_search: 'Search products...',
  inv_all_categories: 'All Categories',
  enq_date: 'Date',
  enq_customer: 'Customer',
  enq_phone: 'Phone',
  enq_message: 'Message',
  enq_notes: 'Notes',
  enq_status: 'Status',
  enq_assign_to: 'Assign To',
  enq_comment: 'Internal Comment / Notes',
  enq_update: 'Update',
  enq_assigned_to: 'Assigned:',
  enq_unassigned: 'Unassigned',
  pub_price_on_request: 'Price On Request',
  pub_get_quote: 'Get Quote',
  pub_details: 'Details',
  pub_pay_advance: 'Pay Advance',
  pub_open_catalog: 'Open Catalog',
  pub_specifications: 'Specifications',
  pub_notes: 'Notes',
  pub_back_to_products: 'Back to Products',
  pub_load_more: 'Load more products',
  pub_search_products: 'Search products...',
  pub_all_products: 'All Products',
  pub_in_stock_label: 'In Stock',
  pub_contact_title: 'Contact Us',
  pub_full_name: 'Full Name',
  pub_email: 'Email Address',
  pub_phone: 'Phone Number',
  pub_message: 'Message / Requirements',
};

export const DEFAULT_OPTIONS: Record<FieldOptionKey, string[]> = {
  units: ['Sft', 'Box', 'Unit', 'KG', 'Lt', 'Ft'],
  size_units: ['mm', 'cm', 'inch', 'ft'],
  alt_units: ['Box'],
  stock_statuses: ['In Stock', 'Limited Stock', 'Out of Stock'],
  enquiry_statuses: ['New', 'Assigned', 'Closed'],
};

export function getFieldLabels(settings: Settings | null): FieldLabels {
  const saved = settings?.field_labels || {};
  const savedOptions = settings?.field_options || {};
  return {
    label: (key) => saved[key]?.trim() || DEFAULT_LABELS[key],
    option: (key) => {
      const list = savedOptions[key];
      const base = list && list.length > 0 ? list : DEFAULT_OPTIONS[key];
      // Always include the built-in defaults so existing records keep valid choices.
      const merged = [...base];
      for (const fallback of DEFAULT_OPTIONS[key]) {
        if (!merged.some((v) => v.toLowerCase() === fallback.toLowerCase())) merged.push(fallback);
      }
      return merged;
    },
  };
}

// ── Unit-aware helpers ─────────────────────────────────────

const UNIT_TO_FEET: Record<string, number> = {
  mm: 1 / 304.8,
  cm: 1 / 30.48,
  inch: 1 / 12,
  ft: 1,
  in: 1 / 12,
};

export interface SizeParse {
  widthFt: number | null;
  heightFt: number | null;
  areaSft: number | null;
}

export function parseSizeToSft(size: string | null, sizeUnit: string | null): SizeParse {
  const empty: SizeParse = { widthFt: null, heightFt: null, areaSft: null };
  if (!size) return empty;
  const unit = (sizeUnit || 'mm').toLowerCase();
  const factor = UNIT_TO_FEET[unit];
  if (!factor) return empty;
  const matches = size.match(/(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)/i);
  if (!matches) return empty;
  const widthFt = parseFloat(matches[1]) * factor;
  const heightFt = parseFloat(matches[2]) * factor;
  return { widthFt, heightFt, areaSft: widthFt * heightFt };
}

export function sftPerAltUnit(product: {
  size: string | null; size_unit?: string | null; alt_unit: string | null; alt_qty: number | null;
}): number | null {
  if (!product.alt_unit || !product.alt_qty || product.alt_qty <= 0) return null;
  const parsed = parseSizeToSft(product.size, product.size_unit ?? null);
  if (!parsed.areaSft) return null;
  return parsed.areaSft * product.alt_qty;
}

export function stockValueFor(product: {
  price: number | null; unit: string | null; stock_quantity: number | null;
  size: string | null; size_unit?: string | null; alt_unit: string | null; alt_qty: number | null;
}): number {
  const price = Math.ceil(product.price || 0);
  const stock = product.stock_quantity || 0;
  if (!price || !stock) return 0;
  if (product.alt_unit && (product.unit || '').toLowerCase() === product.alt_unit.toLowerCase()) {
    const perAlt = sftPerAltUnit(product);
    if (perAlt) return price * stock * perAlt;
  }
  return price * stock;
}
