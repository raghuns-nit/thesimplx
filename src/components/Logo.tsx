import { useSettings } from '../context/SettingsContext';

interface LogoProps {
  width?: number;
  alt?: string;
  variant?: 'default' | 'light';
  shimmer?: boolean;
  style?: React.CSSProperties;
}

export default function Logo({ width = 176, alt = 'Simplx World', variant = 'default', shimmer = false, style }: LogoProps) {
  const { settings } = useSettings();
  const src = settings?.logo_url || '/logo.svg';

  const baseStyle: React.CSSProperties = {
    maxWidth: `${width}px`,
    width: 'auto',
    height: 'auto',
    ...style,
  };

  const variantStyle: React.CSSProperties = variant === 'light'
    ? { filter: 'brightness(0) invert(1)' }
    : {};

  const finalStyle = { ...baseStyle, ...variantStyle };

  const handleError = (event: React.SyntheticEvent<HTMLImageElement>) => {
    if (event.currentTarget.dataset.fallbackApplied) return;
    event.currentTarget.dataset.fallbackApplied = 'true';
    event.currentTarget.src = '/logo.svg';
  };

  if (shimmer) {
    return (
      <div className="logo-shimmer" style={{ display: 'inline-block', borderRadius: 'var(--radius-sm)' }}>
        <img src={src} alt={alt} style={finalStyle} onError={handleError} />
      </div>
    );
  }

  return <img src={src} alt={alt} style={finalStyle} onError={handleError} />;
}
