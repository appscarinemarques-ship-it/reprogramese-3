import React from 'react';
import { colors, borderRadius, shadows, spacing } from '@/styles/designSystem';

export const AppCard = ({ children, hover = false, gradient = false, className = '', style = {}, ...props }) => {
  return (
    <div
      className={className}
      style={{
        background: gradient ? colors.gradients.card : colors.card,
        border: '1px solid var(--rp-line)',
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        boxShadow: shadows.sm,
        transition: 'all 0.2s',
        ...(hover && {
          cursor: 'pointer',
          ':hover': { boxShadow: shadows.lg }
        }),
        ...style
      }}
      {...props}
    >
      {children}
    </div>
  );
};

export const PrimaryButton = ({ children, onClick, disabled, className = '', style = {}, ...props }) => {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={className}
      style={{
        background: colors.gradients.primary,
        color: colors.text.white,
        padding: `${spacing.sm} ${spacing.md}`,
        borderRadius: borderRadius.md,
        border: 'none',
        fontWeight: 600,
        fontSize: '1rem',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.6 : 1,
        boxShadow: shadows.md,
        transition: 'all 0.2s',
        ...style
      }}
      onMouseEnter={(e) => !disabled && (e.target.style.transform = 'translateY(-2px)')}
      onMouseLeave={(e) => (e.target.style.transform = 'translateY(0)')}
      {...props}
    >
      {children}
    </button>
  );
};

export const SecondaryButton = ({ children, onClick, disabled, className = '', style = {}, ...props }) => {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={className}
      style={{
        background: colors.backgroundLight,
        color: colors.primary,
        padding: `${spacing.sm} ${spacing.md}`,
        borderRadius: borderRadius.md,
        border: `1.5px solid ${colors.primary}`,
        fontWeight: 600,
        fontSize: '1rem',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.6 : 1,
        transition: 'all 0.2s',
        ...style
      }}
      {...props}
    >
      {children}
    </button>
  );
};

export const SectionTitle = ({ children, subtitle, style = {} }) => {
  return (
    <div style={{ marginBottom: spacing.lg, ...style }}>
      <h2 style={{
        fontSize: '1.75rem',
        fontWeight: 700,
        color: colors.text.primary,
        marginBottom: spacing.xs
      }}>
        {children}
      </h2>
      {subtitle && (
        <p style={{
          fontSize: '1rem',
          color: colors.text.secondary,
          margin: 0
        }}>
          {subtitle}
        </p>
      )}
    </div>
  );
};
