import type { ComponentProps } from 'react';

type PanelProps = ComponentProps<'div'> & {
  padding?: 24 | 32;
};

export function Panel({ padding = 24, className, ...props }: PanelProps) {
  return (
    <div
      {...props}
      className={`surface-light rounded-panel border border-border-panel bg-surface text-text-body ${padding === 32 ? 'p-8' : 'p-6'} ${className ?? ''}`}
    />
  );
}
