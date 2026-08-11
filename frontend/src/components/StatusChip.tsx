import { Chip } from '@mui/material';
import { healthColor, priorityColor } from '../theme/theme';

export function HealthChip({ health }: { health: string }) {
  const c = healthColor(health);
  return <Chip size="small" label={health} sx={{ bgcolor: c.bg, color: c.color }} />;
}

export function PriorityChip({ priority }: { priority: string }) {
  const c = priorityColor(priority);
  return <Chip size="small" label={priority} sx={{ bgcolor: c.bg, color: c.color }} />;
}

export function Dot({ color }: { color: string }) {
  return <span style={{ width: 8, height: 8, borderRadius: 8, background: color, display: 'inline-block', marginRight: 6 }} />;
}
