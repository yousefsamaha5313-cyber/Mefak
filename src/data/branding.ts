/**
 * Centralized official MEFAK branding & asset source.
 * Replace the files referenced here to rebrand the entire web app, PWA,
 * in-game phone/apps, HUD, and 3D workshop signage from one place.
 */
export const MEFAK_BRAND = {
  /** Single official high-resolution MEFAK logo (1:1 square, original colors & proportions). */
  logoUrl: '/assets/aistudio/file_0000000060949210af4ce66e05fdd42b_43078105.png',
  /** Optimized PWA / Android / Web icon outputs generated from the exact official logo. */
  icon192: '/pwa-192x192.png',
  icon512: '/pwa-512x512.png',
  iconMaskable512: '/pwa-maskable-512x512.png',
  appleTouchIcon: '/apple-touch-icon.png',
  favicon: '/favicon.ico',
  socialPreviewWide: '/screenshot-wide.png',
  socialPreviewMobile: '/screenshot-mobile.png',
  nameAr: 'مِفَك',
  nameEn: 'MEFAK',
  fullTitleAr: 'مِفَك — محاكي الحياة وتصليح الإلكترونيات',
  fullTitleEn: 'MEFAK — Egyptian Life & Repair Simulator',
  taglineAr: 'الإصدار الرسمي · مدينة الإسماعيلية ثلاثية الأبعاد',
  taglineEn: 'Official Edition · 3D Ismailia Life & Repair',
  version: '2.0',
} as const;
