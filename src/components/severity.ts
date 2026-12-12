import type { components } from '../api/schema'

type Severity = components['schemas']['EventLogSeverity']

export const severityMark: Record<Severity, string> = {
  info: 'border border-stone-500',
  low: 'bg-severity-low',
  medium: 'bg-severity-medium',
  high: 'bg-severity-high',
  critical: 'bg-severity-critical',
}

export const severityText: Record<Severity, string> = {
  info: '',
  low: 'text-severity-low',
  medium: 'text-severity-medium',
  high: 'text-severity-high',
  critical: 'text-severity-critical',
}
