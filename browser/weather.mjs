// The weather card's rules, as plain data and pure functions. The owner's browser asks Open-Meteo
// directly, and only after the owner has agreed to that. Nothing here goes to a model unless the
// owner ticks the card's own sharing box; `weatherGuidance` is then the whole of what is told.
// Open-Meteo's free service is for non-commercial use, needs no key, and asks for a visible credit.
import { containsCredential } from './connections.mjs';

export const weatherSource = {
  name: 'Open-Meteo',
  places: 'https://geocoding-api.open-meteo.com/v1/search',
  forecast: 'https://api.open-meteo.com/v1/forecast',
  credit: 'https://open-meteo.com/',
  terms: 'https://open-meteo.com/en/terms',
};
export const weatherUnits = ['celsius', 'fahrenheit'];

const line = (value, max) =>
  typeof value === 'string' &&
  value.length >= 1 &&
  value.length <= max &&
  !/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/.test(value);
const number = (value, low, high) =>
  typeof value === 'number' && Number.isFinite(value) && value >= low && value <= high;

// What the owner typed, tidied. Throws with a plain reason when it cannot be looked up.
export function placeQuery(text) {
  const clean = String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  if (clean.length < 2 || clean.length > 80 || !line(clean, 80))
    throw new Error('Type a town or city, 2 to 80 characters.');
  if (containsCredential(clean)) throw new Error('That looks like a credential, not a place.');
  return clean;
}

export function placesURL(query) {
  const url = new URL(weatherSource.places);
  url.search = new URLSearchParams({ name: placeQuery(query), count: '5', language: 'en', format: 'json' });
  return url.href;
}

// A place is kept to two decimal places, about a kilometre: enough for weather and no more exact.
const round = (value) => Math.round(value * 100) / 100;
export function validPlace(place) {
  return (
    !!place &&
    typeof place === 'object' &&
    !Array.isArray(place) &&
    Object.keys(place).sort().join(',') === 'country,latitude,longitude,name,region' &&
    line(place.name, 80) &&
    (place.region === '' || line(place.region, 80)) &&
    (place.country === '' || line(place.country, 80)) &&
    number(place.latitude, -90, 90) &&
    number(place.longitude, -180, 180) &&
    round(place.latitude) === place.latitude &&
    round(place.longitude) === place.longitude
  );
}

// The places a lookup offered, at most five. Anything malformed is left out; nothing is repaired.
export function readPlaces(answer) {
  const rows = answer && typeof answer === 'object' && Array.isArray(answer.results) ? answer.results : [];
  const places = [];
  for (const row of rows.slice(0, 20)) {
    if (!row || typeof row !== 'object') continue;
    if (!number(row.latitude, -90, 90) || !number(row.longitude, -180, 180)) continue;
    const place = {
      name: row.name,
      region: typeof row.admin1 === 'string' ? row.admin1 : '',
      country: typeof row.country === 'string' ? row.country : '',
      latitude: round(row.latitude),
      longitude: round(row.longitude),
    };
    if (validPlace(place) && places.length < 5) places.push(place);
  }
  return places;
}

export const placeLabel = (place) => [place.name, place.region, place.country].filter(Boolean).join(', ');

export function forecastURL(place, unit) {
  if (!validPlace(place) || !weatherUnits.includes(unit)) throw new Error('Choose a place first.');
  const url = new URL(weatherSource.forecast);
  url.search = new URLSearchParams({
    latitude: String(place.latitude),
    longitude: String(place.longitude),
    current: 'temperature_2m,weather_code,wind_speed_10m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    forecast_days: '3',
    timezone: 'auto',
    temperature_unit: unit,
    wind_speed_unit: unit === 'fahrenheit' ? 'mph' : 'kmh',
  });
  return url.href;
}

// The standard weather codes, in plain words.
const conditions = new Map([
  [0, 'Clear'],
  [1, 'Mostly clear'],
  [2, 'Partly cloudy'],
  [3, 'Overcast'],
  [45, 'Fog'],
  [48, 'Freezing fog'],
  [51, 'Light drizzle'],
  [53, 'Drizzle'],
  [55, 'Heavy drizzle'],
  [56, 'Light freezing drizzle'],
  [57, 'Freezing drizzle'],
  [61, 'Light rain'],
  [63, 'Rain'],
  [65, 'Heavy rain'],
  [66, 'Light freezing rain'],
  [67, 'Freezing rain'],
  [71, 'Light snow'],
  [73, 'Snow'],
  [75, 'Heavy snow'],
  [77, 'Snow grains'],
  [80, 'Light showers'],
  [81, 'Showers'],
  [82, 'Heavy showers'],
  [85, 'Light snow showers'],
  [86, 'Snow showers'],
  [95, 'Thunderstorm'],
  [96, 'Thunderstorm with hail'],
  [99, 'Thunderstorm with heavy hail'],
]);
export const describeWeather = (code) => conditions.get(code) ?? 'Conditions not named';

// A forecast answer, checked. Throws if any part is missing or outside what weather can be.
export function readForecast(answer, unit) {
  const fail = () => {
    throw new Error('The weather answer could not be read.');
  };
  if (!weatherUnits.includes(unit)) fail();
  const [coldest, hottest, windiest] = unit === 'fahrenheit' ? [-150, 150, 300] : [-100, 70, 500];
  const now = answer?.current,
    daily = answer?.daily;
  if (!now || typeof now !== 'object' || !daily || typeof daily !== 'object') fail();
  const code = (value) => Number.isInteger(value) && value >= 0 && value <= 99;
  if (
    !number(now.temperature_2m, coldest, hottest) ||
    !code(now.weather_code) ||
    !number(now.wind_speed_10m, 0, windiest)
  )
    fail();
  const lists = [
    daily.time,
    daily.weather_code,
    daily.temperature_2m_max,
    daily.temperature_2m_min,
    daily.precipitation_probability_max,
  ];
  if (!lists.every((list) => Array.isArray(list) && list.length === lists[0].length) || lists[0].length < 1)
    fail();
  const days = [];
  for (let i = 0; i < Math.min(3, lists[0].length); i++) {
    const [date, sky, high, low, rain] = lists.map((list) => list[i]);
    if (
      typeof date !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !code(sky) ||
      !number(high, coldest, hottest) ||
      !number(low, coldest, hottest) ||
      !(rain === null || number(rain, 0, 100))
    )
      fail();
    days.push({
      date,
      code: sky,
      high: Math.round(high),
      low: Math.round(low),
      rain: rain === null ? null : Math.round(rain),
    });
  }
  return {
    now: {
      temperature: Math.round(now.temperature_2m),
      code: now.weather_code,
      wind: Math.round(now.wind_speed_10m),
    },
    days,
  };
}

// What is kept on this browser once the owner has chosen a place: the place and the unit, nothing else.
export function validSavedWeather(value) {
  return (
    !!value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).sort().join(',') === 'place,unit' &&
    validPlace(value.place) &&
    weatherUnits.includes(value.unit)
  );
}

export const weatherConsent = [
  'Weather comes from Open-Meteo, a public weather service in Switzerland. PEA does not run it.',
  'Your browser will contact it directly: once to look up the place you type, and then for the forecast each time you open PEA or press Refresh. It sees your network address, the place name you type and the place’s position to about a kilometre. Its terms say its logs are kept for 90 days.',
  'Nothing else is sent: no account, no chat, no key. The weather is shown to you only. It is given to your model only if you tick the box for that on the card, which is off until you do.',
  'Open-Meteo’s free service is for personal, non-commercial use. If you run PEA for a business, do not turn this on without their paid plan.',
  'The place and unit are saved on this browser, in plain form, until you turn weather off.',
].join('\n\n');

// Whether the card's town is the one the owner named as PEA's home, going by the owner's own words:
// the town's name appears in them as whole words ("Santa Barbara, California" names Santa Barbara).
const words = (text) =>
  String(text ?? '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
export function isHomePlace(place, home) {
  const name = words(place?.name),
    said = words(home);
  return name.length >= 2 && said.length <= 600 && ` ${said} `.includes(` ${name} `);
}

// A forecast older than this is not told to a model; the card refreshes long before.
export const weatherShareAge = 3 * 60 * 60 * 1000;
// What the model is told when the owner shares the card: the place, the figures on the card and
// when they were read, and whether this is the town PEA calls home. '' when there is nothing fresh.
export function weatherGuidance({ place, unit, forecast, fetchedAt, home = '', now = Date.now() }) {
  if (!validPlace(place) || !weatherUnits.includes(unit) || !forecast?.now || !Array.isArray(forecast.days))
    return '';
  const age = now - fetchedAt;
  if (!Number.isFinite(age) || age < -60000 || age > weatherShareAge) return '';
  const deg = unit === 'fahrenheit' ? '°F' : '°C',
    speed = unit === 'fahrenheit' ? 'mph' : 'km/h',
    minutes = Math.max(0, Math.round(age / 60000)),
    read = minutes < 2 ? 'just now' : minutes < 90 ? `${minutes} minutes ago` : `about ${Math.round(minutes / 60)} hours ago`,
    days = forecast.days
      .slice(0, 3)
      .map(
        (day, i) =>
          `${i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : 'The day after'} (${day.date}): ${describeWeather(day.code)}, high ${day.high}${deg}, low ${day.low}${deg}` +
          (day.rain === null ? '' : `, ${day.rain}% chance of rain`),
      )
      .join('\n'),
    atHome = isHomePlace(place, home);
  return (
    `WEATHER (the owner chose to share the Weather card on Today with you; figures from Open-Meteo, read ${read}) for ${placeLabel(place)}:\n` +
    `Now: ${forecast.now.temperature}${deg}, ${describeWeather(forecast.now.code)}, wind ${forecast.now.wind} ${speed}\n${days}\n` +
    (atHome
      ? 'This is the town the owner chose as your home. When the weather comes up or the owner asks, speak of it as the weather where you are, in your own voice and briefly; do not recite it unasked, and do not bring it into every reply.'
      : 'This is the place the owner chose for the card. It is not where you are; say what it is like there when asked.') +
    ' State only these figures: no others, no warnings or alerts, and no news or events. If asked for more than is here, say this is all the card holds. You are an AI and this is a forecast you were given, which you say plainly if asked how you know.'
  );
}
