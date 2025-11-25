/**
 * Utility functions for expiry calculations
 * Memoized to avoid recalculation on every render
 */

export interface ExpiryStatus {
  status: 'fresh' | 'soon' | 'expired';
  daysUntilExpiry?: number;
}

/**
 * Calculate expiry status from expiry date
 */
export function calculateExpiryStatus(expiryDate?: string): ExpiryStatus {
  if (!expiryDate) {
    return { status: 'fresh' };
  }
  
  const now = new Date();
  const expiry = new Date(expiryDate);
  const diff = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  
  if (diff < 0) return { status: 'expired', daysUntilExpiry: diff };
  if (diff <= 3) return { status: 'soon', daysUntilExpiry: diff };
  return { status: 'fresh', daysUntilExpiry: diff };
}

/**
 * Get status color class
 */
export function getStatusColorClass(status: 'fresh' | 'soon' | 'expired'): string {
  switch (status) {
    case 'fresh':
      return 'border-green-400/50';
    case 'soon':
      return 'border-yellow-400/50';
    case 'expired':
      return 'border-red-400/50';
    default:
      return 'border-gray-300/50';
  }
}

/**
 * Get status gradient class
 */
export function getStatusGradientClass(status: 'fresh' | 'soon' | 'expired'): string {
  switch (status) {
    case 'fresh':
      return 'from-green-500/20 via-green-400/15 to-green-500/20';
    case 'soon':
      return 'from-yellow-500/20 via-yellow-400/15 to-yellow-500/20';
    case 'expired':
      return 'from-red-500/25 via-red-400/20 to-red-500/25';
    default:
      return 'from-gray-500/20 via-gray-400/15 to-gray-500/20';
  }
}

/**
 * Get status overlay class
 */
export function getStatusOverlayClass(status: 'fresh' | 'soon' | 'expired'): string {
  switch (status) {
    case 'fresh':
      return 'bg-gradient-to-br from-green-500/30 to-green-600/40';
    case 'soon':
      return 'bg-gradient-to-br from-yellow-500/30 to-yellow-600/40';
    case 'expired':
      return 'bg-gradient-to-br from-red-500/40 to-red-600/50';
    default:
      return 'bg-gradient-to-br from-gray-500/30 to-gray-600/40';
  }
}

/**
 * Get status text
 */
export function getStatusText(status: 'fresh' | 'soon' | 'expired'): string {
  switch (status) {
    case 'fresh':
      return 'Fresh 🟢';
    case 'soon':
      return 'Expiring Soon 🟡';
    case 'expired':
      return 'Expired 🔴';
    default:
      return 'Unknown';
  }
}

