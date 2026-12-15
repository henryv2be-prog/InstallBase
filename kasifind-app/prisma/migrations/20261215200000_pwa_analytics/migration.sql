-- PWA install and standalone session analytics (product-only, client-emitted)
ALTER TYPE "KfAnalyticsEventType" ADD VALUE IF NOT EXISTS 'PWA_INSTALL_CONFIRMED';
ALTER TYPE "KfAnalyticsEventType" ADD VALUE IF NOT EXISTS 'PWA_STANDALONE_SESSION';