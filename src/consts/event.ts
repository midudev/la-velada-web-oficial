export const EVENT_TIME_ZONE = 'Europe/Madrid'
export const EVENT_DATE_DAY = '2026-07-25'
export const EVENT_DATE_TIME = '2026-07-25T19:00:00+02:00'
export const EVENT_DATE = new Date(EVENT_DATE_TIME)
export const EVENT_ISO = EVENT_DATE.toISOString()
export const EVENT_DURATION_HOURS = 5
export const EVENT_END_ISO = new Date(
  EVENT_DATE.getTime() + EVENT_DURATION_HOURS * 60 * 60 * 1000,
).toISOString()
export const EVENT_HOUR = '19:00'
export const EVENT_DISPLAY_TIME = `${EVENT_HOUR}H (españa peninsular)`
export const EVENT_DISPLAY_TIME_SHORT = `${EVENT_HOUR}H CEST`

/**
 * Representación completa del evento principal para referencias JSON-LD
 * (`superEvent`, `about`, `performerIn`). Google exige `startDate` y
 * `location` en cualquier nodo con `@type: "SportsEvent"`; sin ellos los
 * marca como eventos no válidos en Search Console.
 */
export const MAIN_EVENT_JSON_LD = {
  '@type': 'SportsEvent',
  '@id': 'https://www.infolavelada.com/#event',
  name: 'La Velada del Año VI',
  url: 'https://www.infolavelada.com/',
  sport: 'Boxing',
  startDate: EVENT_ISO,
  endDate: EVENT_END_ISO,
  eventStatus: 'https://schema.org/EventCompleted',
  eventAttendanceMode: 'https://schema.org/MixedEventAttendanceMode',
  location: [
    {
      '@type': 'Place',
      name: 'Estadio La Cartuja',
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Sevilla',
        addressRegion: 'Andalucía',
        addressCountry: 'ES',
      },
    },
    {
      '@type': 'VirtualLocation',
      url: 'https://www.twitch.tv/ibai',
    },
  ],
  organizer: {
    '@type': 'Person',
    name: 'Ibai Llanos',
    url: 'https://www.twitch.tv/ibai',
  },
} as const
