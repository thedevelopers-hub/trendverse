import { ArticleFeaturedImage } from '../types/editorial';

/**
 * Registry of bespoke TRENDVERSE editorial featured images (>= 1600px wide, 16:9 aspect ratio)
 * generated cleanly for each evergreen explainer to eliminate shared /og-image.png duplication
 * and provide responsive WebP + PNG delivery with deterministic dimensions.
 */
function buildFeaturedImage(slug: string): ArticleFeaturedImage {
  return {
    png1600: `/images/articles/${slug}-1600.png`,
    webp1600: `/images/articles/${slug}-1600.webp`,
    webp800: `/images/articles/${slug}-800.webp`,
    width: 1600,
    height: 900,
  };
}

export const ARTICLE_FEATURED_IMAGES: Record<string, ArticleFeaturedImage> = {
  'how-modern-ai-inference-infrastructure-scales-globally': buildFeaturedImage(
    'how-modern-ai-inference-infrastructure-scales-globally'
  ),
  'understanding-global-maritime-chokepoints-and-supply-chains': buildFeaturedImage(
    'understanding-global-maritime-chokepoints-and-supply-chains'
  ),
  'how-central-banks-measure-core-inflation-and-purchasing-power': buildFeaturedImage(
    'how-central-banks-measure-core-inflation-and-purchasing-power'
  ),
  'why-deep-space-observatories-operate-in-the-infrared-spectrum': buildFeaturedImage(
    'why-deep-space-observatories-operate-in-the-infrared-spectrum'
  ),
  'how-adaptive-bitrate-streaming-delivers-4k-cinema-worldwide': buildFeaturedImage(
    'how-adaptive-bitrate-streaming-delivers-4k-cinema-worldwide'
  ),
  'principles-of-biophilic-daylighting-in-modern-civic-workspaces': buildFeaturedImage(
    'principles-of-biophilic-daylighting-in-modern-civic-workspaces'
  ),
  'engineering-zero-cls-digital-publications-for-global-mobile-readers': buildFeaturedImage(
    'engineering-zero-cls-digital-publications-for-global-mobile-readers'
  ),
  'understanding-real-yield-inflation-adjustment-and-compounding-horizons': buildFeaturedImage(
    'understanding-real-yield-inflation-adjustment-and-compounding-horizons'
  ),
};

export function getArticleFeaturedImage(slug: string): ArticleFeaturedImage | undefined {
  return ARTICLE_FEATURED_IMAGES[slug];
}
