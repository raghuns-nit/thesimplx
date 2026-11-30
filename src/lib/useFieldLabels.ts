import { useMemo } from 'react';
import { useSettings } from '../context/SettingsContext';
import { getFieldLabels } from '../lib/fieldLabels';

export function useFieldLabels() {
  const { settings } = useSettings();
  return useMemo(() => getFieldLabels(settings), [settings]);
}
