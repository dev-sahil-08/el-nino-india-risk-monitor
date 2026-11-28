import {cities} from './climate.js';

export const INDIA_OUTLINE_PATH = 'M394.3,113.6L395.2,118.5L390.7,120.9L391.7,128.9L382.5,126.6L365.6,135.5L366.0,143.0L358.8,153.9L358.2,160.2L352.4,170.9L342.2,168.0L341.7,181.4L338.8,185.9L340.2,191.4L333.7,194.5L326.9,173.8L323.3,173.9L321.2,182.2L314.1,175.5L318.1,168.1L323.9,167.3L329.9,156.3L322.4,154.1L310.3,154.3L298.0,152.5L296.8,143.5L290.6,142.8L280.3,137.2L275.7,146.0L285.1,152.9L277.0,157.7L274.1,162.5L282.1,166.0L279.9,173.8L284.4,183.6L286.4,194.3L284.6,199.0L275.7,198.9L259.7,201.6L260.4,211.3L253.5,219.0L234.8,227.8L220.2,243.1L210.5,251.3L197.5,259.8L197.5,265.8L191.0,269.0L179.3,273.6L173.2,274.3L169.3,284.2L172.0,301.1L172.7,311.9L167.2,324.3L167.2,346.4L160.4,347.0L154.5,356.9L158.5,361.2L146.6,364.9L142.2,373.7L137.0,377.4L124.7,365.3L118.7,347.1L113.7,334.0L109.1,327.8L102.2,315.4L99.0,299.1L96.8,291.0L84.9,273.1L79.6,247.9L75.7,231.3L75.7,215.5L73.2,203.4L54.3,211.2L45.1,209.6L28.1,193.8L34.4,189.1L30.5,184.0L15.3,173.0L24.0,164.3L52.6,164.4L50.0,153.2L42.7,146.6L41.2,136.6L32.7,130.8L47.0,117.1L62.1,118.1L75.7,104.5L83.9,91.3L96.5,78.3L96.3,69.0L107.4,61.5L96.9,55.1L92.4,46.3L87.7,34.9L94.1,29.3L113.8,32.4L128.3,30.5L140.9,19.6L154.9,34.8L153.5,45.4L158.7,52.1L158.3,58.7L149.0,57.0L152.6,71.3L165.4,79.5L183.4,88.6L175.2,94.5L170.1,106.7L182.7,111.6L195.0,118.0L212.0,125.3L229.8,126.9L237.3,133.6L247.3,134.8L263.0,137.8L273.8,137.6L275.3,132.5L273.6,124.2L274.6,118.6L282.5,115.9L283.6,126.1L283.9,128.7L295.7,133.6L303.9,131.6L314.8,132.5L325.4,132.1L326.3,124.1L321.1,120.0L331.5,118.3L343.4,108.7L358.4,100.4L369.3,103.6L378.5,98.1L384.6,106.2L380.2,111.7L394.3,113.6Z';

const MAP_LEFT = 67;
const MAP_NORTH = 37;
const MAP_SCALE = 13;
const LABEL_OFFSETS = {
  Nagpur:[10,-22],
  Mumbai:[-48,-22],
  Pune:[10,10],
  Delhi:[-48,-22],
  Chennai:[10,-22],
  Bengaluru:[-48,8],
  Kolkata:[10,8],
  Guwahati:[10,-22],
  Jaipur:[10,10],
};
const TEMP_STOPS = [
  {value:15, color:[99,151,166]},
  {value:25, color:[185,166,124]},
  {value:35, color:[190,134,91]},
];
const SVG_NS = 'http://www.w3.org/2000/svg';

export function projectCityCoordinate(city) {
  if (!Object.hasOwn(cities, city)) return null;
  const coordinate = cities[city];
  return {
    x:(coordinate[1] - MAP_LEFT) * MAP_SCALE,
    y:(MAP_NORTH - coordinate[0]) * MAP_SCALE,
  };
}

export function normalizeCityWeatherResults(cityNames, results) {
  return cityNames.map((city, index) => {
    const result = results[index];
    if (result?.status === 'fulfilled'
      && result.value?.city === city
      && result.value.current
      && typeof result.value.current === 'object') {
      return {city, weather:result.value, error:''};
    }
    const reason = result?.status === 'rejected' ? result.reason : null;
    return {
      city,
      weather:null,
      error:reason instanceof Error ? reason.message : reason ? String(reason) : 'Weather data did not match this city.',
    };
  });
}

function svgNode(name, attributes = {}, text = '') {
  const node = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (text) node.textContent = text;
  return node;
}

function temperatureLabel(current) {
  return Number.isFinite(current?.tempC) ? `${current.tempC.toFixed(1)}°` : '—';
}

function rainfallLabel(current) {
  if (!Number.isFinite(current?.precipMm)) return 'Recent precipitation unavailable';
  const intervalMinutes = Number.isFinite(current.intervalSeconds) && current.intervalSeconds > 0
    ? Math.round(current.intervalSeconds / 60)
    : null;
  const period = intervalMinutes ? `last ${intervalMinutes} min` : 'interval unavailable';
  return `Recent precipitation · ${period} · ${current.precipMm} mm`;
}

export function currentWeatherStatus(current) {
  const precipitation = rainfallLabel(current);
  return current?.stale
    ? `Stale current reading (over 24 hours old) · ${precipitation}`
    : precipitation;
}

function temperatureColor(value) {
  if (!Number.isFinite(value)) return '#a2aaa1';
  const clamped = Math.max(TEMP_STOPS[0].value, Math.min(TEMP_STOPS.at(-1).value, value));
  const upperIndex = TEMP_STOPS.findIndex(stop => stop.value >= clamped);
  const upper = TEMP_STOPS[Math.max(1, upperIndex)];
  const lower = TEMP_STOPS[Math.max(0, upperIndex - 1)];
  const ratio = (clamped - lower.value) / (upper.value - lower.value);
  const color = lower.color.map((channel, index) => Math.round(channel + (upper.color[index] - channel) * ratio));
  return `rgb(${color.join(', ')})`;
}

function mapCityStatus(row, loading) {
  if (loading) return 'Loading current conditions…';
  if (!row.weather) return `Unavailable · ${row.error}`;
  return currentWeatherStatus(row.weather.current);
}

function createCityButton(row, selectedCity, loading) {
  const current = row.weather?.current;
  const readingStatus = mapCityStatus(row, loading).replace(/[.!?]+$/, '');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `weather-map-city${row.city === selectedCity ? ' is-selected' : ''}`;
  button.dataset.mapCity = row.city;
  button.setAttribute('aria-pressed', String(row.city === selectedCity));
  button.setAttribute('aria-label', `${row.city}: ${Number.isFinite(current?.tempC) ? `${current.tempC} degrees Celsius` : 'temperature unavailable'}; ${readingStatus}. Select city.`);

  const heading = document.createElement('span');
  heading.className = 'weather-map-city-heading';
  const name = document.createElement('strong');
  name.textContent = row.city;
  const temperature = document.createElement('strong');
  temperature.className = 'weather-map-city-temperature';
  temperature.textContent = loading ? '…' : temperatureLabel(current).replace('°', ' °C');
  heading.append(name, temperature);

  const status = document.createElement('span');
  status.className = `weather-map-city-rain${row.weather ? '' : ' is-unavailable'}`;
  status.textContent = mapCityStatus(row, loading);
  button.append(heading, status);
  return button;
}

function createCityMarker(row, selectedCity, loading) {
  const city = row.city;
  const point = projectCityCoordinate(city);
  const current = row.weather?.current;
  const marker = svgNode('g', {
    class:`weather-map-marker${city === selectedCity ? ' is-selected' : ''}`,
    role:'button',
    tabindex:'0',
    'data-map-city':city,
    'aria-pressed':String(city === selectedCity),
    'aria-label':`${city}: ${Number.isFinite(current?.tempC) ? `${current.tempC} °C` : 'temperature unavailable'}; ${loading ? 'weather loading' : currentWeatherStatus(current)}. Select city.`,
  });
  marker.append(svgNode('title', {}, `${city} · ${Number.isFinite(current?.tempC) ? `${current.tempC.toFixed(1)} °C` : 'Temperature unavailable'} · ${loading ? 'Weather loading' : currentWeatherStatus(current)}`));
  marker.append(svgNode('circle', {
    cx:point.x,
    cy:point.y,
    r:city === selectedCity ? 8 : 6,
    fill:temperatureColor(current?.tempC),
    class:'weather-map-marker-dot',
  }));
  const [offsetX, offsetY] = LABEL_OFFSETS[city] || [10,-20];
  const label = loading ? '…' : `${temperatureLabel(current)}${current?.stale ? '*' : ''}`;
  const labelX = point.x + offsetX;
  const labelY = point.y + offsetY;
  marker.append(
    svgNode('rect', {x:labelX, y:labelY, width:42, height:18, rx:5, class:'weather-map-marker-label'}),
    svgNode('text', {x:labelX + 21, y:labelY + 12.5, class:'weather-map-marker-temperature', 'text-anchor':'middle'}, label),
  );
  return marker;
}

export function renderIndiaWeatherMap(elements, rows, selectedCity, loading = false) {
  const cityNames = Object.keys(cities);
  const entries = loading
    ? cityNames.map(city => ({city, weather:null, error:'', loading:true}))
    : rows || cityNames.map(city => ({city, weather:null, error:'Weather data is unavailable.'}));

  elements.markers.replaceChildren(...entries.map(row => createCityMarker(row, selectedCity, loading)));
  elements.cityList.replaceChildren(...entries.map(row => createCityButton(row, selectedCity, loading)));

  const availableCount = entries.filter(row => row.weather).length;
  const staleCount = entries.filter(row => row.weather?.current?.stale).length;
  if (loading) {
    elements.status.textContent = `Loading current weather for ${cityNames.length} supported cities…`;
  } else if (!availableCount) {
    elements.status.textContent = 'Weather is unavailable for all supported cities. Use Refresh to try again.';
  } else {
    const availability = availableCount < cityNames.length
      ? `Weather available for ${availableCount} of ${cityNames.length} cities. Unavailable readings are marked; use Refresh to try again.`
      : `Current modelled weather · ${availableCount} supported city points`;
    const stale = staleCount
      ? ` · ${staleCount} current reading${staleCount === 1 ? '' : 's'} over 24 hours old marked stale`
      : '';
    elements.status.textContent = `${availability}${stale} · selected: ${selectedCity}.`;
  }
}
