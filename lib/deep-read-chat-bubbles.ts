import type { CSSProperties } from 'react';

/** Deep Read chat — fixed colors (do not use theme CSS vars; they break on light chrome). */
export const DEEP_READ_CHARM_BUBBLE_STYLE: CSSProperties = {
  backgroundColor: '#EFEFEF',
  color: '#171717',
  borderWidth: 1,
  borderStyle: 'solid',
  borderColor: 'rgba(0, 0, 0, 0.08)',
};

export const DEEP_READ_USER_BUBBLE_STYLE: CSSProperties = {
  backgroundColor: '#3797F0',
  color: '#FFFFFF',
};
