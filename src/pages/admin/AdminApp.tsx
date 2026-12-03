import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useLoader } from '../../context/LoaderContext';
import { loadCategories, loadProducts, loadEnquiries, loadActivityLogs, loadSettings, loadBrands, saveSettings, insertEnquiry, updateEnquiry, setEnquiryArchived, logActivity, uploadImage, uploadCatalogPdf, deleteStorageImage, listAdminUsers, createAdminUser } from '../../lib/data';
import type { Category, Product, Enquiry, ActivityLog, Settings, AboutProfile, Brand, AdminUser } from '../../types';
import {
  LayoutDashboard, FolderTree, Package, Mail, Settings as SettingsIcon, History,
  ClipboardList, LogOut, Menu, X, Plus, Pencil, Trash2, AlertTriangle, IndianRupee,
  Archive, RotateCcw, Tag, PanelLeftClose, PanelLeftOpen, LogIn, ListChecks,
  Users, UserPlus,
} from 'lucide-react';
import Logo from '../../components/Logo';
import { useFieldLabels } from '../../lib/useFieldLabels';
import { parseSizeToSft, sftPerAltUnit, stockValueFor, DEFAULT_LABELS, DEFAULT_OPTIONS, type FieldLabelKey, type FieldOptionKey } from '../../lib/fieldLabels';

type Tab = 'dashboard' | 'categories' | 'brands' | 'inventory' | 'enquiries' | 'settings' | 'activity' | 'users';
type ProfileDraft = AboutProfile & { file: File | null };

const defaultColourOptions = ['Black', 'Blue', 'Red', 'Yellow', 'Green', 'White', 'Cream'];

export default function AdminApp() {
  const navigate = useNavigate();
  const { show, hide } = useLoader();
  const [authed, setAuthed] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [tab, setTab] = useState<Tab>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Data
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        navigate('/admin/login');
        return;
      }
      setAuthed(true);
      supabase.auth.getUser().then(({ data: { user } }) => {
        if (user?.email) setUserEmail(user.email);
      });
    });
  }, [navigate]);

  useEffect(() => {
    if (!authed) return;
    refreshAll();
  }, [authed]);

  const refreshAll = async () => {
    show('Loading...');
    const [cats, brnds, prods, enqs, logsData, setts] = await Promise.all([
      loadCategories(),
      loadBrands(),
      loadProducts(),
      loadEnquiries(),
      loadActivityLogs(),
      loadSettings(),
    ]);
    setCategories(cats);
    setBrands(brnds);
    setProducts(prods);
    setEnquiries(enqs);
    setLogs(logsData);
    setSettings(setts);
    hide();
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/admin/login');
  };

  if (!authed) {
    return <div className="text-center" style={{ padding: '3rem' }}>Checking session...</div>;
  }

  const navItems: { id: Tab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'categories', label: 'Categories', icon: FolderTree },
    { id: 'brands', label: 'Brands', icon: Tag },
    { id: 'inventory', label: 'Inventory Management', icon: ClipboardList },
    { id: 'enquiries', label: 'Enquiries', icon: Mail },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
    { id: 'activity', label: 'Activity Logs', icon: History },
    { id: 'users', label: 'Admin Users', icon: Users },
  ];

  const pendingEnquiries = enquiries.filter((e) => e.status !== 'Closed' && !e.archived).length;

  return (
    <div className={sidebarCollapsed ? 'admin-sidebar-collapsed' : undefined} style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-page)' }}>
      {/* Sidebar */}
      <aside className="admin-sidebar" style={{
        width: '260px',
        flexShrink: 0,
    background: 'var(--primary-dark)',
    color: '#fff',
    display: 'flex',
    flexDirection: 'column',
    position: 'fixed',
    top: 0, bottom: 0, left: 0,
    zIndex: 200,
    transition: 'transform 0.2s',
    transform: sidebarOpen ? 'translateX(0)' : 'translateX(-100%)',
      }}>
        <div style={{ padding: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <Logo width={140} alt="Simplx World" variant="light" />
        </div>
        <nav style={{ flex: 1, padding: '1rem 0' }}>
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => { setTab(item.id); setSidebarOpen(false); }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                width: '100%',
                padding: '0.875rem 1.5rem',
                background: tab === item.id ? 'rgba(255,255,255,0.1)' : 'transparent',
                border: 'none',
                color: tab === item.id ? '#fff' : 'rgba(255,255,255,0.6)',
                cursor: 'pointer',
                fontSize: '0.9375rem',
                fontWeight: tab === item.id ? 600 : 500,
                transition: 'all 0.15s',
                textAlign: 'left',
              }}
            >
              <item.icon size={18} />
              {item.label}
              {item.id === 'enquiries' && pendingEnquiries > 0 && (
                <span style={{
                  marginLeft: 'auto',
                  background: 'var(--danger)',
                  color: '#fff',
                  borderRadius: 'var(--radius-full)',
                  padding: '0.125rem 0.5rem',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                }}>
                  {pendingEnquiries}
                </span>
              )}
            </button>
          ))}
        </nav>
        <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.5)', marginBottom: '0.5rem' }}>{userEmail}</p>
          <button onClick={handleLogout} style={{
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            background: 'none', border: 'none', color: 'rgba(255,255,255,0.7)',
            cursor: 'pointer', fontSize: '0.875rem',
          }}>
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div onClick={() => setSidebarOpen(false)} style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 150,
        }} />
      )}

      {/* Main content */}
      <div className="admin-content" style={{ flex: 1, marginLeft: 0, display: 'flex', flexDirection: 'column', width: 'auto', minWidth: 0 }}>
        {/* Top bar */}
        <div className="admin-topbar" style={{
          padding: '0.875rem 1.5rem',
          display: 'flex',
          alignItems: 'center',
          gap: '1rem',
          position: 'sticky',
          top: 0,
          zIndex: 100,
        }}>
          <button
            onClick={() => setSidebarOpen(true)}
            style={{ display: 'block', background: 'none', border: 'none', cursor: 'pointer', padding: '0.25rem' }}
            className="admin-menu-btn"
          >
            <Menu size={24} />
          </button>
          <button
            onClick={() => setSidebarCollapsed((current) => !current)}
            style={{ display: 'none', background: 'none', border: 'none', cursor: 'pointer', padding: '0.25rem', color: 'var(--text-main)' }}
            className="admin-nav-toggle"
            aria-label={sidebarCollapsed ? 'Show navigation' : 'Hide navigation'}
          >
            {sidebarCollapsed ? <PanelLeftOpen size={22} /> : <PanelLeftClose size={22} />}
          </button>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>
            {navItems.find((n) => n.id === tab)?.label}
          </h2>
        </div>

        {/* Tab content */}
        <div className="admin-content-pad" style={{ flex: 1, padding: '2rem 1.5rem', width: '100%' }}>
          {tab === 'dashboard' && <DashboardTab categories={categories} products={products} enquiries={enquiries} logs={logs} onNavigate={setTab} />}
          {tab === 'categories' && <CategoriesTab categories={categories} products={products} onRefresh={refreshAll} />}
          {tab === 'brands' && <BrandsTab brands={brands} products={products} onRefresh={refreshAll} />}
          {tab === 'inventory' && <InventoryTab categories={categories} brands={brands} products={products} settings={settings} onRefresh={refreshAll} />}
          {tab === 'enquiries' && <EnquiriesTab enquiries={enquiries} onRefresh={refreshAll} />}
          {tab === 'settings' && <SettingsTab settings={settings} onRefresh={refreshAll} />}
          {tab === 'activity' && <ActivityTab logs={logs} />}
          {tab === 'users' && <AdminUsersTab currentUserEmail={userEmail} onActivityLogged={refreshAll} />}
        </div>
      </div>

      <style>{`
        @media (min-width: 769px) {
          aside.admin-sidebar { transform: translateX(0) !important; }
          .admin-sidebar-collapsed aside.admin-sidebar { transform: translateX(-100%) !important; }
          .admin-menu-btn { display: none !important; }
          .admin-nav-toggle { display: block !important; }
          .admin-content { margin-left: 260px !important; transition: margin-left 0.2s ease; }
          .admin-sidebar-collapsed .admin-content { margin-left: 0 !important; }
          .admin-content-pad { max-width: 1100px; margin: 0 auto; transition: max-width 0.2s ease; }
          .admin-sidebar-collapsed .admin-content-pad { max-width: none; }
        }
        @media (max-width: 768px) {
          .admin-content { margin-left: 0 !important; }
          .admin-topbar { padding: 0.625rem 0.875rem !important; gap: 0.5rem !important; }
          .admin-topbar h2 { font-size: 1rem !important; }
          .admin-content-pad { padding: 1rem 0.875rem !important; }
          .admin-stats-3 { grid-template-columns: 1fr !important; gap: 0.75rem !important; }
          .admin-form-grid { grid-template-columns: 1fr !important; }
          .admin-form-grid .form-group[style*="span 2"] { grid-column: auto !important; }
        }
      `}</style>
    </div>
  );
}

// ── Dashboard Tab ──────────────────────────────────────────

function DashboardTab({ categories, products, enquiries, logs, onNavigate }: {
  categories: Category[];
  products: Product[];
  enquiries: Enquiry[];
  logs: ActivityLog[];
  onNavigate: (tab: Tab) => void;
}) {
  const pending = enquiries.filter((e) => e.status !== 'Closed').length;
  const stats = [
    { label: 'Categories', value: categories.length, color: 'var(--primary)', icon: FolderTree, tab: 'categories' as Tab },
    { label: 'Products', value: products.length, color: 'var(--accent)', icon: ClipboardList, tab: 'inventory' as Tab },
    { label: 'Pending Enquiries', value: pending, color: 'var(--warning)', icon: Mail, tab: 'enquiries' as Tab },
    { label: 'Activity Logs', value: logs.length, color: 'var(--success)', icon: History, tab: 'activity' as Tab },
  ];

  return (
    <div className="fade-in">
      <div className="grid grid-cols-4">
        {stats.map((s) => (
          <button key={s.label} type="button" onClick={() => onNavigate(s.tab)} style={{
            background: 'var(--bg-white)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            padding: '1.5rem',
            boxShadow: 'var(--shadow-sm)',
            cursor: 'pointer',
            textAlign: 'left',
            font: 'inherit',
            color: 'inherit',
            transition: 'transform 0.2s, box-shadow 0.2s',
          }}
            onMouseEnter={(event) => { event.currentTarget.style.transform = 'translateY(-3px)'; event.currentTarget.style.boxShadow = 'var(--shadow-hover)'; }}
            onMouseLeave={(event) => { event.currentTarget.style.transform = 'translateY(0)'; event.currentTarget.style.boxShadow = 'var(--shadow-sm)'; }}
          >
            <div style={{
              width: '44px', height: '44px', borderRadius: 'var(--radius-sm)',
              background: s.color, color: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              marginBottom: '1rem',
            }}>
              <s.icon size={22} />
            </div>
            <p style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--text-main)' }}>{s.value}</p>
            <p className="text-muted" style={{ fontSize: '0.875rem' }}>{s.label}</p>
          </button>
        ))}
      </div>

      <div style={{
        marginTop: '2rem',
        background: 'var(--bg-white)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius)',
        padding: '1.5rem',
      }}>
        <h3 style={{ marginBottom: '1rem' }}>Recent Enquiries</h3>
        {enquiries.length === 0 ? (
          <p className="text-muted">No enquiries yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {enquiries.filter((e) => !e.archived).slice(0, 5).map((e) => (
              <div key={e.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', background: 'var(--bg-light)', borderRadius: 'var(--radius-sm)' }}>
                <div>
                  <strong style={{ fontSize: '0.875rem' }}>{e.name}</strong>
                  <p className="text-muted" style={{ fontSize: '0.75rem' }}>{e.phone} · {new Date(e.created_at).toLocaleDateString()}</p>
                </div>
                <span className={`badge ${e.status === 'Closed' ? 'badge-success' : e.status === 'Assigned' ? 'badge-warning' : 'badge-info'}`}>
                  {e.status || 'New'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Categories Tab ──────────────────────────────────────────

function CategoriesTab({ categories, onRefresh }: { categories: Category[]; products: Product[]; onRefresh: () => Promise<void> }) {
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const { show, hide } = useLoader();

  const openAdd = () => {
    setEditing(null);
    setName('');
    setDesc('');
    setImage(null);
    setRemoveImage(false);
    setShowModal(true);
  };

  const openEdit = (c: Category) => {
    setEditing(c);
    setName(c.name);
    setDesc(c.description || '');
    setImage(null);
    setRemoveImage(false);
    setShowModal(true);
  };

  const makeSlug = (n: string) => n.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/(^_|_$)/g, '');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const slug = makeSlug(name);
    if (!slug) { alert('Please enter a valid category name.'); return; }

    show('Saving...');
    try {
      if (editing) {
        const updates: Record<string, unknown> = { name, description: desc, slug };
        if (image) {
          const url = await uploadImage(image, 'categories', `${slug}.jpg`);
          if (url) updates.image_url = url;
        } else if (removeImage && editing.image_url) {
          await deleteStorageImage(editing.image_url);
          updates.image_url = null;
        }
        const { error } = await supabase.from('categories').update(updates).eq('id', editing.id);
        if (error) throw error;
        await logActivity('UPDATE_CATEGORY', 'category', editing.id, `Updated category "${name.trim()}"`);
      } else {
        if (!image) { hide(); alert('Please select a category image.'); return; }
        const imageUrl = await uploadImage(image, 'categories', `${slug}.jpg`);
        const { data: newCat, error } = await supabase.from('categories').insert({
          name, slug, description: desc, image_url: imageUrl, sort_order: categories.length,
        }).select().single();
        if (error) throw error;
        await logActivity('CREATE_CATEGORY', 'category', newCat.id, `Created category "${name.trim()}"`);
      }
      setShowModal(false);
      await onRefresh();
    } catch (err) {
      console.error(err);
      alert('Error saving category.');
    } finally {
      hide();
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}"?\n\nThis removes the category and all its products.`)) return;
    show('Deleting...');
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) { alert('Error deleting category.'); }
    else await logActivity('DELETE_CATEGORY', 'category', id, `Deleted category "${name}"`);
    await onRefresh();
  };

  return (
    <div className="fade-in">
      <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <p className="text-muted">{categories.length} categories</p>
        <button className="btn btn-primary" onClick={openAdd}><Plus size={18} /> Add Category</button>
      </div>

      <div style={{ background: 'var(--bg-white)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid var(--border)', background: 'var(--bg-light)' }}>
              <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Image</th>
              <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Name</th>
              <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Slug</th>
              <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Products</th>
              <th style={{ padding: '0.75rem 1rem', textAlign: 'right', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.length === 0 ? (
              <tr><td colSpan={5} className="text-center text-muted" style={{ padding: '2rem' }}>No categories yet.</td></tr>
            ) : categories.map((c) => (
              <tr key={c.id} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '0.75rem 1rem' }}>
                  <img src={c.image_url || '/placeholder.png'} alt={c.name} style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: 'var(--radius-sm)' }}
                    onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder.png'; }} />
                </td>
                <td style={{ padding: '0.75rem 1rem' }}>
                  <strong>{c.name}</strong>
                  {c.description && <><br /><small className="text-muted">{c.description}</small></>}
                </td>
                <td style={{ padding: '0.75rem 1rem' }}>
                  <span className="badge badge-warning" style={{ fontFamily: 'monospace' }}>{c.slug}</span>
                </td>
                <td style={{ padding: '0.75rem 1rem' }}>{c.product_count || 0}</td>
                <td style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>
                  <button className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', marginRight: '0.5rem' }} onClick={() => openEdit(c)}><Pencil size={14} /></button>
                  <button className="btn btn-danger" style={{ padding: '0.25rem 0.5rem' }} onClick={() => handleDelete(c.id, c.name)}><Trash2 size={14} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay active" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editing ? 'Edit Category' : 'Add Category'}</h3>
              <button className="btn-close" onClick={() => setShowModal(false)}><X size={20} /></button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Name *</label>
                  <input type="text" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label>Description</label>
                  <textarea value={desc} onChange={(e) => setDesc(e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Image {editing ? '(optional — leave empty to keep existing)' : '*'}</label>
                  <input type="file" accept="image/*" onChange={(e) => setImage(e.target.files?.[0] || null)} />
                  {editing && editing.image_url && !image && (
                    <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <img src={editing.image_url} alt="Category" style={{ width: '64px', height: '64px', objectFit: 'cover', borderRadius: 'var(--radius-sm)' }} onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder.png'; }} />
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', color: 'var(--danger)', cursor: 'pointer', margin: 0 }}>
                        <input type="checkbox" checked={removeImage} onChange={(e) => setRemoveImage(e.target.checked)} style={{ width: '16px', height: '16px' }} />
                        Remove current image
                      </label>
                    </div>
                  )}
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Brands Tab ─────────────────────────────────────────────

function BrandsTab({ brands, products, onRefresh }: { brands: Brand[]; products: Product[]; onRefresh: () => Promise<void> }) {
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Brand | null>(null);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [desc, setDesc] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const { show, hide } = useLoader();

  const makeSlug = (n: string) => n.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/(^_|_$)/g, '');

  const openAdd = () => {
    setEditing(null);
    setName(''); setUrl(''); setDesc('');
    setImage(null); setRemoveImage(false);
    setShowModal(true);
  };

  const openEdit = (b: Brand) => {
    setEditing(b);
    setName(b.name); setUrl(b.url || ''); setDesc(b.description || '');
    setImage(null); setRemoveImage(false);
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const slug = makeSlug(name);
    if (!slug) { alert('Please enter a valid brand name.'); return; }

    show('Saving brand...');
    try {
      if (editing) {
        const updates: Record<string, unknown> = { name: name.trim(), slug, url: url.trim() || null, description: desc.trim() || null };
        if (image) {
          const imageUrl = await uploadImage(image, 'brands', `${slug}.jpg`);
          if (imageUrl) updates.image_url = imageUrl;
        } else if (removeImage && editing.image_url) {
          await deleteStorageImage(editing.image_url);
          updates.image_url = null;
        }
        const { error } = await supabase.from('brands').update(updates).eq('id', editing.id);
        if (error) throw error;
        await logActivity('UPDATE_BRAND', 'brand', editing.id, `Updated brand "${name.trim()}"`);
      } else {
        let imageUrl: string | null = null;
        if (image) {
          imageUrl = await uploadImage(image, 'brands', `${slug}.jpg`);
        }
        const { data: newBrand, error } = await supabase.from('brands').insert({
          name: name.trim(), slug, url: url.trim() || null, description: desc.trim() || null,
          image_url: imageUrl, sort_order: brands.length,
        }).select().single();
        if (error) throw error;
        await logActivity('CREATE_BRAND', 'brand', newBrand.id, `Created brand "${name.trim()}"`);
      }
      setShowModal(false);
      await onRefresh();
    } catch (err) {
      console.error(err);
      alert('Error saving brand.');
    } finally {
      hide();
    }
  };

  const handleDelete = async (id: string, brandName: string) => {
    const count = products.filter((p) => p.brand?.toLowerCase() === brandName.toLowerCase()).length;
    const msg = count > 0
      ? `Delete "${brandName}"?\n\nThis brand has ${count} product(s) using it. Those products will keep their brand text but the brand entry will be removed.`
      : `Delete "${brandName}"?\n\nThis will permanently remove the brand entry.`;
    if (!confirm(msg)) return;
    show('Deleting...');
    const { error } = await supabase.from('brands').delete().eq('id', id);
    if (error) { alert('Error deleting brand.'); }
    else await logActivity('DELETE_BRAND', 'brand', id, `Deleted brand "${brandName}"`);
    await onRefresh();
  };

  const productCount = (brandName: string) =>
    products.filter((p) => p.brand?.toLowerCase() === brandName.toLowerCase()).length;

  return (
    <div className="fade-in">
      <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <p className="text-muted">{brands.length} brands</p>
        <button className="btn btn-primary" onClick={openAdd}><Plus size={18} /> Add Brand</button>
      </div>

      <div style={{ background: 'var(--bg-white)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid var(--border)', background: 'var(--bg-light)' }}>
              <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Image</th>
              <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Name</th>
              <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Slug</th>
              <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>URL</th>
              <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Products</th>
              <th style={{ padding: '0.75rem 1rem', textAlign: 'right', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {brands.length === 0 ? (
              <tr><td colSpan={6} className="text-center text-muted" style={{ padding: '2rem' }}>No brands yet.</td></tr>
            ) : brands.map((b) => (
              <tr key={b.id} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '0.75rem 1rem' }}>
                  <img src={b.image_url || '/placeholder.png'} alt={b.name} style={{ width: '48px', height: '48px', objectFit: 'contain', padding: '0.25rem', boxSizing: 'border-box', borderRadius: 'var(--radius-sm)' }}
                    onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder.png'; }} />
                </td>
                <td style={{ padding: '0.75rem 1rem' }}>
                  <strong>{b.name}</strong>
                  {b.description && <><br /><small className="text-muted">{b.description}</small></>}
                </td>
                <td style={{ padding: '0.75rem 1rem' }}>
                  <span className="badge badge-warning" style={{ fontFamily: 'monospace' }}>{b.slug}</span>
                </td>
                <td style={{ padding: '0.75rem 1rem' }}>
                  {b.url ? <a href={b.url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)', fontSize: '0.85rem' }}>Visit ↗</a> : <span className="text-muted">—</span>}
                </td>
                <td style={{ padding: '0.75rem 1rem' }}>{productCount(b.name)}</td>
                <td style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>
                  <button className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', marginRight: '0.5rem' }} onClick={() => openEdit(b)}><Pencil size={14} /></button>
                  <button className="btn btn-danger" style={{ padding: '0.25rem 0.5rem' }} onClick={() => handleDelete(b.id, b.name)}><Trash2 size={14} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay active" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editing ? 'Edit Brand' : 'Add Brand'}</h3>
              <button className="btn-close" onClick={() => setShowModal(false)}><X size={20} /></button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Name *</label>
                  <input type="text" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label>Website URL</label>
                  <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com" />
                </div>
                <div className="form-group">
                  <label>Description</label>
                  <textarea value={desc} onChange={(e) => setDesc(e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Display Image {editing ? '(optional — leave empty to keep existing)' : '(optional)'}</label>
                  <input type="file" accept="image/*" onChange={(e) => setImage(e.target.files?.[0] || null)} />
                  {editing && editing.image_url && !image && (
                    <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <img src={editing.image_url} alt="Brand" style={{ width: '64px', height: '64px', objectFit: 'cover', borderRadius: 'var(--radius-sm)' }} onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder.png'; }} />
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', color: 'var(--danger)', cursor: 'pointer', margin: 0 }}>
                        <input type="checkbox" checked={removeImage} onChange={(e) => setRemoveImage(e.target.checked)} style={{ width: '16px', height: '16px' }} />
                        Remove current image
                      </label>
                    </div>
                  )}
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Inventory Management Tab (Products + Inventory combined) ──

function InventoryTab({ categories, brands, products, settings, onRefresh }: {
  categories: Category[];
  brands: Brand[];
  products: Product[];
  settings: Settings | null;
  onRefresh: () => Promise<void>;
}) {
  const labels = useFieldLabels();
  const { show, hide } = useLoader();
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [threshold, setThreshold] = useState(String(settings?.low_stock_threshold ?? 10));
  const [stockInputs, setStockInputs] = useState<Record<string, string>>({});
  const [priceInputs, setPriceInputs] = useState<Record<string, string>>({});
  const [discountInputs, setDiscountInputs] = useState<Record<string, string>>({});
  const [altQtyInputs, setAltQtyInputs] = useState<Record<string, string>>({});
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});
  const [showProductModal, setShowProductModal] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [quickAdd, setQuickAdd] = useState<'category' | 'brand' | null>(null);
  const [quickName, setQuickName] = useState('');
  const [quickDesc, setQuickDesc] = useState('');
  const [quickImage, setQuickImage] = useState<File | null>(null);

  // Product form fields
  const [name, setName] = useState('');
  const [formCategoryId, setFormCategoryId] = useState('');
  const [brand, setBrand] = useState('');
  const [size, setSize] = useState('');
  const [sizeUnit, setSizeUnit] = useState('mm');
  const [finish, setFinish] = useState('');
  const [color, setColor] = useState('');
  const [thickness, setThickness] = useState('');
  const [material, setMaterial] = useState('');
  const [stockStatus, setStockStatus] = useState('In Stock');
  const [stockQuantity, setStockQuantity] = useState('0');
  const [price, setPrice] = useState('');
  const [unit, setUnit] = useState('Sft');
  const [altUnit, setAltUnit] = useState('');
  const [altQty, setAltQty] = useState('');
  const [liquidateStock, setLiquidateStock] = useState(false);
  const [onSale, setOnSale] = useState(false);
  const [discount, setDiscount] = useState('');
  const [notes, setNotes] = useState('');
  const [images, setImages] = useState<FileList | null>(null);
  const [removedImageUrls, setRemovedImageUrls] = useState<string[]>([]);
  const [catalogFile, setCatalogFile] = useState<File | null>(null);
  const [removeCatalog, setRemoveCatalog] = useState(false);

  const colourOptions = settings?.product_colour_options?.filter((value) => value.trim()) || defaultColourOptions;
  const unitOptions = labels.option('units');
  const sizeUnitOptions = labels.option('size_units');
  const altUnitOptions = labels.option('alt_units');
  const stockStatusOptions = labels.option('stock_statuses');

  useEffect(() => {
    setThreshold(String(settings?.low_stock_threshold ?? 10));
  }, [settings?.low_stock_threshold]);

  useEffect(() => {
    setStockInputs(Object.fromEntries(products.map((product) => [product.id, String(product.stock_quantity ?? 0)])));
    setPriceInputs(Object.fromEntries(products.map((product) => [product.id, product.price == null ? '' : String(product.price)])));
    setDiscountInputs(Object.fromEntries(products.map((product) => {
      const specs = product.specifications as Record<string, unknown> | null;
      return [product.id, (specs?.discount as string) || ''];
    })));
    setAltQtyInputs(Object.fromEntries(products.map((product) => [product.id, product.alt_qty == null ? '' : String(product.alt_qty)])));
  }, [products]);

  const numericThreshold = Number.parseFloat(threshold);
  const lowStockThreshold = Number.isFinite(numericThreshold) && numericThreshold >= 0 ? numericThreshold : 10;
  const searchTerm = query.trim().toLowerCase();
  const filteredProducts = products.filter((product) => {
    const categoryMatches = !categoryId || product.category_id === categoryId;
    const searchMatches = !searchTerm || [product.name, product.brand, product.size, product.sku]
      .some((value) => value?.toLowerCase().includes(searchTerm));
    return categoryMatches && searchMatches;
  });
  const productGroups = [
    ...categories.map((category) => ({ id: category.id, name: category.name, products: filteredProducts.filter((product) => product.category_id === category.id) })).filter((group) => group.products.length > 0),
    { id: 'uncategorized', name: 'Uncategorized', products: filteredProducts.filter((product) => !categories.some((category) => category.id === product.category_id)) },
  ].filter((group) => group.products.length > 0);
  const totalStockValue = products.reduce((total, product) => total + stockValueFor(product), 0);
  const lowStockCount = products.filter((product) => (product.stock_quantity || 0) <= lowStockThreshold).length;

  const saveThreshold = async () => {
    const value = Number.parseFloat(threshold);
    if (!Number.isFinite(value) || value < 0) {
      setThreshold(String(settings?.low_stock_threshold ?? 10));
      return;
    }
    const rounded = Number(value.toFixed(2));
    setThreshold(String(rounded));
    if (rounded === (settings?.low_stock_threshold ?? 10)) return;
    show('Saving threshold...');
    await saveSettings({ low_stock_threshold: rounded });
    await onRefresh();
    hide();
  };

  const saveStock = async (product: Product) => {
    const value = Number.parseFloat(stockInputs[product.id] ?? '');
    if (!Number.isFinite(value) || value < 0) {
      setStockInputs((current) => ({ ...current, [product.id]: String(product.stock_quantity ?? 0) }));
      return;
    }
    const rounded = Number(value.toFixed(2));
    if (rounded === Number(product.stock_quantity ?? 0)) {
      setStockInputs((current) => ({ ...current, [product.id]: rounded.toFixed(2) }));
      return;
    }
    show('Saving stock...');
    const { error } = await supabase.from('products').update({ stock_quantity: rounded }).eq('id', product.id);
    if (error) {
      alert('Could not update stock.');
      setStockInputs((current) => ({ ...current, [product.id]: String(product.stock_quantity ?? 0) }));
    } else {
      await logActivity('UPDATE_STOCK', 'product', product.id, `Stock for "${product.name}": ${product.stock_quantity ?? 0} → ${rounded}`);
      await onRefresh();
    }
    hide();
  };

  const savePrice = async (product: Product) => {
    const raw = (priceInputs[product.id] ?? '').trim();
    if (raw === '') {
      setPriceInputs((current) => ({ ...current, [product.id]: product.price == null ? '' : String(product.price) }));
      return;
    }
    const value = Number.parseFloat(raw);
    if (!Number.isFinite(value) || value < 0) {
      setPriceInputs((current) => ({ ...current, [product.id]: product.price == null ? '' : String(product.price) }));
      return;
    }
    const rounded = Math.ceil(value);
    if (rounded === Math.ceil(product.price ?? 0)) {
      setPriceInputs((current) => ({ ...current, [product.id]: String(rounded) }));
      return;
    }
    show('Saving price...');
    const { error } = await supabase.from('products').update({ price: rounded }).eq('id', product.id);
    if (error) {
      alert('Could not update price.');
      setPriceInputs((current) => ({ ...current, [product.id]: product.price == null ? '' : String(product.price) }));
    } else {
      await logActivity('UPDATE_PRODUCT', 'product', product.id, `Price for "${product.name}": ${product.price ?? 0} → ${rounded}`);
      await onRefresh();
    }
    hide();
  };

  const saveUnit = async (product: Product, newUnit: string) => {
    if (!newUnit || newUnit === (product.unit || 'Sft')) return;
    show('Saving unit...');
    const { error } = await supabase.from('products').update({ unit: newUnit }).eq('id', product.id);
    if (error) {
      alert('Could not update unit.');
    } else {
      await logActivity('UPDATE_PRODUCT', 'product', product.id, `Unit for "${product.name}": ${product.unit || 'Sft'} → ${newUnit}`);
      await onRefresh();
    }
    hide();
  };

  const saveOnSale = async (product: Product, checked: boolean) => {
    show('Updating...');
    const specs = { ...((product.specifications as Record<string, unknown>) || {}), onSale: checked } as Record<string, unknown>;
    const { error } = await supabase.from('products').update({ specifications: specs }).eq('id', product.id);
    if (error) {
      alert('Could not update On Sale.');
    } else {
      await logActivity('UPDATE_PRODUCT', 'product', product.id, `On Sale for "${product.name}": ${checked ? 'enabled' : 'disabled'}`);
      await onRefresh();
    }
    hide();
  };

  const saveDiscount = async (product: Product) => {
    const raw = (discountInputs[product.id] ?? '').trim();
    const existingSpecs = (product.specifications as Record<string, unknown>) || {};
    if (raw === '') {
      if (!existingSpecs.discount) return;
      show('Updating...');
      const specs = { ...existingSpecs } as Record<string, unknown>;
      delete specs.discount;
      const { error } = await supabase.from('products').update({ specifications: specs }).eq('id', product.id);
      if (error) {
        alert('Could not update discount.');
      } else {
        await logActivity('UPDATE_PRODUCT', 'product', product.id, `Discount for "${product.name}": removed`);
        await onRefresh();
      }
      hide();
      return;
    }
    const value = Number.parseFloat(raw);
    if (!Number.isFinite(value) || value <= 0 || value > 100) {
      setDiscountInputs((current) => ({ ...current, [product.id]: (existingSpecs.discount as string) || '' }));
      return;
    }
    const rounded = Math.ceil(value);
    if (rounded === Math.ceil(Number(existingSpecs.discount) || 0)) return;
    show('Updating...');
    const specs = { ...existingSpecs, discount: String(rounded) } as Record<string, unknown>;
    const { error } = await supabase.from('products').update({ specifications: specs }).eq('id', product.id);
    if (error) {
      alert('Could not update discount.');
    } else {
      setDiscountInputs((current) => ({ ...current, [product.id]: String(rounded) }));
      await logActivity('UPDATE_PRODUCT', 'product', product.id, `Discount for "${product.name}": ${existingSpecs.discount ? existingSpecs.discount + '% → ' : ''}${rounded}%`);
      await onRefresh();
    }
    hide();
  };

  const saveLiquidate = async (product: Product, checked: boolean) => {
    show('Updating...');
    const { error } = await supabase.from('products').update({ liquidate_stock: checked }).eq('id', product.id);
    if (error) {
      alert('Could not update Liquidate.');
    } else {
      await logActivity('UPDATE_PRODUCT', 'product', product.id, `Liquidate for "${product.name}": ${checked ? 'enabled' : 'disabled'}`);
      await onRefresh();
    }
    hide();
  };

  const saveAltUnit = async (product: Product, newAltUnit: string) => {
    if ((newAltUnit || '') === (product.alt_unit || '')) return;
    show('Updating...');
    const altQtyValue = newAltUnit ? Number.parseFloat(altQtyInputs[product.id] ?? '') : null;
    const updates: Record<string, unknown> = {
      alt_unit: newAltUnit || null,
      alt_qty: newAltUnit && altQtyValue != null && Number.isFinite(altQtyValue) && altQtyValue > 0 ? altQtyValue : null,
    };
    const { error } = await supabase.from('products').update(updates).eq('id', product.id);
    if (error) {
      alert('Could not update alternate unit.');
    } else {
      if (!newAltUnit) setAltQtyInputs((current) => ({ ...current, [product.id]: '' }));
      await logActivity('UPDATE_PRODUCT', 'product', product.id, `Alt. unit for "${product.name}": ${product.alt_unit || 'None'} → ${newAltUnit || 'None'}`);
      await onRefresh();
    }
    hide();
  };

  const saveAltQty = async (product: Product) => {
    if (!product.alt_unit) return;
    const raw = (altQtyInputs[product.id] ?? '').trim();
    const value = raw === '' ? null : Number.parseFloat(raw);
    const next = value != null && Number.isFinite(value) && value > 0 ? Number(value.toFixed(2)) : null;
    if (next === (product.alt_qty ?? null)) {
      setAltQtyInputs((current) => ({ ...current, [product.id]: product.alt_qty == null ? '' : String(product.alt_qty) }));
      return;
    }
    show('Updating...');
    const { error } = await supabase.from('products').update({ alt_qty: next }).eq('id', product.id);
    if (error) {
      alert('Could not update quantity per alternate unit.');
      setAltQtyInputs((current) => ({ ...current, [product.id]: product.alt_qty == null ? '' : String(product.alt_qty) }));
    } else {
      await logActivity('UPDATE_PRODUCT', 'product', product.id, `Alt. unit qty for "${product.name}": ${product.alt_qty ?? '—'} → ${next ?? '—'}`);
      await onRefresh();
    }
    hide();
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!confirm(`Delete "${product.name}"?\n\nThis will permanently remove the product.`)) return;
    show('Deleting...');
    const { error } = await supabase.from('products').delete().eq('id', product.id);
    if (error) { alert('Error deleting product.'); }
    else await logActivity('DELETE_PRODUCT', 'product', product.id, `Deleted product "${product.name}"`);
    await onRefresh();
    hide();
  };

  const makeSlug = (value: string) => value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/(^_|_$)/g, '');

  const openQuickAdd = (kind: 'category' | 'brand') => {
    setQuickName('');
    setQuickDesc('');
    setQuickImage(null);
    setQuickAdd(kind);
  };

  const handleQuickAddSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickAdd) return;
    const slug = makeSlug(quickName);
    if (!slug) { alert('Please enter a valid name.'); return; }
    show('Saving...');
    try {
      let imageUrl: string | null = null;
      if (quickImage) {
        imageUrl = await uploadImage(quickImage, quickAdd === 'category' ? 'categories' : 'brands', `${slug}.jpg`);
      }
      if (quickAdd === 'category') {
        const { data: created, error } = await supabase.from('categories').insert({
          name: quickName.trim(), slug, description: quickDesc.trim(), image_url: imageUrl, sort_order: categories.length,
        }).select().single();
        if (error) throw error;
        await logActivity('CREATE_CATEGORY', 'category', created.id, `Created category "${quickName.trim()}"`);
      } else {
        const { data: created, error } = await supabase.from('brands').insert({
          name: quickName.trim(), slug, url: null, description: quickDesc.trim(), image_url: imageUrl, sort_order: brands.length,
        }).select().single();
        if (error) throw error;
        await logActivity('CREATE_BRAND', 'brand', created.id, `Created brand "${quickName.trim()}"`);
      }
      setQuickAdd(null);
      await onRefresh();
    } catch (err) {
      console.error(err);
      alert('Error saving. A category or brand with that name may already exist.');
    } finally {
      hide();
    }
  };

  const skuPrefixes: Record<string, string> = {
    floor_tiles: 'FT', wall_tiles: 'WT', vitrified_tiles: 'VF',
    bathroom_fittings: 'BF', mirrors: 'MR', sanitary_ware: 'SW',
    electrical: 'EL', accessories: 'AC', other_services: 'OS',
    paints: 'PT', cement: 'CM', steel: 'ST',
  };

  const openAdd = () => {
    setEditing(null);
    setName(''); setFormCategoryId(''); setBrand(''); setSize(''); setSizeUnit('mm'); setFinish('');
    setColor(''); setThickness(''); setMaterial('');
    setStockStatus(stockStatusOptions[0] || 'In Stock'); setStockQuantity('0'); setPrice(''); setUnit(unitOptions[0] || 'Sft');
    setAltUnit(''); setAltQty('');
    setLiquidateStock(false); setOnSale(false); setDiscount(''); setNotes(''); setImages(null);
    setRemovedImageUrls([]);
    setCatalogFile(null);
    setRemoveCatalog(false);
    setShowProductModal(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setName(p.name || ''); setFormCategoryId(p.category_id || ''); setBrand(p.brand || '');
    setSize(p.size || ''); setSizeUnit(p.size_unit || 'mm'); setFinish(p.finish || '');
    setStockStatus(p.stock_status || 'In Stock'); setStockQuantity(String(p.stock_quantity ?? 0)); setPrice(String(p.price || '')); setUnit(p.unit || 'Sft');
    setAltUnit(p.alt_unit || ''); setAltQty(p.alt_qty == null ? '' : String(p.alt_qty));
    setLiquidateStock(Boolean(p.liquidate_stock)); setImages(null);
    setRemovedImageUrls([]);
    setCatalogFile(null);
    setRemoveCatalog(false);
    const specs = p.specifications as Record<string, unknown> | null;
    setColor((specs?.color as string) || '');
    setThickness((specs?.thickness as string) || '');
    setMaterial((specs?.material as string) || '');
    setOnSale(specs?.onSale === true || specs?.onSale === 'true');
    setDiscount((specs?.discount as string) || '');
    setNotes(p.notes || '');
    setShowProductModal(true);
  };

  const toggleRemoveImage = (url: string) => {
    setRemovedImageUrls((prev) => prev.includes(url) ? prev.filter((u) => u !== url) : [...prev, url]);
  };

  const parsedSize = parseSizeToSft(size, sizeUnit);
  const altQtyNum = Number.parseFloat(altQty);
  const boxAreaSft = parsedSize.areaSft && Number.isFinite(altQtyNum) && altQtyNum > 0
    ? parsedSize.areaSft * altQtyNum
    : null;

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCategoryId) { alert('Please select a category.'); return; }
    const parsedStockQuantity = stockQuantity.trim() === '' ? 0 : Number.parseFloat(stockQuantity);
    if (!Number.isFinite(parsedStockQuantity) || parsedStockQuantity < 0) {
      alert('Enter a valid stock quantity of 0 or more.');
      return;
    }
    if (!unit) { alert('Please select a unit.'); return; }
    if (images && images.length > 5) {
      alert('Please select no more than 5 product images.');
      return;
    }
    show('Processing product...');

    try {
      const specs: Record<string, unknown> = {};
      if (color.trim()) specs.color = color.trim();
      if (thickness.trim()) specs.thickness = thickness.trim();
      if (material.trim()) specs.material = material.trim();
      specs.onSale = onSale;
      if (discount.trim()) specs.discount = discount.trim();

      const fields = {
        category_id: formCategoryId,
        name: name.trim(),
        brand: brand.trim(),
        size: size.trim(),
        size_unit: sizeUnit,
        finish: finish.trim(),
        stock_status: stockStatus,
        stock_quantity: Number(parsedStockQuantity.toFixed(2)),
        liquidate_stock: liquidateStock,
        price: Number.isFinite(parseFloat(price)) ? Math.ceil(parseFloat(price)) : null,
        unit,
        alt_unit: altUnit || null,
        alt_qty: altUnit && Number.isFinite(altQtyNum) && altQtyNum > 0 ? altQtyNum : null,
        specifications: specs,
        notes: notes.trim() || null,
      };

      const cat = categories.find((c) => c.id === formCategoryId);
      const folder = cat ? cat.slug : 'misc';

      // PDF catalog upload (shared by insert + update)
      let catalogUrl: string | null = null;
      if (catalogFile) {
        if (catalogFile.type !== 'application/pdf') {
          hide(); alert('Catalog must be a PDF file.'); return;
        }
        const baseName = (editing?.sku || 'catalog').replace(/[^a-zA-Z0-9_-]/g, '');
        const pdfName = `${baseName}_catalog.pdf`;
        const url = await uploadCatalogPdf(catalogFile, `products/${folder}`, pdfName);
        if (url) catalogUrl = url;
      } else if (editing && removeCatalog && editing.catalog_url) {
        await deleteStorageImage(editing.catalog_url);
      }

      if (editing) {
        let imageUrls = (editing.image_urls || []).filter((url) => !removedImageUrls.includes(url));
        if (images && images.length > 0) {
          for (let i = 0; i < images.length; i++) {
            const ext = images[i].name.split('.').pop();
            const filename = `${editing.sku || 'img'}_0${i + 1}.${ext}`;
            const url = await uploadImage(images[i], `products/${folder}`, filename);
            if (url) imageUrls.push(url);
          }
        }
        for (const removedUrl of removedImageUrls) {
          await deleteStorageImage(removedUrl);
        }
        if (imageUrls.length === 0 && (!images || images.length === 0)) {
          hide(); alert('A product needs at least one image. Please add an image or un-remove an existing one.'); return;
        }
        const updateFields: Record<string, unknown> = { ...fields, image_urls: imageUrls };
        if (catalogFile) updateFields.catalog_url = catalogUrl;
        else if (removeCatalog) updateFields.catalog_url = null;
        const { error } = await supabase.from('products').update(updateFields).eq('id', editing.id);
        if (error) throw error;
        await logActivity('UPDATE_PRODUCT', 'product', editing.id, `Updated product "${name.trim()}"`);
      } else {
        if (!images || images.length === 0) { hide(); alert('Please select at least one product image.'); return; }
        const catSlug = cat ? cat.slug : '';
        const prefix = skuPrefixes[catSlug] || 'GN';
        const brandCode = brand.substring(0, 3).toUpperCase();
        const seq = String(products.length + 1).padStart(3, '0');
        const sku = `${prefix}-${brandCode}-${seq}`;

        const imageUrls: string[] = [];
        for (let i = 0; i < images!.length; i++) {
          const ext = images![i].name.split('.').pop();
          const filename = `${sku}_0${i + 1}.${ext}`;
          const url = await uploadImage(images![i], `products/${folder}`, filename);
          if (url) imageUrls.push(url);
        }

        const insertFields: Record<string, unknown> = { ...fields, sku, image_urls: imageUrls };
        if (catalogUrl) insertFields.catalog_url = catalogUrl;
        const { data: newProduct, error } = await supabase.from('products').insert(insertFields).select().single();
        if (error) throw error;
        await logActivity('CREATE_PRODUCT', 'product', newProduct.id, `Created product "${name.trim()}" (SKU: ${sku})`);
      }

      setShowProductModal(false);
      await onRefresh();
    } catch (err) {
      console.error(err);
      alert('Error saving product.');
    } finally {
      hide();
    }
  };

  const renderProductRow = (p: Product) => {
    const imgs = p.image_urls || [];
    const cat = categories.find((c) => c.id === p.category_id);
    const specs = p.specifications as Record<string, unknown> | null;
    const isOnSale = specs?.onSale === true || specs?.onSale === 'true';
    const quantity = p.stock_quantity || 0;
    const isLow = quantity <= lowStockThreshold;
    const boxSft = sftPerAltUnit(p);
    return (
      <tr key={p.id} style={{ borderBottom: '1px solid var(--border)', background: isLow ? 'var(--warning-light)' : undefined }}>
        <td style={{ padding: '0.75rem 1rem' }}><img src={imgs[0] || '/placeholder.png'} alt={p.name} style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: 'var(--radius-sm)' }} onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder.png'; }} /></td>
        <td style={{ padding: '0.75rem 1rem' }}>
          {p.name}
          <br /><small className="text-muted">{cat ? cat.name : '—'}{p.brand ? ` · ${p.brand}` : ''}</small>
          {p.size && <small className="text-muted" style={{ display: 'block', fontSize: '0.7rem' }}>{p.size}{p.size_unit ? ` ${p.size_unit}` : ''}</small>}
        </td>
        <td style={{ padding: '0.75rem 1rem' }}>
          <input
            type="number" min="0" step="1"
            value={priceInputs[p.id] ?? ''}
            onChange={(e) => setPriceInputs((current) => ({ ...current, [p.id]: e.target.value }))}
            onBlur={() => savePrice(p)}
            style={{ width: '96px', padding: '0.3rem 0.45rem' }}
          />
          {p.price ? <small className="text-muted" style={{ display: 'block' }}>per {p.unit || 'Sft'}</small> : <small className="text-muted" style={{ display: 'block' }}>{labels.label('pub_price_on_request')}</small>}
        </td>
        <td style={{ padding: '0.75rem 1rem' }}>
          <select
            value={p.unit || unitOptions[0] || 'Sft'}
            onChange={(e) => saveUnit(p, e.target.value)}
            style={{ width: 'auto', padding: '0.3rem 0.45rem' }}
          >
            {unitOptions.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
          {boxSft && <small className="text-muted" style={{ display: 'block' }}>≈ {Math.round(boxSft)} sft / {p.alt_unit}</small>}
        </td>
        <td style={{ padding: '0.75rem 1rem' }}>
          <input
            type="number" min="0" step="0.01"
            value={stockInputs[p.id] ?? '0'}
            onChange={(e) => setStockInputs((current) => ({ ...current, [p.id]: e.target.value }))}
            onBlur={() => saveStock(p)}
            style={{ width: '92px', borderColor: isLow ? 'var(--danger)' : undefined }}
          />
        </td>
        <td style={{ padding: '0.75rem 1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <input
              type="checkbox"
              checked={isOnSale}
              onChange={(e) => saveOnSale(p, e.target.checked)}
              style={{ width: '18px', height: '18px', cursor: 'pointer' }}
              aria-label="On Sale"
            />
            <input
              type="number" min="1" max="100" step="1"
              value={discountInputs[p.id] ?? ''}
              onChange={(e) => setDiscountInputs((current) => ({ ...current, [p.id]: e.target.value }))}
              onBlur={() => saveDiscount(p)}
              placeholder="%"
              style={{ width: '56px', padding: '0.3rem 0.45rem' }}
              aria-label="Discount percent"
            />
          </div>
        </td>
        <td style={{ padding: '0.75rem 1rem' }}>
          <input
            type="checkbox"
            checked={Boolean(p.liquidate_stock)}
            onChange={(e) => saveLiquidate(p, e.target.checked)}
            style={{ width: '18px', height: '18px', cursor: 'pointer' }}
            aria-label="Liquidate"
          />
        </td>
        <td style={{ padding: '0.75rem 1rem' }}>
          <select
            value={p.alt_unit || ''}
            onChange={(e) => saveAltUnit(p, e.target.value)}
            style={{ width: 'auto', padding: '0.3rem 0.45rem' }}
            aria-label="Alternate Unit"
          >
            <option value="">None</option>
            {altUnitOptions.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
          <input
            type="number" min="0" step="0.01"
            value={altQtyInputs[p.id] ?? ''}
            onChange={(e) => setAltQtyInputs((current) => ({ ...current, [p.id]: e.target.value }))}
            onBlur={() => saveAltQty(p)}
            disabled={!p.alt_unit}
            placeholder="Qty"
            style={{ width: '64px', padding: '0.3rem 0.45rem', marginTop: '0.35rem', display: 'block' }}
            aria-label="Quantity per Alternate Unit"
          />
        </td>
        <td style={{ padding: '0.75rem 1rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
          <button className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', marginRight: '0.4rem' }} onClick={() => openEdit(p)} title={labels.label('form_edit_product')}><Pencil size={14} /></button>
          <button className="btn btn-danger" style={{ padding: '0.25rem 0.5rem' }} onClick={() => handleDeleteProduct(p)}><Trash2 size={14} /></button>
        </td>
      </tr>
    );
  };

  const columnHeadings = [
    labels.label('inv_image'), labels.label('inv_product'),
    labels.label('inv_price'), labels.label('inv_unit'),
    labels.label('inv_stock'), labels.label('inv_on_sale'),
    labels.label('inv_liquidate'), labels.label('inv_alt_unit'),
    labels.label('inv_actions'),
  ];

  return (
    <div className="fade-in">
      {/* Stat cards */}
      <div className="admin-stats-3" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ background: 'var(--bg-white)', border: '1px solid var(--border)', borderTop: '3px solid var(--accent)', borderRadius: 'var(--radius)', padding: '1.25rem', boxShadow: 'var(--shadow-sm)' }}>
          <Package size={22} style={{ color: 'var(--accent)', marginBottom: '0.75rem' }} />
          <p className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Products</p>
          <strong style={{ display: 'block', fontSize: '1.8rem', marginTop: '0.25rem' }}>{products.length}</strong>
        </div>
        <div style={{ background: 'var(--bg-white)', border: '1px solid var(--border)', borderTop: '3px solid var(--success)', borderRadius: 'var(--radius)', padding: '1.25rem', boxShadow: 'var(--shadow-sm)' }}>
          <IndianRupee size={22} style={{ color: 'var(--success)', marginBottom: '0.75rem' }} />
          <p className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Stock Value</p>
          <strong style={{ display: 'block', fontSize: '1.8rem', color: 'var(--success)', marginTop: '0.25rem' }}>₹{totalStockValue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
        </div>
        <div style={{ background: 'var(--bg-white)', border: '1px solid var(--border)', borderTop: '3px solid var(--danger)', borderRadius: 'var(--radius)', padding: '1.25rem', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <AlertTriangle size={22} style={{ color: 'var(--danger)' }} />
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', margin: 0, fontSize: '0.7rem', textTransform: 'none', letterSpacing: 0 }}>
              ≤ <input type="number" min="0" step="0.01" value={threshold} onChange={(e) => setThreshold(e.target.value)} onBlur={saveThreshold} style={{ width: '58px', padding: '0.25rem', textAlign: 'center' }} />
            </label>
          </div>
          <p className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Low Stock Items</p>
          <strong style={{ display: 'block', fontSize: '1.8rem', color: 'var(--danger)', marginTop: '0.25rem' }}>{lowStockCount}</strong>
        </div>
      </div>

      {/* Toolbar: search + filter + add buttons */}
      <div style={{ marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={labels.label('inv_search')} style={{ minWidth: '220px' }} />
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} style={{ width: 'auto' }}>
            <option value="">{labels.label('inv_all_categories')}</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button className="btn btn-outline" onClick={() => openQuickAdd('category')}><Plus size={16} /> {labels.label('inv_add_category')}</button>
          <button className="btn btn-outline" onClick={() => openQuickAdd('brand')}><Plus size={16} /> {labels.label('inv_add_brand')}</button>
          <button className="btn btn-primary" onClick={openAdd}><Plus size={18} /> {labels.label('inv_add_product')}</button>
        </div>
      </div>

      {/* Grouped list */}
      {productGroups.length === 0 ? (
        <div className="text-center text-muted" style={{ padding: '3rem', background: 'var(--bg-white)', border: '1px solid var(--border)', borderRadius: 'var(--radius)' }}>
          {products.length === 0 ? 'No products yet.' : 'No products match your search.'}
        </div>
      ) : productGroups.map((group) => {
        const collapsed = collapsedCategories[group.id] === true;
        return (
          <section key={group.id} style={{ marginBottom: '1rem', background: 'var(--bg-white)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
            <button type="button" onClick={() => setCollapsedCategories((current) => ({ ...current, [group.id]: !collapsed }))} style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.25rem', background: 'var(--bg-light)', border: 0, borderBottom: collapsed ? 0 : '1px solid var(--border)', cursor: 'pointer', font: 'inherit', color: 'inherit', textAlign: 'left' }}>
              <strong>{group.name} <span className="text-muted" style={{ fontWeight: 500 }}>({group.products.length})</span></strong>
              <span className="text-muted">{collapsed ? 'Expand' : 'Collapse'}</span>
            </button>
            {!collapsed && <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1080px' }}>
                <thead><tr style={{ borderBottom: '2px solid var(--border)' }}>{columnHeadings.map((heading, index) => <th key={`${heading}-${index}`} style={{ padding: '0.75rem 1rem', textAlign: index === columnHeadings.length - 1 ? 'right' : 'left', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>{heading}</th>)}</tr></thead>
                <tbody>{group.products.map(renderProductRow)}</tbody>
              </table>
            </div>}
          </section>
        );
      })}

      {/* Quick add category/brand modal */}
      {quickAdd && (
        <div className="modal-overlay active" onClick={() => setQuickAdd(null)}>
          <div className="modal" style={{ maxWidth: '440px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{quickAdd === 'category' ? 'Add Category' : 'Add Brand'}</h3>
              <button className="btn-close" onClick={() => setQuickAdd(null)}><X size={20} /></button>
            </div>
            <form onSubmit={handleQuickAddSave}>
              <div className="modal-body">
                <p className="text-muted" style={{ fontSize: '0.8rem', marginTop: 0 }}>
                  {quickAdd === 'category'
                    ? 'Saved immediately — it will be selected in the product form below.'
                    : 'Saved immediately — it will be set as the brand in the product form below.'}
                </p>
                <div className="form-group">
                  <label>Name *</label>
                  <input type="text" value={quickName} onChange={(e) => setQuickName(e.target.value)} required autoFocus />
                </div>
                <div className="form-group">
                  <label>Description</label>
                  <textarea value={quickDesc} onChange={(e) => setQuickDesc(e.target.value)} rows={2} />
                </div>
                <div className="form-group">
                  <label>Image (optional)</label>
                  <input type="file" accept="image/*" onChange={(e) => setQuickImage(e.target.files?.[0] || null)} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setQuickAdd(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Product Add/Edit modal */}
      {showProductModal && (
        <div className="modal-overlay active" onClick={() => setShowProductModal(false)}>
          <div className="modal" style={{ maxWidth: '700px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editing ? labels.label('form_edit_product') : labels.label('form_add_product')}</h3>
              <button className="btn-close" onClick={() => setShowProductModal(false)}><X size={20} /></button>
            </div>
            <form onSubmit={handleSaveProduct}>
              <div className="modal-body">
                <div className="admin-form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label>{labels.label('form_name')} *</label>
                    <input type="text" value={name} onChange={(e) => setName(e.target.value)} required />
                  </div>
                  <div className="form-group">
                    <label>{labels.label('form_category')} *</label>
                    <select value={formCategoryId} onChange={(e) => setFormCategoryId(e.target.value)} required>
                      <option value="">Select Category</option>
                      {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>{labels.label('form_brand')}</label>
                    <select value={brands.some((b) => b.name === brand) ? brand : ''} onChange={(e) => setBrand(e.target.value)} style={{ marginBottom: '0.5rem' }}>
                      <option value="">Select a brand (or type below)</option>
                      {brands.map((b) => <option key={b.id} value={b.name}>{b.name}</option>)}
                    </select>
                    <input type="text" value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Type a brand (or pick above)" />
                  </div>
                  <div className="form-group">
                    <label>{labels.label('form_size')}</label>
                    <input type="text" value={size} onChange={(e) => setSize(e.target.value)} placeholder="e.g., 600x1200" />
                  </div>
                  <div className="form-group">
                    <label>{labels.label('form_size_unit')}</label>
                    <select value={sizeUnit} onChange={(e) => setSizeUnit(e.target.value)}>
                      {sizeUnitOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>{labels.label('form_finish')}</label>
                    <input type="text" value={finish} onChange={(e) => setFinish(e.target.value)} placeholder="e.g., Matte, Glossy" />
                  </div>
                  <div className="form-group">
                    <label>{labels.label('form_stock_status')}</label>
                    <select value={stockStatus} onChange={(e) => setStockStatus(e.target.value)}>
                      {stockStatusOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>{labels.label('form_price')} * <small className="text-muted" style={{ fontWeight: 400 }}>(0 = {labels.label('pub_price_on_request')})</small></label>
                    <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} required min="0" step="1" placeholder="e.g., 45" />
                  </div>
                  <div className="form-group">
                    <label>{labels.label('form_stock')}</label>
                    <input type="number" value={stockQuantity} onChange={(e) => setStockQuantity(e.target.value)} min="0" step="0.01" placeholder="e.g., 120.50 (optional)" />
                  </div>
                  <div className="form-group">
                    <label>{labels.label('form_unit')} *</label>
                    <select value={unit} onChange={(e) => setUnit(e.target.value)} required>
                      {unitOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>{labels.label('form_alt_unit')}</label>
                    <select value={altUnit} onChange={(e) => setAltUnit(e.target.value)}>
                      <option value="">None</option>
                      {altUnitOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>{labels.label('form_alt_qty')}</label>
                    <input type="number" value={altQty} onChange={(e) => setAltQty(e.target.value)} min="0" step="0.01" placeholder="e.g., 2 tiles per Box" disabled={!altUnit} />
                  </div>
                  {altUnit && (
                    <div className="form-group" style={{ gridColumn: 'span 2' }}>
                      <div style={{ background: 'var(--bg-light)', borderRadius: 'var(--radius-sm)', padding: '0.75rem 1rem', fontSize: '0.85rem' }}>
                        {boxAreaSft ? (
                          <>
                            <strong>Area per {altUnit}:</strong> approx. {Math.round(boxAreaSft)} sft
                            {parsedSize.widthFt && parsedSize.heightFt && altQtyNum > 0 && (
                              <span className="text-muted"> (tile ≈ {parsedSize.widthFt.toFixed(2)} × {parsedSize.heightFt.toFixed(2)} ft × {altQtyNum} pcs)</span>
                            )}
                          </>
                        ) : (
                          <span className="text-muted">Enter a size like 600x1200 (in the selected size unit) and a quantity per {altUnit} to see the area per {altUnit}.</span>
                        )}
                      </div>
                    </div>
                  )}
                  <div className="form-group">
                    <label>{labels.label('form_colour')}</label>
                    <select value={color && colourOptions.includes(color) ? color : color ? '__custom__' : ''} onChange={(e) => setColor(e.target.value === '__custom__' ? '' : e.target.value)}>
                      <option value="">Select Colour</option>
                      {colourOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                      <option value="__custom__">Other / type custom</option>
                    </select>
                    {(!color || !colourOptions.includes(color)) && <input type="text" value={color} onChange={(e) => setColor(e.target.value)} placeholder="Type a custom colour" style={{ marginTop: '0.5rem' }} />}
                  </div>
                  <div className="form-group">
                    <label>{labels.label('form_thickness')}</label>
                    <input type="text" value={thickness} onChange={(e) => setThickness(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label>{labels.label('form_material')}</label>
                    <input type="text" value={material} onChange={(e) => setMaterial(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label>{labels.label('form_discount')}</label>
                    <input type="number" value={discount} onChange={(e) => setDiscount(e.target.value)} min="0" max="100" placeholder="e.g., 15" />
                  </div>
                  <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input type="checkbox" id="prod_onSale" checked={onSale} onChange={(e) => setOnSale(e.target.checked)} style={{ width: '20px', height: '20px' }} />
                    <label htmlFor="prod_onSale" style={{ margin: 0, fontWeight: 700, color: 'var(--danger)', cursor: 'pointer' }}>{labels.label('form_on_sale')}</label>
                  </div>
                  <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input type="checkbox" id="prod_liquidate" checked={liquidateStock} onChange={(e) => setLiquidateStock(e.target.checked)} style={{ width: '20px', height: '20px' }} />
                    <label htmlFor="prod_liquidate" style={{ margin: 0, fontWeight: 700, color: 'var(--warning)', cursor: 'pointer' }}>{labels.label('form_liquidate')}</label>
                  </div>
                  <div className="form-group" style={{ gridColumn: 'span 2' }}>
                    <label>{labels.label('form_notes')}</label>
                    <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} placeholder="Optional product notes for customers" />
                  </div>
                  <div className="form-group" style={{ gridColumn: 'span 2' }}>
                    <label>{labels.label('form_images')} (up to 5) {editing ? '(optional)' : '(required)'}</label>
                    {editing && editing.image_urls && editing.image_urls.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.5rem', marginBottom: '0.75rem' }}>
                        {editing.image_urls.map((url, idx) => {
                          const isRemoved = removedImageUrls.includes(url);
                          return (
                            <div key={idx} style={{ position: 'relative', width: '72px', height: '72px' }}>
                              <img src={url} alt={`Product ${idx + 1}`} style={{ width: '72px', height: '72px', objectFit: 'cover', borderRadius: 'var(--radius-sm)', opacity: isRemoved ? 0.35 : 1, filter: isRemoved ? 'grayscale(1)' : 'none' }} onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder.png'; }} />
                              <button type="button" onClick={() => toggleRemoveImage(url)} aria-label={isRemoved ? 'Restore image' : 'Remove image'} style={{ position: 'absolute', top: '-6px', right: '-6px', width: '22px', height: '22px', borderRadius: '50%', border: '1px solid var(--border)', background: isRemoved ? 'var(--success)' : 'var(--danger)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0, lineHeight: 1 }}>
                                {isRemoved ? '+' : '×'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    <input type="file" accept="image/*" multiple onChange={(e) => setImages(e.target.files)} />
                    <small className="text-muted">{editing && editing.image_urls && editing.image_urls.length > 0 ? 'Click × on a thumbnail to remove it (click + to undo). New files will be added to the kept images.' : 'Select no more than 5 images.'}</small>
                  </div>
                  <div className="form-group" style={{ gridColumn: 'span 2' }}>
                    <label>{labels.label('form_catalog')} — optional</label>
                    {editing && editing.catalog_url && !removeCatalog && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.5rem', marginBottom: '0.75rem', padding: '0.5rem 0.75rem', background: 'var(--bg-light)', borderRadius: 'var(--radius-sm)' }}>
                        <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>Current catalog attached</span>
                        <a href={editing.catalog_url} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.875rem', color: 'var(--accent)' }}>View</a>
                        <button type="button" onClick={() => setRemoveCatalog(true)} style={{ marginLeft: 'auto', background: 'var(--danger)', color: '#fff', border: 0, borderRadius: 'var(--radius-sm)', padding: '0.25rem 0.5rem', cursor: 'pointer', fontSize: '0.75rem' }}>Remove</button>
                      </div>
                    )}
                    {editing && removeCatalog && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.5rem', marginBottom: '0.75rem', padding: '0.5rem 0.75rem', background: 'var(--warning-light)', borderRadius: 'var(--radius-sm)' }}>
                        <span style={{ fontSize: '0.875rem' }}>Catalog will be removed on save.</span>
                        <button type="button" onClick={() => setRemoveCatalog(false)} style={{ marginLeft: 'auto', background: 'var(--success)', color: '#fff', border: 0, borderRadius: 'var(--radius-sm)', padding: '0.25rem 0.5rem', cursor: 'pointer', fontSize: '0.75rem' }}>Undo</button>
                      </div>
                    )}
                    {(!editing || !editing.catalog_url || removeCatalog) && (
                      <input type="file" accept="application/pdf" onChange={(e) => setCatalogFile(e.target.files?.[0] ?? null)} />
                    )}
                    {catalogFile && <small className="text-muted">Selected: {catalogFile.name}</small>}
                    <small className="text-muted">Upload a PDF brochure or spec sheet. Customers get an "{labels.label('pub_open_catalog')}" button on the product page.</small>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowProductModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{labels.label('form_save_product')}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Enquiries Tab ──────────────────────────────────────────

function EnquiriesTab({ enquiries, onRefresh }: { enquiries: Enquiry[]; onRefresh: () => Promise<void> }) {
  const labels = useFieldLabels();
  const enquiryStatusOptions = labels.option('enquiry_statuses');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Enquiry | null>(null);
  const [assignee, setAssignee] = useState('');
  const [status, setStatus] = useState('New');
  const [comment, setComment] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [view, setView] = useState<'active' | 'archived'>('active');
  const [attachmentUrls, setAttachmentUrls] = useState<Record<string, string>>({});
  const { show, hide } = useLoader();

  useEffect(() => {
    let active = true;
    const loadAttachmentUrls = async () => {
      const entries = await Promise.all(
        enquiries
          .filter((enquiry) => enquiry.attachment_path)
          .map(async (enquiry) => {
            const { data, error } = await supabase.storage
              .from('enquiry-attachments')
              .createSignedUrl(enquiry.attachment_path!, 3600);
            if (error || !data?.signedUrl) return null;
            return [enquiry.id, data.signedUrl] as const;
          }),
      );
      if (active) setAttachmentUrls(Object.fromEntries(entries.filter((entry): entry is readonly [string, string] => entry !== null)));
    };
    loadAttachmentUrls();
    return () => { active = false; };
  }, [enquiries]);

  const openModal = (e: Enquiry) => {
    setEditing(e);
    setAssignee(e.assignee || '');
    setStatus(e.status || 'New');
    setComment(e.comment || '');
    setShowModal(true);
  };

  const handleArchive = async (e: Enquiry) => {
    show('Archiving...');
    const ok = await setEnquiryArchived(e.id, true);
    if (ok) await logActivity('ARCHIVE_ENQUIRY', 'enquiry', e.id, `Archived enquiry from ${e.name}`);
    await onRefresh();
    hide();
  };

  const handleUnarchive = async (e: Enquiry) => {
    show('Restoring...');
    const ok = await setEnquiryArchived(e.id, false);
    if (ok) await logActivity('UNARCHIVE_ENQUIRY', 'enquiry', e.id, `Unarchived enquiry from ${e.name}`);
    await onRefresh();
    hide();
  };

  const activeEnquiries = enquiries.filter((e) => !e.archived);
  const archivedEnquiries = enquiries.filter((e) => e.archived);
  const listForView = view === 'active' ? activeEnquiries : archivedEnquiries;

  const filteredEnquiries = listForView.filter((enquiry) => {
    const createdDate = enquiry.created_at.slice(0, 10);
    return (!filterStatus || (enquiry.status || 'New') === filterStatus)
      && (!filterDateFrom || createdDate >= filterDateFrom)
      && (!filterDateTo || createdDate <= filterDateTo);
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    show('Saving...');
    await updateEnquiry(editing.id, { assignee: assignee.trim(), status, comment: comment.trim() });
    await logActivity('UPDATE_ENQUIRY', 'enquiry', editing.id, `Updated enquiry from ${editing.name}`);
    setShowModal(false);
    await onRefresh();
    hide();
  };

  const renderTable = (rows: Enquiry[], isArchived: boolean) => (
    <div style={{ overflowX: 'auto', background: 'var(--bg-white)', border: '1px solid var(--border)', borderRadius: 'var(--radius)' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '760px' }}>
        <thead>
          <tr style={{ borderBottom: '2px solid var(--border)', background: 'var(--bg-light)' }}>
            <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>{labels.label('enq_date')}</th>
            <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>{labels.label('enq_customer')}</th>
            <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>{labels.label('enq_phone')}</th>
            <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>{labels.label('enq_message')}</th>
            <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>{labels.label('enq_notes')}</th>
            <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>{labels.label('enq_status')}</th>
            <th style={{ padding: '0.75rem 1rem', textAlign: 'right', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>{labels.label('inv_actions')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((e) => (
            <tr key={e.id} style={{ borderBottom: '1px solid var(--border)', opacity: isArchived ? 0.7 : 1 }}>
              <td style={{ padding: '0.75rem 1rem' }}><small>{new Date(e.created_at).toLocaleString()}</small></td>
              <td style={{ padding: '0.75rem 1rem' }}>
                <strong>{e.name}</strong><br />
                <small className="text-muted">{labels.label('enq_assigned_to')} <span style={{ color: 'var(--primary)' }}>{e.assignee || labels.label('enq_unassigned')}</span></small>
              </td>
              <td style={{ padding: '0.75rem 1rem' }}>{e.phone}<br /><small>{e.email || '—'}</small></td>
              <td style={{ padding: '0.75rem 1rem', maxWidth: '240px', whiteSpace: 'pre-wrap' }}>
                {e.message}
                {e.attachment_path && attachmentUrls[e.id] && (
                  <a
                    href={attachmentUrls[e.id]}
                    target="_blank"
                    rel="noreferrer"
                    style={{ display: 'block', marginTop: '0.5rem', color: 'var(--accent)', fontSize: '0.8rem', fontWeight: 600 }}
                  >
                    View attached image{e.attachment_name ? `: ${e.attachment_name}` : ''}
                  </a>
                )}
              </td>
              <td style={{ padding: '0.75rem 1rem', maxWidth: '180px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>{e.comment || ''}</td>
              <td style={{ padding: '0.75rem 1rem' }}>
                <span className={`badge ${e.status === 'Closed' ? 'badge-success' : e.status === 'Assigned' ? 'badge-warning' : 'badge-info'}`}>
                  {e.status || 'New'}
                </span>
              </td>
              <td style={{ padding: '0.75rem 1rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                <button className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', marginRight: '0.4rem' }} onClick={() => openModal(e)}>{labels.label('enq_update')}</button>
                {isArchived ? (
                  <button className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', color: 'var(--success)' }} onClick={() => handleUnarchive(e)} title="Restore to active"><RotateCcw size={14} /></button>
                ) : (
                  <button className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', color: 'var(--text-muted)' }} onClick={() => handleArchive(e)} title="Archive"><Archive size={14} /></button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="fade-in">
      {/* View toggle: Active vs Archived */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
        <button
          className={`btn ${view === 'active' ? 'btn-primary' : 'btn-outline'}`}
          style={{ padding: '0.5rem 1rem' }}
          onClick={() => setView('active')}
        >
          Active ({activeEnquiries.length})
        </button>
        <button
          className={`btn ${view === 'archived' ? 'btn-primary' : 'btn-outline'}`}
          style={{ padding: '0.5rem 1rem' }}
          onClick={() => setView('archived')}
        >
          <Archive size={15} style={{ verticalAlign: 'middle', marginRight: '0.35rem' }} />
          Archived ({archivedEnquiries.length})
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', alignItems: 'end', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem', padding: '1rem', background: 'var(--bg-white)', border: '1px solid var(--border)', borderRadius: 'var(--radius)' }}>
        <div className="form-group" style={{ margin: 0 }}><label>{labels.label('enq_status')}</label><select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}><option value="">All statuses</option>{enquiryStatusOptions.map((option) => <option key={option} value={option}>{option}</option>)}</select></div>
        <div className="form-group" style={{ margin: 0 }}><label>From date</label><input type="date" value={filterDateFrom} onChange={(e) => setFilterDateFrom(e.target.value)} /></div>
        <div className="form-group" style={{ margin: 0 }}><label>To date</label><input type="date" value={filterDateTo} onChange={(e) => setFilterDateTo(e.target.value)} /></div>
        <button type="button" className="btn btn-outline" onClick={() => { setFilterStatus(''); setFilterDateFrom(''); setFilterDateTo(''); }}>Clear Filters</button>
      </div>

      {filteredEnquiries.length === 0 ? (
        <div className="text-center text-muted" style={{ padding: '3rem' }}>
          {listForView.length === 0
            ? (view === 'active' ? 'No active enquiries.' : 'No archived enquiries.')
            : 'No enquiries match these filters.'}
        </div>
      ) : (
        renderTable(filteredEnquiries, view === 'archived')
      )}

      {showModal && editing && (
        <div className="modal-overlay active" onClick={() => setShowModal(false)}>
          <div className="modal" style={{ maxWidth: '500px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Update Enquiry</h3>
              <button className="btn-close" onClick={() => setShowModal(false)}><X size={20} /></button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div className="form-group">
                  <label>{labels.label('enq_assign_to')}</label>
                  <input type="text" value={assignee} onChange={(e) => setAssignee(e.target.value)} placeholder="e.g., Harisha or Babu" />
                </div>
                <div className="form-group">
                  <label>{labels.label('enq_status')}</label>
                  <select value={status} onChange={(e) => setStatus(e.target.value)}>
                    {enquiryStatusOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                    {!enquiryStatusOptions.includes(status) && status && <option value={status}>{status}</option>}
                  </select>
                </div>
                <div className="form-group">
                  <label>{labels.label('enq_comment')}</label>
                  <textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Add resolution notes here..." />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Updates</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Settings Tab ───────────────────────────────────────────

function SettingsTab({ settings, onRefresh }: { settings: Settings | null; onRefresh: () => Promise<void> }) {
  const [form, setForm] = useState({
    company_name: '', phone: '', whatsapp: '', email: '', address: '', upi_id: '', google_review_url: '',
  });
  const [visualForm, setVisualForm] = useState({
    threshold: 50,
    maxResults: 12,
    colorWeight: 70,
    brightnessWeight: 15,
    textureWeight: 10,
    varianceWeight: 5,
  });
  const [heroDescription, setHeroDescription] = useState('');
  const [aboutHistory, setAboutHistory] = useState('');
  const [colourOptions, setColourOptions] = useState<string[]>(defaultColourOptions);
  const [newColour, setNewColour] = useState('');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [profiles, setProfiles] = useState<ProfileDraft[]>([]);
  const [labelDraft, setLabelDraft] = useState<Record<string, string>>({});
  const [optionDraft, setOptionDraft] = useState<Record<string, string[]>>({});
  const { show, hide } = useLoader();

  useEffect(() => {
    if (settings) {
      setLabelDraft(settings.field_labels || {});
      setOptionDraft(settings.field_options || {});
      setForm({
        company_name: settings.company_name || '',
        phone: settings.phone || '',
        whatsapp: settings.whatsapp || '',
        email: settings.email || '',
        address: settings.address || '',
        upi_id: settings.upi_id || '',
        google_review_url: settings.google_review_url || '',
      });
      setVisualForm({
        threshold: settings.visual_search_threshold ?? 50,
        maxResults: settings.visual_search_max_results ?? 12,
        colorWeight: settings.visual_search_color_weight ?? 70,
        brightnessWeight: settings.visual_search_brightness_weight ?? 15,
        textureWeight: settings.visual_search_texture_weight ?? 10,
        varianceWeight: settings.visual_search_variance_weight ?? 5,
      });
      setHeroDescription(settings.hero_description || '');
      setAboutHistory(settings.about_history || '');
      setColourOptions(settings.product_colour_options?.filter((value) => value.trim()) || defaultColourOptions);
      setLogoUrl(settings.logo_url || null);
      setLogoFile(null);
      setRemoveLogo(false);
      setProfiles((settings.about_profiles || []).slice(0, 4).map((profile) => ({
        name: profile.name || '',
        role: profile.role || '',
        image_url: profile.image_url || '',
        bio: profile.bio || '',
        file: null,
      })));
    }
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (visualForm.threshold < 0 || visualForm.threshold > 100 || visualForm.maxResults < 1 || visualForm.maxResults > 50) {
      alert('Keep the similarity threshold between 0 and 100, and results between 1 and 50.');
      return;
    }
    const weightTotal = visualForm.colorWeight + visualForm.brightnessWeight + visualForm.textureWeight + visualForm.varianceWeight;
    if ([visualForm.colorWeight, visualForm.brightnessWeight, visualForm.textureWeight, visualForm.varianceWeight].some((value) => value < 0) || weightTotal <= 0) {
      alert('Similarity weights must be non-negative and at least one weight must be greater than zero.');
      return;
    }
    show('Saving settings...');
    let savedLogoUrl = logoUrl;
    if (logoFile) {
      const extension = logoFile.name.split('.').pop() || 'png';
      const uploadedUrl = await uploadImage(logoFile, 'branding', `logo.${extension}`);
      if (!uploadedUrl) {
        alert('Could not upload logo image.');
        hide();
        return;
      }
      savedLogoUrl = uploadedUrl;
    } else if (removeLogo) {
      savedLogoUrl = null;
    }
    const savedProfiles: AboutProfile[] = [];
    for (let index = 0; index < profiles.length; index += 1) {
      const profile = profiles[index];
      let imageUrl = profile.image_url;
      if (profile.file) {
        const extension = profile.file.name.split('.').pop() || 'jpg';
        const uploadedUrl = await uploadImage(profile.file, 'about', `management-${index + 1}.${extension}`);
        if (!uploadedUrl) {
          alert(`Could not upload management profile ${index + 1}.`);
          hide();
          return;
        }
        imageUrl = uploadedUrl;
      }
      if (profile.name.trim() || profile.role.trim() || imageUrl) {
        savedProfiles.push({ name: profile.name.trim(), role: profile.role.trim(), image_url: imageUrl, bio: profile.bio?.trim() || '' });
      }
    }
    const ok = await saveSettings({
      ...form,
      hero_description: heroDescription.trim(),
      about_history: aboutHistory.trim(),
      about_profiles: savedProfiles,
      product_colour_options: colourOptions.map((value) => value.trim()).filter(Boolean),
      field_labels: Object.fromEntries(Object.entries(labelDraft).filter(([, value]) => value.trim())),
      field_options: Object.fromEntries(Object.entries(optionDraft).map(([key, list]) => [key, list])),
      logo_url: savedLogoUrl,
      visual_search_threshold: Number(visualForm.threshold.toFixed(2)),
      visual_search_max_results: Math.round(visualForm.maxResults),
      visual_search_color_weight: Number(visualForm.colorWeight.toFixed(2)),
      visual_search_brightness_weight: Number(visualForm.brightnessWeight.toFixed(2)),
      visual_search_texture_weight: Number(visualForm.textureWeight.toFixed(2)),
      visual_search_variance_weight: Number(visualForm.varianceWeight.toFixed(2)),
    });
    if (ok) {
      await logActivity('UPDATE_SETTINGS', 'settings', 'global', 'Updated store settings');
      await onRefresh();
      alert('Settings saved successfully!');
    } else {
      alert('Error saving settings.');
    }
    hide();
  };

  const fields: { key: keyof typeof form; label: string; placeholder?: string; type?: string }[] = [
    { key: 'company_name', label: 'Company Name', placeholder: 'Simplx World' },
    { key: 'phone', label: 'Phone', placeholder: '+91 9876543210' },
    { key: 'whatsapp', label: 'WhatsApp Number', placeholder: '919876543210' },
    { key: 'email', label: 'Email', placeholder: 'info@simplx.com', type: 'email' },
    { key: 'address', label: 'Address', placeholder: 'Store address' },
    { key: 'upi_id', label: 'UPI ID', placeholder: 'merchant@upi' },
    { key: 'google_review_url', label: 'Google Reviews URL', placeholder: 'https://g.page/r/your-review-link/review', type: 'url' },
  ];

  return (
    <div className="fade-in" style={{ maxWidth: '600px' }}>
      <form onSubmit={handleSave} style={{
        background: 'var(--bg-white)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius)',
        padding: '2rem',
      }}>
        <div className="form-group">
          <label>Company Name</label>
          <input type="text" value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} placeholder="Simplx World" />
        </div>
        <div className="form-group">
          <label>Company Logo</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
            {(logoUrl || '/logo.svg') && (
              <img src={removeLogo ? '/logo.svg' : (logoUrl || '/logo.svg')} alt="Current logo" style={{ width: '120px', height: 'auto', maxHeight: '48px', objectFit: 'contain', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '0.35rem', background: 'var(--bg-light)' }} />
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <input type="file" accept="image/*" onChange={(e) => { setLogoFile(e.target.files?.[0] || null); setRemoveLogo(false); }} style={{ maxWidth: '260px' }} />
              {logoUrl && !logoFile && !removeLogo && <button type="button" className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', color: 'var(--danger)' }} onClick={() => setRemoveLogo(true)}>Remove current logo</button>}
              {removeLogo && !logoFile && <button type="button" className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }} onClick={() => setRemoveLogo(false)}>Undo removal</button>}
            </div>
          </div>
          <small className="text-muted">Upload a logo to replace the default. The logo appears in the site header with a shimmer effect, and in the footer and admin screens. When removed, the default logo is used.</small>
        </div>
        {fields.filter((f) => f.key !== 'company_name').map((f) => (
          <div className="form-group" key={f.key}>
            <label>{f.label}</label>
            <input
              type={f.type || 'text'}
              value={form[f.key]}
              onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
              placeholder={f.placeholder}
            />
          </div>
        ))}
        <div style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border)' }}>
          <h3 style={{ marginBottom: '0.35rem' }}>Product Colour Options</h3>
          <p className="text-muted" style={{ fontSize: '0.8rem', marginBottom: '1rem' }}>Manage the colour choices shown in the product editor. Removing an option does not change products that already use it.</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
            {colourOptions.map((option) => (
              <span key={option} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', background: 'var(--bg-light)', border: '1px solid var(--border)', borderRadius: 'var(--radius-full)', padding: '0.35rem 0.6rem', fontSize: '0.85rem' }}>
                {option}
                <button type="button" onClick={() => { const value = window.prompt('Edit colour', option)?.trim(); if (value && !colourOptions.some((current) => current !== option && current.toLowerCase() === value.toLowerCase())) setColourOptions(colourOptions.map((current) => current === option ? value : current)); }} aria-label={`Edit ${option}`} style={{ border: 0, background: 'transparent', color: 'var(--primary)', cursor: 'pointer', padding: '0.1rem' }}><Pencil size={13} /></button>
                <button type="button" onClick={() => setColourOptions(colourOptions.filter((value) => value !== option))} aria-label={`Remove ${option}`} style={{ border: 0, background: 'transparent', color: 'var(--danger)', cursor: 'pointer', padding: '0.1rem' }}><X size={13} /></button>
              </span>
            ))}
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input type="text" value={newColour} onChange={(e) => setNewColour(e.target.value)} placeholder="Add a colour" />
            <button type="button" className="btn btn-outline" onClick={() => { const value = newColour.trim(); if (value && !colourOptions.some((option) => option.toLowerCase() === value.toLowerCase())) { setColourOptions([...colourOptions, value]); setNewColour(''); } }}>Add Colour</button>
          </div>
        </div>
        <div style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border)' }}>
          <h3 style={{ marginBottom: '0.35rem' }}>Visual Search Settings</h3>
          <p className="text-muted" style={{ fontSize: '0.8rem', marginBottom: '1rem' }}>Adjust matching behavior without changing the app code. Weight values are relative percentages and are normalized automatically.</p>
          <div className="form-group">
            <label>Minimum Similarity Score (%)</label>
            <input type="number" min="0" max="100" step="1" value={visualForm.threshold} onChange={(e) => setVisualForm({ ...visualForm, threshold: Number(e.target.value) })} />
          </div>
          <div className="form-group">
            <label>Maximum Results</label>
            <input type="number" min="1" max="50" step="1" value={visualForm.maxResults} onChange={(e) => setVisualForm({ ...visualForm, maxResults: Number(e.target.value) })} />
          </div>
          <div className="admin-form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 1rem' }}>
            <div className="form-group"><label>Color Signature Weight</label><input type="number" min="0" step="1" value={visualForm.colorWeight} onChange={(e) => setVisualForm({ ...visualForm, colorWeight: Number(e.target.value) })} /></div>
            <div className="form-group"><label>Brightness Weight</label><input type="number" min="0" step="1" value={visualForm.brightnessWeight} onChange={(e) => setVisualForm({ ...visualForm, brightnessWeight: Number(e.target.value) })} /></div>
            <div className="form-group"><label>Texture Weight</label><input type="number" min="0" step="1" value={visualForm.textureWeight} onChange={(e) => setVisualForm({ ...visualForm, textureWeight: Number(e.target.value) })} /></div>
            <div className="form-group"><label>Color Variation Weight</label><input type="number" min="0" step="1" value={visualForm.varianceWeight} onChange={(e) => setVisualForm({ ...visualForm, varianceWeight: Number(e.target.value) })} /></div>
          </div>
          <div style={{ background: 'var(--bg-light)', borderRadius: 'var(--radius-sm)', padding: '0.9rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            <strong style={{ color: 'var(--text-main)' }}>Signature reference</strong><br />Version {2} · 64 × 64 pixel sample · 30 HSV color buckets · browser-only image analysis
          </div>
        </div>
        <div style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border)' }}>
          <h3 style={{ marginBottom: '0.35rem' }}>Landing Page and About Us</h3>
          <p className="text-muted" style={{ fontSize: '0.8rem', marginBottom: '1rem' }}>Update the short hero message, firm history, and up to four management profiles shown on the public We Are page.</p>
          <div className="form-group">
            <label>Hero Supporting Text</label>
            <textarea value={heroDescription} onChange={(e) => setHeroDescription(e.target.value)} rows={3} placeholder="Describe what customers can find in your catalog..." />
          </div>
          <div className="form-group">
            <label>Firm History</label>
            <textarea value={aboutHistory} onChange={(e) => setAboutHistory(e.target.value)} rows={7} placeholder="Share the story and history of the firm..." />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '0.75rem' }}>
            <label style={{ margin: 0 }}>Management Profiles (up to 4)</label>
            {profiles.length < 4 && <button type="button" className="btn btn-outline" onClick={() => setProfiles([...profiles, { name: '', role: '', image_url: '', bio: '', file: null }])} style={{ padding: '0.4rem 0.7rem' }}>Add Profile</button>}
          </div>
          {profiles.length === 0 && <p className="text-muted" style={{ fontSize: '0.8rem', marginBottom: '1rem' }}>Add a profile to show management information on the We Are page.</p>}
          <div style={{ display: 'grid', gap: '1rem' }}>
            {profiles.map((profile, index) => (
              <div key={index} style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '1rem', background: 'var(--bg-light)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                  <strong>Profile {index + 1}</strong>
                  <button type="button" className="btn btn-outline" onClick={() => setProfiles(profiles.filter((_, profileIndex) => profileIndex !== index))} style={{ padding: '0.25rem 0.5rem', color: 'var(--danger)' }}>Remove</button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 1rem' }}>
                  <div className="form-group"><label>Name</label><input type="text" value={profile.name} onChange={(e) => setProfiles(profiles.map((item, profileIndex) => profileIndex === index ? { ...item, name: e.target.value } : item))} placeholder="Person's name" /></div>
                  <div className="form-group"><label>Role</label><input type="text" value={profile.role} onChange={(e) => setProfiles(profiles.map((item, profileIndex) => profileIndex === index ? { ...item, role: e.target.value } : item))} placeholder="Role or designation" /></div>
                </div>
                <div className="form-group"><label>Profile</label><textarea value={profile.bio || ''} onChange={(e) => setProfiles(profiles.map((item, profileIndex) => profileIndex === index ? { ...item, bio: e.target.value } : item))} rows={4} placeholder="Write a short profile..." /></div>
                <div className="form-group" style={{ marginBottom: 0 }}><label>Profile Image</label><input type="file" accept="image/*" onChange={(e) => setProfiles(profiles.map((item, profileIndex) => profileIndex === index ? { ...item, file: e.target.files?.[0] || null } : item))} />{profile.image_url && <small className="text-muted">Existing image will remain unless a new image is selected.</small>}</div>
              </div>
            ))}
          </div>
        </div>
        <FieldNamesValuesSection settings={settings} labelDraft={labelDraft} setLabelDraft={setLabelDraft} optionDraft={optionDraft} setOptionDraft={setOptionDraft} />
        <button type="submit" className="btn btn-primary" style={{ padding: '0.875rem 2rem' }}>Save Settings</button>
      </form>
    </div>
  );
}

// ── Field Names & Values editor (Settings section) ─────────

const LABEL_GROUP_META: {
  title: string;
  description: string;
  keys: FieldLabelKey[];
}[] = [
  {
    title: 'Inventory Management',
    description: 'Column headings, form labels, and button texts on the Inventory Management screen.',
    keys: [
      'inv_image', 'inv_product', 'inv_price', 'inv_unit', 'inv_stock', 'inv_on_sale', 'inv_liquidate', 'inv_alt_unit', 'inv_actions',
      'form_name', 'form_category', 'form_brand', 'form_size', 'form_size_unit', 'form_finish', 'form_stock_status',
      'form_price', 'form_stock', 'form_unit', 'form_alt_unit', 'form_alt_qty', 'form_colour', 'form_thickness',
      'form_material', 'form_discount', 'form_notes', 'form_images', 'form_catalog', 'form_on_sale', 'form_liquidate',
      'form_save_product', 'inv_add_product', 'inv_add_category', 'inv_add_brand', 'inv_search', 'inv_all_categories',
    ],
  },
  {
    title: 'Enquiries',
    description: 'Column headings and form labels on the Enquiries screen.',
    keys: [
      'enq_date', 'enq_customer', 'enq_phone', 'enq_message', 'enq_notes', 'enq_status',
      'enq_assign_to', 'enq_comment', 'enq_update', 'enq_assigned_to', 'enq_unassigned',
    ],
  },
  {
    title: 'Public Pages',
    description: 'Headings, buttons, and form labels customers see on the public site.',
    keys: [
      'pub_price_on_request', 'pub_get_quote', 'pub_details', 'pub_pay_advance', 'pub_open_catalog',
      'pub_specifications', 'pub_notes', 'pub_back_to_products', 'pub_load_more', 'pub_search_products',
      'pub_all_products', 'pub_in_stock_label', 'pub_contact_title', 'pub_full_name', 'pub_email',
      'pub_phone', 'pub_message',
    ],
  },
];

const OPTION_GROUP_META: {
  title: string;
  description: string;
  key: FieldOptionKey;
}[] = [
  { title: 'Unit options', description: 'Choices in the Unit dropdown (product form and inventory list).', key: 'units' },
  { title: 'Size Unit options', description: 'Choices for the unit the Size is measured in.', key: 'size_units' },
  { title: 'Alternate Unit options', description: 'Choices for the alternate packing unit (e.g. Box).', key: 'alt_units' },
  { title: 'Stock Status options', description: 'Choices for stock status on products.', key: 'stock_statuses' },
  { title: 'Enquiry Status options', description: 'Choices for enquiry status. Existing records keep their stored value; new selections use this list.', key: 'enquiry_statuses' },
];

function FieldNamesValuesSection({ settings, labelDraft, setLabelDraft, optionDraft, setOptionDraft }: {
  settings: Settings | null;
  labelDraft: Record<string, string>;
  setLabelDraft: (updater: (current: Record<string, string>) => Record<string, string>) => void;
  optionDraft: Record<string, string[]>;
  setOptionDraft: (updater: (current: Record<string, string[]>) => Record<string, string[]>) => void;
}) {
  const [newOptionValues, setNewOptionValues] = useState<Record<string, string>>({});

  const getLabelText = (key: FieldLabelKey) => labelDraft[key]?.trim() || '';
  const getOptionList = (key: FieldOptionKey): string[] => {
    const saved = optionDraft[key];
    if (saved && saved.length > 0) return saved;
    return [...DEFAULT_OPTIONS[key]];
  };

  const setLabelText = (key: FieldLabelKey, value: string) => {
    setLabelDraft((current) => ({ ...current, [key]: value }));
  };

  const renameOption = (key: FieldOptionKey, oldValue: string, value: string) => {
    const trimmed = value.trim();
    if (!trimmed || trimmed === oldValue) {
      setOptionDraft((current) => ({ ...current, [key]: getOptionList(key).map((v) => (v === oldValue ? oldValue : v)) }));
      return;
    }
    if (getOptionList(key).some((v) => v.toLowerCase() === trimmed.toLowerCase() && v !== oldValue)) return;
    setOptionDraft((current) => ({ ...current, [key]: getOptionList(key).map((v) => (v === oldValue ? trimmed : v)) }));
  };

  const removeOption = (key: FieldOptionKey, value: string) => {
    setOptionDraft((current) => ({ ...current, [key]: getOptionList(key).filter((v) => v !== value) }));
  };

  const addOption = (key: FieldOptionKey) => {
    const value = (newOptionValues[key] || '').trim();
    if (!value) return;
    if (getOptionList(key).some((v) => v.toLowerCase() === value.toLowerCase())) {
      setNewOptionValues((current) => ({ ...current, [key]: '' }));
      return;
    }
    setOptionDraft((current) => ({ ...current, [key]: [...getOptionList(key), value] }));
    setNewOptionValues((current) => ({ ...current, [key]: '' }));
  };

  return (
    <div style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border)' }}>
      <h3 style={{ marginBottom: '0.35rem' }}>Field Names &amp; Values</h3>
      <p className="text-muted" style={{ fontSize: '0.8rem', marginBottom: '1rem' }}>
        Rename any field name shown across the app and edit dropdown option lists, grouped by screen.
        Leave a box empty to use the built-in default name shown as its placeholder.
      </p>

      {LABEL_GROUP_META.map((group) => (
        <div key={group.title} style={{ marginBottom: '1.5rem', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '1rem', background: 'var(--bg-light)' }}>
          <strong style={{ display: 'block', marginBottom: '0.25rem' }}>{group.title}</strong>
          <p className="text-muted" style={{ fontSize: '0.75rem', marginBottom: '0.75rem' }}>{group.description}</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.5rem 1rem' }}>
            {group.keys.map((key) => (
              <div key={key} className="form-group" style={{ margin: 0 }}>
                <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{DEFAULT_LABELS[key]}</label>
                <input
                  type="text"
                  value={getLabelText(key)}
                  onChange={(e) => setLabelText(key, e.target.value)}
                  placeholder={DEFAULT_LABELS[key]}
                />
              </div>
            ))}
          </div>
        </div>
      ))}

      <div style={{ marginBottom: '1rem', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '1rem', background: 'var(--bg-light)' }}>
        <strong style={{ display: 'block', marginBottom: '0.25rem' }}>Dropdown Values</strong>
        <p className="text-muted" style={{ fontSize: '0.75rem', marginBottom: '0.75rem' }}>Edit, add, or remove the choices offered in each dropdown. Built-in defaults stay available so existing records always keep a valid value.</p>
        {OPTION_GROUP_META.map((group) => (
          <div key={group.key} style={{ marginBottom: '1rem' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: 700 }}>{group.title}</label>
            <p className="text-muted" style={{ fontSize: '0.7rem', marginBottom: '0.4rem' }}>{group.description}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
              {getOptionList(group.key).map((option) => (
                <span key={option} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', background: 'var(--bg-white)', border: '1px solid var(--border)', borderRadius: 'var(--radius-full)', padding: '0.3rem 0.6rem', fontSize: '0.85rem' }}>
                  <input
                    type="text"
                    value={option}
                    onChange={(e) => renameOption(group.key, option, e.target.value)}
                    style={{ border: 0, background: 'transparent', padding: 0, width: `${Math.max(4, option.length)}ch`, fontSize: '0.85rem' }}
                    aria-label={`Rename ${option}`}
                  />
                  <button type="button" onClick={() => removeOption(group.key, option)} aria-label={`Remove ${option}`} style={{ border: 0, background: 'transparent', color: 'var(--danger)', cursor: 'pointer', padding: '0.1rem' }}><X size={13} /></button>
                </span>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                type="text"
                value={newOptionValues[group.key] || ''}
                onChange={(e) => setNewOptionValues((current) => ({ ...current, [group.key]: e.target.value }))}
                placeholder={`Add to ${group.title}`}
                style={{ maxWidth: '220px' }}
              />
              <button type="button" className="btn btn-outline" onClick={() => addOption(group.key)}>Add</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Activity Tab ───────────────────────────────────────────

function ActivityTab({ logs }: { logs: ActivityLog[] }) {
  const [view, setView] = useState<'login' | 'other'>('other');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [userFilter, setUserFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [textFilter, setTextFilter] = useState('');

  const resetFilters = () => {
    setDateFrom(''); setDateTo(''); setUserFilter(''); setActionFilter(''); setTextFilter('');
  };

  const loginLogs = logs.filter((l) => l.entity_type === 'auth');
  const otherLogs = logs.filter((l) => l.entity_type !== 'auth');
  const base = view === 'login' ? loginLogs : otherLogs;

  const allUsers = Array.from(new Set(base.map((l) => l.username).filter(Boolean))).sort();
  const allActions = Array.from(new Set(base.map((l) => l.action).filter(Boolean))).sort();

  const filtered = base.filter((l) => {
    if (dateFrom && (!l.created_at || l.created_at.slice(0, 10) < dateFrom)) return false;
    if (dateTo && (!l.created_at || l.created_at.slice(0, 10) > dateTo)) return false;
    if (userFilter && l.username !== userFilter) return false;
    if (actionFilter && l.action !== actionFilter) return false;
    if (textFilter) {
      const hay = `${l.action || ''} ${l.username || ''} ${l.entity_type || ''} ${l.entity_id || ''} ${l.details || ''}`.toLowerCase();
      if (!hay.includes(textFilter.toLowerCase())) return false;
    }
    return true;
  });
  const visible = filtered;

  const filterBar = (
    <div style={{
      display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'flex-end',
      background: 'var(--bg-white)', border: '1px solid var(--border)', borderRadius: 'var(--radius)',
      padding: '1rem 1.25rem', marginBottom: '1.25rem',
    }}>
      <div className="form-group" style={{ margin: 0, minWidth: '130px', flex: '1 1 130px' }}>
        <label style={{ fontSize: '0.75rem' }}>From Date</label>
        <input type="date" value={dateFrom || ''} onChange={(e) => setDateFrom(e.target.value || '')} style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem' }} />
      </div>
      <div className="form-group" style={{ margin: 0, minWidth: '130px', flex: '1 1 130px' }}>
        <label style={{ fontSize: '0.75rem' }}>To Date</label>
        <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem' }} />
      </div>
      <div className="form-group" style={{ margin: 0, minWidth: '150px', flex: '1 1 150px' }}>
        <label style={{ fontSize: '0.75rem' }}>User</label>
        <select value={userFilter} onChange={(e) => setUserFilter(e.target.value)} style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}>
          <option value="">All users</option>
          {allUsers.map((u) => <option key={u} value={u || ''}>{u}</option>)}
        </select>
      </div>
      <div className="form-group" style={{ margin: 0, minWidth: '150px', flex: '1 1 150px' }}>
        <label style={{ fontSize: '0.75rem' }}>Action</label>
        <select value={actionFilter} onChange={(e) => setActionFilter(e.target.value)} style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}>
          <option value="">All actions</option>
          {allActions.map((a) => <option key={a} value={a || ''}>{a}</option>)}
        </select>
      </div>
      <div className="form-group" style={{ margin: 0, minWidth: '180px', flex: '2 1 180px' }}>
        <label style={{ fontSize: '0.75rem' }}>Search Details</label>
        <input
          type="text"
          value={textFilter}
          onChange={(e) => setTextFilter(e.target.value)}
          placeholder="Search in action, user, details..."
          style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}
        />
      </div>
      <button
        type="button"
        className="btn btn-outline"
        onClick={resetFilters}
        style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
      >
        <RotateCcw size={14} /> Reset
      </button>
    </div>
  );

  const renderTable = (entries: ActivityLog[]) => {
    if (entries.length === 0) {
      return <div className="text-center text-muted" style={{ padding: '3rem' }}>
        {view === 'login' ? 'No login activity yet.' : 'No activity yet.'}
      </div>;
    }
    return (
      <div style={{ overflowX: 'auto', background: 'var(--bg-white)', border: '1px solid var(--border)', borderRadius: 'var(--radius)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '760px' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid var(--border)', background: 'var(--bg-light)' }}>
              <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Date</th>
              <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>User</th>
              <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Action</th>
              <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Entity</th>
              <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Details</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((l) => (
              <tr key={l.id} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '0.75rem 1rem' }}><small>{l.created_at ? new Date(l.created_at).toLocaleString() : '—'}</small></td>
                <td style={{ padding: '0.75rem 1rem' }}>{l.username || '—'}</td>
                <td style={{ padding: '0.75rem 1rem' }}><span className={view === 'login' ? 'badge badge-info' : 'badge badge-warning'}>{l.action || '—'}</span></td>
                <td style={{ padding: '0.75rem 1rem' }}>{l.entity_type || '—'}</td>
                <td style={{ padding: '0.75rem 1rem' }}>
                  {l.details ? (
                    <small style={{ fontSize: '0.8rem' }}>{l.details}</small>
                  ) : (
                    <small className="text-muted">—</small>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        <button
          onClick={() => setView('other')}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
            padding: '0.5rem 1.1rem', borderRadius: 'var(--radius-full)',
            border: `2px solid ${view === 'other' ? 'var(--accent)' : 'var(--border-strong)'}`,
            background: view === 'other' ? 'var(--accent-light)' : 'var(--bg-white)',
            color: view === 'other' ? 'var(--accent)' : 'var(--text-main)',
            fontWeight: 600, fontSize: '0.875rem', cursor: 'pointer', transition: 'all 0.2s',
          }}
        >
          <ListChecks size={16} /> Other Changes ({otherLogs.length})
        </button>
        <button
          onClick={() => setView('login')}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
            padding: '0.5rem 1.1rem', borderRadius: 'var(--radius-full)',
            border: `2px solid ${view === 'login' ? 'var(--accent)' : 'var(--border-strong)'}`,
            background: view === 'login' ? 'var(--accent-light)' : 'var(--bg-white)',
            color: view === 'login' ? 'var(--accent)' : 'var(--text-main)',
            fontWeight: 600, fontSize: '0.875rem', cursor: 'pointer', transition: 'all 0.2s',
          }}
        >
          <LogIn size={16} /> Login ({loginLogs.length})
        </button>
      </div>
      {filterBar}
      <p className="text-muted" style={{ fontSize: '0.8rem', margin: '0 0 0.75rem' }}>
        Showing {visible.length} of {base.length} entries
      </p>
      {renderTable(visible)}
    </div>
  );
}

// ── Admin Users Tab ────────────────────────────────────────

function AdminUsersTab({ currentUserEmail, onActivityLogged }: { currentUserEmail: string; onActivityLogged: () => Promise<void> }) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const { show, hide } = useLoader();

  useEffect(() => {
    listAdminUsers().then((u) => {
      setUsers(u);
      setLoading(false);
    });
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (password !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }
    setSaving(true);
    const res = await createAdminUser(email.trim(), password);
    if (!res.ok) {
      setFormError(res.error || 'Could not create the account. Please try again.');
      setSaving(false);
      return;
    }
    setShowForm(false);
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setSaving(false);
    await logActivity('CREATE_ADMIN_USER', 'auth', email.trim().toLowerCase(), `Created admin user "${email.trim().toLowerCase()}"`);
    await onActivityLogged();
    const refreshed = await listAdminUsers();
    setUsers(refreshed);
  };

  return (
    <div className="fade-in">
      <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <p className="text-muted" style={{ margin: 0 }}>{loading ? 'Loading...' : `${users.length} admin ${users.length === 1 ? 'user' : 'users'}`}</p>
        <button className="btn btn-primary" onClick={() => { setShowForm((v) => !v); setFormError(''); }}>
          <UserPlus size={18} /> {showForm ? 'Cancel' : 'Add Admin User'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} style={{
          background: 'var(--bg-white)', border: '1px solid var(--border)', borderRadius: 'var(--radius)',
          padding: '1.5rem', maxWidth: '480px', marginBottom: '1.5rem',
        }}>
          <div className="form-group">
            <label>Email *</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="new.admin@example.com" />
          </div>
          <div className="form-group">
            <label>Password *</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} placeholder="At least 6 characters" />
          </div>
          <div className="form-group">
            <label>Confirm Password *</label>
            <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={6} placeholder="Repeat the password" />
          </div>
          {formError && (
            <p role="alert" style={{ color: 'var(--danger)', fontSize: '0.85rem', margin: '0 0 0.75rem' }}>{formError}</p>
          )}
          <button type="submit" className="btn btn-accent" disabled={saving} style={{ width: '100%' }}>
            {saving ? 'Creating...' : 'Create Admin User'}
          </button>
        </form>
      )}

      {!loading && users.length === 0 ? (
        <div className="text-center text-muted" style={{ padding: '3rem' }}>No admin users found.</div>
      ) : (
        <div style={{ overflowX: 'auto', background: 'var(--bg-white)', border: '1px solid var(--border)', borderRadius: 'var(--radius)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '520px' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border)', background: 'var(--bg-light)' }}>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Email</th>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Created</th>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Current</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '0.75rem 1rem', fontWeight: 600, fontSize: '0.875rem' }}>{u.email || '—'}</td>
                  <td style={{ padding: '0.75rem 1rem' }}><small>{u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}</small></td>
                  <td style={{ padding: '0.75rem 1rem' }}>
                    {u.email && currentUserEmail && u.email.toLowerCase() === currentUserEmail.toLowerCase() ? (
                      <span className="badge badge-success">You</span>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
