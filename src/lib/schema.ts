import { business, hours } from './site';
import { cap } from './hours';

/**
 * Search-engine data for the official launch. Base.astro only prints this when
 * INDEXABLE is true, so the preview never claims to be the official site.
 */
export function restaurantSchema(siteUrl: string, image: string) {
  return {
    '@context': 'https://schema.org',
    '@type': ['Restaurant', 'ConvenienceStore'],
    name: business.name,
    url: siteUrl,
    image,
    telephone: business.phone.tel,
    servesCuisine: 'American',
    hasMenu: `${siteUrl}menu/`,
    address: {
      '@type': 'PostalAddress',
      streetAddress: business.address.street,
      addressLocality: business.address.city,
      addressRegion: business.address.stateCode,
      postalCode: business.address.zip,
      addressCountry: 'US',
    },
    geo: { '@type': 'GeoCoordinates', latitude: business.geo.lat, longitude: business.geo.lng },
    sameAs: [business.links.facebook],
    openingHoursSpecification: hours.confirmed
      ? Object.entries(hours.week)
          .filter(([, h]) => h)
          .map(([day, h]) => ({
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: cap(day),
            opens: h!.open,
            closes: h!.close,
          }))
      : undefined,
  };
}
