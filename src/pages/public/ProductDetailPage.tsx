import { useEffect, useState } from 'react';
import { useParams, Link, useOutletContext } from 'react-router-dom';
import { loadProductById, loadCategories } from '../../lib/data';
import { useSettings } from '../../context/SettingsContext';
import type { Product, Category } from '../../types';
import { ArrowLeft, Check, X, ExternalLink } from 'lucide-react';
import { useContrastBg } from '../../lib/imageBackground';
import CatalogThumbnail from '../../components/CatalogThumbnail';
import { useFieldLabels } from '../../lib/useFieldLabels';

interface OutletContextType {
  openWhatsApp: (product?: Product | null) => void;
}

export default function ProductDetailPage() {
  const labels = useFieldLabels();
  const { id } = useParams();
  const { settings } = useSettings();
  const { openWhatsApp } = useOutletContext<OutletContextType>();

  const [product, setProduct] = useState<Product | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImg, setActiveImg] = useState(0);
  const [showUpiModal, setShowUpiModal] = useState(false);

  useEffect(() => {
    if (!id) return;
    Promise.all([loadProductById(id), loadCategories()]).then(([p, cats]) => {
      setProduct(p);
      setCategories(cats);
      setLoading(false);
    });
  }, [id]);

  if (loading) {
    return <div className="container section text-center text-muted">Loading product...</div>;
  }

  if (!product) {
    return (
      <div className="container section text-center">
        <p className="text-muted">Product not found.</p>
        <Link to="/products" className="btn btn-primary mt-4">{labels.label('pub_back_to_products')}</Link>
      </div>
    );
  }

  const images = product.image_urls || [];
  const cat = categories.find((c) => c.id === product.category_id);
  const specs = product.specifications as Record<string, unknown> | null;
  const onSale = specs?.onSale === true || specs?.onSale === 'true';
  const discount = (specs?.discount as string) || '';

  const specEntries: Array<{ label: string; value: string | null; catalog?: boolean }> = [
    { label: 'Catalog', value: product.catalog_url || null, catalog: true },
    { label: 'Size', value: [product.size, product.size_unit].filter(Boolean).join(' ') || null },
    { label: 'Finish', value: product.finish },
    { label: 'Status', value: product.stock_status },
  ];

  if (specs && typeof specs === 'object') {
    for (const [key, val] of Object.entries(specs)) {
      if (val && key !== 'onSale' && key !== 'discount') {
        specEntries.push({ label: key.charAt(0).toUpperCase() + key.slice(1), value: String(val) });
      }
    }
  }

  const upiId = settings?.upi_id;
  const companyName = settings?.company_name || 'Merchant';
  const isPriceOnRequest = !product.price || product.price === 0;
  const displayPrice = Math.ceil(product.price || 0);

  const handlePay = () => {
    if (!upiId) {
      alert('UPI payment is not configured yet. Please contact the store.');
      return;
    }
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    if (isMobile) {
      const link = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(companyName)}&cu=INR&am=${displayPrice}`;
      window.location.href = link;
      setTimeout(() => {
        setShowUpiModal(true);
      }, 2500);
    } else {
      setShowUpiModal(true);
    }
  };

  return (
    <div className="container section fade-in">
      <Link to="/products" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', fontSize: '0.875rem', color: 'var(--text-muted)', transition: 'color 0.2s' }}
        onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--accent)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-muted)'; }}
      >
        <ArrowLeft size={16} /> {labels.label('pub_back_to_products')}
      </Link>

      <div className="product-detail-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2.5rem' }}>
        <DetailImage images={images} catalogUrl={product.catalog_url} activeImg={activeImg} setActiveImg={setActiveImg} name={product.name} />

        {/* Details */}
        <div>
          {product.brand && <span className="badge badge-warning mb-2">{product.brand}</span>}
          {onSale && (
            <span className="badge mb-2" style={{ background: 'var(--danger)', color: '#fff', fontWeight: 700, marginLeft: '0.5rem' }}>
              ON SALE{discount ? ` -${discount}%` : ''}
            </span>
          )}
          <h1 style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>{product.name}</h1>
          {cat && <p className="text-muted" style={{ marginBottom: '1rem' }}>in {cat.name}</p>}

          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--primary)', marginBottom: '1.5rem', fontFamily: "'Sora', sans-serif" }}>
            {isPriceOnRequest ? (
              <span style={{ fontSize: '1.5rem' }}>{labels.label('pub_price_on_request')}</span>
            ) : (
              <>
                ₹{displayPrice}
                <span style={{ fontSize: '1rem', fontWeight: 'normal', color: 'var(--text-muted)' }}> / {product.unit || 'unit'}</span>
              </>
            )}
          </div>

          {product.sku && (
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
              SKU: <strong style={{ fontFamily: 'monospace', color: 'var(--text-main)' }}>{product.sku}</strong>
            </p>
          )}

          <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '2rem' }}>
            <button className="btn btn-whatsapp" style={{ flex: 1, padding: '0.75rem' }} onClick={() => openWhatsApp(product)}>
              {labels.label('pub_get_quote')}
            </button>
            {upiId && !isPriceOnRequest && (
              <button className="btn btn-accent" style={{ flex: 1, padding: '0.75rem' }} onClick={handlePay}>
                {labels.label('pub_pay_advance')}
              </button>
            )}
          </div>

          {/* Specifications */}
          <div style={{
            background: 'var(--bg-white)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            padding: '1.5rem',
            boxShadow: 'var(--shadow-card)',
          }}>
            <h3 style={{ marginBottom: '1rem' }}>{labels.label('pub_specifications')}</h3>
            {specEntries.map((s, i) => {
              if (s.catalog) {
                if (!s.value) return null;
                return (
                  <div key={i} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '1rem',
                    padding: '0.6rem 0',
                    borderBottom: i < specEntries.filter((entry) => entry.value).length - 1 ? '1px solid var(--border)' : 'none',
                  }}>
                    <span className="text-muted" style={{ fontSize: '0.875rem' }}>{s.label}</span>
                    <a
                      href={s.value}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent)', fontWeight: 600, fontSize: '0.875rem', textDecoration: 'none' }}
                    >
                      <CatalogThumbnail url={s.value} width={40} />
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                        {labels.label('pub_open_catalog')} <ExternalLink size={13} />
                      </span>
                    </a>
                  </div>
                );
              }
              return (
                <div key={i} style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '0.6rem 0',
                  borderBottom: i < specEntries.filter((entry) => entry.value).length - 1 ? '1px solid var(--border)' : 'none',
                }}>
                  <span className="text-muted" style={{ fontSize: '0.875rem' }}>{s.label}</span>
                  <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{s.value}</span>
                </div>
              );
            })}
            {specEntries.filter((s) => s.value).length === 0 && (
              <p className="text-muted" style={{ fontSize: '0.875rem' }}>No specifications available.</p>
            )}
          </div>

          {product.notes?.trim() && (
            <div style={{ marginTop: '1.5rem', background: 'var(--bg-white)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1.5rem', boxShadow: 'var(--shadow-card)' }}>
              <h3 style={{ marginBottom: '0.75rem' }}>{labels.label('pub_notes')}</h3>
              <p style={{ margin: 0, whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>{product.notes.trim()}</p>
            </div>
          )}

          {/* UPI QR */}
          {upiId && !isPriceOnRequest && (
            <div style={{
              marginTop: '1.5rem',
              background: 'var(--bg-white)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              padding: '1.5rem',
              textAlign: 'center',
              boxShadow: 'var(--shadow-card)',
            }}>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.75rem' }}>
                Pay via UPI
              </p>
              <div style={{ display: 'inline-block', marginBottom: '0.75rem', padding: '0.75rem', background: '#fff', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }}>
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(`upi://pay?pa=${upiId}&pn=${companyName}&cu=INR&am=${displayPrice}`)}`}
                  alt="UPI QR Code"
                  width={160}
                  height={160}
                  style={{ display: 'block' }}
                />
              </div>
              <p style={{ fontWeight: 700, fontFamily: 'monospace', fontSize: '1rem', margin: 0 }}>{upiId}</p>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                Scan with PhonePe, GPay, Paytm or any UPI app.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* UPI Payment Modal */}
      {showUpiModal && upiId && (
        <div
          className="modal-overlay active"
          onClick={() => setShowUpiModal(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(26,26,26,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem', backdropFilter: 'blur(6px)' }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: 'var(--bg-white)', borderRadius: 'var(--radius)', maxWidth: '420px', width: '100%', boxShadow: 'var(--shadow-lg)', animation: 'fadeIn 0.25s cubic-bezier(0.4,0,0.2,1)' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)' }}>
              <h3 style={{ margin: 0 }}>Pay via UPI</h3>
              <button onClick={() => setShowUpiModal(false)} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-muted)', padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-sm)' }} onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--bg-light)'; }} onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; }}>
                <X size={20} />
              </button>
            </div>
            <div style={{ padding: '1.5rem', textAlign: 'center' }}>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                Scan this QR code with any UPI app to pay <strong style={{ color: 'var(--text-main)' }}>₹{displayPrice}</strong> as advance.
              </p>
              <div style={{ display: 'inline-block', marginBottom: '1rem', padding: '0.75rem', background: '#fff', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }}>
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(`upi://pay?pa=${upiId}&pn=${companyName}&cu=INR&am=${displayPrice}`)}`}
                  alt="UPI QR Code"
                  width={180}
                  height={180}
                  style={{ display: 'block' }}
                />
              </div>
              <p style={{ fontWeight: 700, fontFamily: 'monospace', fontSize: '1.05rem', margin: 0, marginBottom: '0.25rem' }}>{upiId}</p>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 0 }}>
                Scan with PhonePe, GPay, Paytm or any UPI app.
              </p>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @media (max-width: 768px) {
          .product-detail-grid { grid-template-columns: 1fr !important; gap: 1.5rem !important; }
        }
      `}</style>
    </div>
  );
}

function Thumbnail({ src, alt, active, onClick, catalog }: { src: string; alt: string; active: boolean; onClick: () => void; catalog?: boolean }) {
  const bg = useContrastBg(src);
  return (
    <div
      onClick={onClick}
      style={{
        position: 'relative',
        width: '80px',
        height: '80px',
        cursor: 'pointer',
        borderRadius: 'var(--radius-sm)',
        border: active ? '2px solid var(--accent)' : '2px solid var(--border)',
        overflow: 'hidden',
        transition: 'border-color 0.2s, transform 0.2s',
      }}
      onMouseEnter={(e) => { if (!active) e.currentTarget.style.transform = 'scale(1.05)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
    >
      {catalog ? (
        <CatalogThumbnail url={src} alt={alt} width={80} />
      ) : (
        <img
          src={src}
          alt={alt}
          style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '0.25rem', background: bg }}
        />
      )}
      {catalog && (
        <span style={{
          position: 'absolute', bottom: 0, left: 0, right: 0,
          background: 'rgba(0,0,0,0.65)', color: '#fff',
          fontSize: '0.6rem', fontWeight: 700, textTransform: 'uppercase',
          letterSpacing: '0.04em', textAlign: 'center', padding: '0.1rem 0',
        }}>
          Catalog
        </span>
      )}
    </div>
  );
}

interface GalleryItem {
  kind: 'image' | 'catalog';
  src: string;
}

function DetailImage({ images, catalogUrl, activeImg, setActiveImg, name }: { images: string[]; catalogUrl: string | null; activeImg: number; setActiveImg: (i: number) => void; name: string }) {
  const gallery: GalleryItem[] = [
    ...(catalogUrl ? [{ kind: 'catalog' as const, src: catalogUrl }] : []),
    ...images.map((src) => ({ kind: 'image' as const, src })),
  ];

  const active = gallery[activeImg];
  const mainSrc = active?.kind === 'image' ? active.src : '';
  const bg = useContrastBg(mainSrc);

  const handleMainClick = () => {
    if (active?.kind === 'catalog') {
      window.open(active.src, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div>
      <div
        onClick={handleMainClick}
        style={{
          borderRadius: 'var(--radius)',
          overflow: 'hidden',
          border: '1px solid var(--border)',
          background: bg,
          aspectRatio: '1',
          boxShadow: 'var(--shadow-card)',
          position: 'relative',
          cursor: active?.kind === 'catalog' ? 'pointer' : 'default',
        }}
      >
        {active?.kind === 'catalog' ? (
          <>
            <CatalogThumbnail url={active.src} alt={`${name} catalog`} width={480} />
            <span style={{
              position: 'absolute', top: '0.75rem', left: '0.75rem',
              background: 'var(--danger)', color: '#fff',
              fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase',
              letterSpacing: '0.04em', padding: '0.2rem 0.5rem', borderRadius: 'var(--radius-sm)',
            }}>
              Catalog
            </span>
            <span style={{
              position: 'absolute', bottom: '0.75rem', right: '0.75rem',
              background: 'rgba(0,0,0,0.65)', color: '#fff',
              fontSize: '0.75rem', fontWeight: 600, padding: '0.3rem 0.6rem',
              borderRadius: 'var(--radius-sm)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem',
            }}>
              <ExternalLink size={13} /> Open
            </span>
          </>
        ) : (
          <img
            src={active?.src || '/placeholder.png'}
            alt={name}
            style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '0.75rem' }}
            onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder.png'; }}
          />
        )}
      </div>
      {gallery.length > 1 && (
        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
          {gallery.map((item, i) => (
            <Thumbnail
              key={i}
              src={item.src}
              alt={item.kind === 'catalog' ? `${name} catalog` : `${name} ${i}`}
              active={activeImg === i}
              catalog={item.kind === 'catalog'}
              onClick={() => setActiveImg(i)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
