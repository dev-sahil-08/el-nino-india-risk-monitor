import {cities, dashboard, enso, advisory, summerRain, lastSummer, weather as cityWeather} from './climate.js';
import {analyzeMonsoonWindow} from './monsoonWindow.js';
import {interpretMonsoonWindow} from './monsoonIntelligence.js';
import {renderForecastCharts as renderDailyForecastCharts} from './forecastCharts.js';
import {normalizeCityWeatherResults, renderIndiaWeatherMap} from './indiaWeatherMap.js';

const $ = id => document.getElementById(id);
const unit = (value, label) => Number.isFinite(value) ? `${value} ${label}` : 'Unavailable';
const line = (element, text, className = '') => {
  const paragraph = document.createElement('p');
  paragraph.textContent = text;
  if (className) paragraph.className = className;
  element.append(paragraph);
  return paragraph;
};

function weatherIcon(name) {
  const paths = {
    rain:['M12 3.25 6.1 10.4a7.3 7.3 0 1 0 11.8 0L12 3.25Z'],
    temperature:['M14 14.76V5a3 3 0 0 0-6 0v9.76a5 5 0 1 0 6 0Z', 'M11 12V6'],
  };
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', `ui-icon ui-icon--${name}`);
  svg.setAttribute('aria-hidden', 'true');
  for (const pathData of paths[name] || []) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', pathData);
    svg.append(path);
  }
  return svg;
}

function loadMapCityWeather() {
  const cityNames = Object.keys(cities);
  return Promise.allSettled(cityNames.map(cityWeather))
    .then(results => normalizeCityWeatherResults(cityNames, results));
}

function credit(element, data, name) {
  const link = document.createElement('a');
  link.href = data.source;
  link.textContent = name;
  link.className = 'source-link';
  const paragraph = line(element, `Retrieved ${new Date(data.retrievedAt).toLocaleString('en-IN')} · `, 'source-credit');
  paragraph.append(link);
}

function chart(element, rows) {
  element.replaceChildren();
  if (!rows.length) {
    line(element, 'No seasonal readings are available.');
    return;
  }
  const max = Math.max(1, ...rows.map(row => Math.abs(row.anomalyC)));
  for (const row of rows) {
    const item = document.createElement('div');
    item.className = 'history-reading';
    const label = line(item, `${row.season} ${row.year} · ${row.anomalyC.toFixed(2)} °C`, 'history-reading-label');
    label.setAttribute('aria-label', `${row.season} ${row.year}, ${row.anomalyC.toFixed(2)} degrees Celsius`);
    const bar = document.createElement('span');
    bar.className = row.anomalyC < 0 ? 'history-bar history-bar-cool' : 'history-bar history-bar-warm';
    bar.style.width = `${100 * Math.abs(row.anomalyC) / max}%`;
    bar.setAttribute('aria-hidden', 'true');
    item.append(bar);
    element.append(item);
  }
  line(element, 'Bar length shows how far the seasonal reading was from average; direction shows warmer or cooler.', 'history-help');
}

function forecastDate(date) {
  const parsed = new Date(`${date}T12:00:00`);
  return Number.isNaN(parsed.getTime()) ? date : parsed.toLocaleDateString('en-IN', {weekday:'short', day:'numeric', month:'short'});
}

function forecastLocalDate(timeZone = 'Asia/Kolkata') {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year:'numeric',
    month:'2-digit',
    day:'2-digit',
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function formatWindowDate(date) {
  const parsed = new Date(`${date}T12:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? date : parsed.toLocaleDateString('en-IN', {weekday:'short', day:'numeric', month:'short', timeZone:'UTC'});
}

function formatWindowShortDate(date) {
  const parsed = new Date(`${date}T12:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? date : parsed.toLocaleDateString('en-IN', {weekday:'short', day:'numeric', timeZone:'UTC'});
}

function windowValue(value, unit) {
  return Number.isFinite(value) ? `${value} ${unit}` : 'Unknown';
}

function windowCondition(day) {
  if (day.rainClass === 'unknown') return 'unknown';
  if (day.rainClass === 'between' || (day.rainClass === 'rain' && day.heatSignal)) return 'mixed';
  if (day.heatSignal) return 'heat';
  return day.rainClass;
}

function appendWindowParagraph(parent, text, className = '') {
  const paragraph = document.createElement('p');
  paragraph.textContent = text;
  if (className) paragraph.className = className;
  parent.append(paragraph);
  return paragraph;
}

function renderWindowDayDetail(result, date) {
  const detail = $('monsoon-window-detail');
  detail.replaceChildren();
  const day = result?.days.find(item => item.date === date);
  if (!day) {
    appendWindowParagraph(detail, 'Select an available forecast day to see its details.');
    return;
  }

  const heading = document.createElement('h3');
  heading.className = 'mw-detail-date';
  heading.textContent = formatWindowDate(day.date);
  const values = document.createElement('div');
  values.className = 'mw-values';
  for (const [label, value] of [['Daily high', windowValue(day.maxC, '°C')], ['Daily rainfall', windowValue(day.rainMm, 'mm')]]) {
    const item = document.createElement('p');
    const name = document.createElement('span');
    name.textContent = label;
    const reading = document.createElement('strong');
    reading.textContent = value;
    item.append(name, reading);
    values.append(item);
  }

  const signals = document.createElement('div');
  signals.className = 'mw-day-signals';
  if (day.rainClass === 'unknown') {
    appendWindowParagraph(signals, 'Rainfall is unknown; this day is not classified as rainy or dry.');
  } else if (day.rainClass === 'rain') {
    appendWindowParagraph(signals, 'Rain day: daily rainfall meets the project threshold of 2 mm.');
  } else if (day.rainClass === 'dry') {
    appendWindowParagraph(signals, 'Dry day: daily rainfall is at or below the project threshold of 1 mm.');
  } else {
    appendWindowParagraph(signals, 'Rainfall is between the project rain and dry thresholds.');
  }
  if (day.maxC === null) {
    appendWindowParagraph(signals, 'Heat signal is unknown because the daily high is unavailable.');
  } else if (day.heatSignal) {
    appendWindowParagraph(signals, 'Heat signal: daily maximum reaches 35 °C.');
  } else {
    appendWindowParagraph(signals, 'No heat signal at the 35 °C project threshold.');
  }
  const transition = result.transitions.find(item => item.date === day.date);
  if (transition) {
    appendWindowParagraph(signals, `Pattern change: ${transition.from} conditions shift to ${transition.to} conditions.`);
  }

  detail.append(heading, values, signals);
}

function renderMonsoonIntelligence(analysis) {
  const container = $('monsoon-window-meaning');
  container.replaceChildren();
  const interpretation = interpretMonsoonWindow(analysis);
  if (!interpretation.insights.length) {
    appendWindowParagraph(container, interpretation.summary, 'mw-intelligence-summary');
    return;
  }

  const list = document.createElement('div');
  list.className = 'mw-insights';
  for (const insight of interpretation.insights) {
    const item = document.createElement('article');
    item.className = `mw-insight mw-insight--${insight.type}`;
    const title = document.createElement('h4');
    title.textContent = insight.title;
    const description = document.createElement('p');
    description.textContent = insight.description;
    item.append(title, description);
    if (insight.evidence.length) {
      const evidence = document.createElement('ul');
      evidence.className = 'mw-insight-evidence';
      for (const day of insight.evidence) {
        const detail = document.createElement('li');
        detail.textContent = `${formatWindowDate(day.date)} · Rain ${day.rainMm} mm · High ${day.maxC} °C`;
        evidence.append(detail);
      }
      item.append(evidence);
    }
    list.append(item);
  }
  container.append(list);
}

function renderWindowPatterns(result) {
  const overview = $('monsoon-window-patterns');
  overview.replaceChildren();
  if (result.status !== 'available') {
    appendWindowParagraph(overview, 'Some forecast inputs are missing or unavailable. Available day values are shown above, but pattern summaries are withheld.', 'mw-incomplete');
    renderMonsoonIntelligence(result);
    return;
  }

  const groups = [
    {label:'Rain windows', periods:result.rainWindows, empty:'No rain window identified in the available forecast.', describe:period => `${period.length} day${period.length === 1 ? '' : 's'} · ${formatWindowDate(period.startDate)}${period.length > 1 ? ` – ${formatWindowDate(period.endDate)}` : ''}`},
    {label:'Dry stretches', periods:result.dryStretches, empty:'No two-day dry stretch identified in the available forecast.', describe:period => `${period.length} consecutive days · ${formatWindowDate(period.startDate)} – ${formatWindowDate(period.endDate)}`},
    {label:'Heat signals', periods:result.heatPeriods, empty:'No heat signal identified in the available forecast.', describe:period => `${period.length === 1 ? formatWindowDate(period.startDate) : `${formatWindowDate(period.startDate)} – ${formatWindowDate(period.endDate)}`} · daily high reaches ${period.maxC} °C`},
  ];

  for (const group of groups) {
    const section = document.createElement('section');
    section.className = 'mw-pattern-group';
    const title = document.createElement('h4');
    title.textContent = group.label;
    section.append(title);
    if (!group.periods.length) {
      appendWindowParagraph(section, group.empty);
    } else {
      const list = document.createElement('ul');
      for (const period of group.periods) {
        const item = document.createElement('li');
        item.textContent = group.describe(period);
        list.append(item);
      }
      section.append(list);
    }
    overview.append(section);
  }
  if (result.transitions.length) {
    const transitions = document.createElement('section');
    transitions.className = 'mw-pattern-group mw-transitions';
    const title = document.createElement('h4');
    title.textContent = 'Transitions';
    transitions.append(title);
    const list = document.createElement('ul');
    for (const transition of result.transitions) {
      const item = document.createElement('li');
      item.textContent = `${transition.from} → ${transition.to} · ${formatWindowDate(transition.date)}`;
      list.append(item);
    }
    transitions.append(list);
    overview.append(transitions);
  }

  renderMonsoonIntelligence(result);
}

function renderMonsoonWindow(weather, error = '', currentDate = forecastLocalDate(weather?.timezone || 'Asia/Kolkata')) {
  const status = $('monsoon-window-status');
  const city = $('monsoon-window-city');
  const timeline = $('monsoon-window-timeline');
  const result = analyzeMonsoonWindow(weather, currentDate);
  timeline.replaceChildren();
  timeline.style.setProperty('--mw-day-count', result.days.length || 1);

  if (result.status === 'unavailable' || (result.status === 'insufficient' && !result.days.length)) {
    status.textContent = error
      ? `Monsoon Window unavailable: ${error}`
      : `Monsoon Window unavailable: ${result.explanations[0]}`;
    city.textContent = weather?.city ? `${weather.city} · upcoming forecast` : 'Selected city · upcoming forecast';
    appendWindowParagraph(timeline, result.explanations[0], 'mw-empty');
    $('monsoon-window-detail').replaceChildren();
    appendWindowParagraph($('monsoon-window-detail'), 'Day details are unavailable without forecast data.');
    $('monsoon-window-patterns').replaceChildren();
    appendWindowParagraph($('monsoon-window-patterns'), 'No pattern overview is available.');
    renderMonsoonIntelligence(result);
    return;
  }

  city.textContent = `${result.city || 'Selected city'} · ${result.days.length} upcoming forecast day${result.days.length === 1 ? '' : 's'}`;
  status.textContent = result.status === 'available'
    ? `Forecast interpretation · ${result.days.length} upcoming day${result.days.length === 1 ? '' : 's'} available`
    : result.status === 'partial'
      ? 'Partial forecast data · known values shown; pattern summaries are withheld.'
      : 'Forecast values unavailable · upcoming dates are shown as unknown.';
  if (weather?.current?.stale) status.textContent += ' · Source current-condition timestamp is over a day old; forecast values may be stale.';

  for (const day of result.days) {
    const condition = windowCondition(day);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `mw-day mw-day--${condition}`;
    button.dataset.windowDay = day.date;
    button.setAttribute('aria-pressed', 'false');
    const dayLabel = document.createElement('span');
    dayLabel.className = 'mw-day-date';
    dayLabel.textContent = formatWindowShortDate(day.date);
    const conditionLabel = document.createElement('span');
    conditionLabel.className = 'mw-day-condition';
    conditionLabel.textContent = condition === 'unknown' ? 'Unknown' : condition[0].toUpperCase() + condition.slice(1);
    const rainValue = document.createElement('span');
    rainValue.className = 'mw-day-rain';
    rainValue.textContent = windowValue(day.rainMm, 'mm');
    const signals = document.createElement('span');
    signals.className = 'mw-day-flags';
    const flags = [];
    if (day.heatSignal) flags.push('Heat');
    if (day.rainClass === 'dry' && day.heatSignal) flags.push('Dry');
    if (day.rainClass === 'unknown' && day.maxC !== null) flags.push('Rain unknown');
    signals.textContent = flags.join(' · ') || '\u00a0';
    const transition = result.transitions.find(item => item.date === day.date);
    if (transition) {
      const marker = document.createElement('span');
      marker.className = 'mw-transition';
      marker.textContent = `${transition.from} → ${transition.to}`;
      button.append(dayLabel, conditionLabel, rainValue, signals, marker);
    } else {
      button.append(dayLabel, conditionLabel, rainValue, signals);
    }
    button.setAttribute('aria-label', `${formatWindowDate(day.date)}: ${conditionLabel.textContent}, rainfall ${windowValue(day.rainMm, 'millimetres')}, daily high ${windowValue(day.maxC, 'degrees Celsius')}${day.heatSignal ? ', heat signal' : ''}${transition ? `, transition from ${transition.from} to ${transition.to}` : ''}`);
    timeline.append(button);
  }

  const selectedDate = result.days[0].date;
  const firstButton = timeline.querySelector('[data-window-day]');
  firstButton.classList.add('is-selected');
  firstButton.setAttribute('aria-pressed', 'true');
  renderWindowDayDetail(result, selectedDate);
  renderWindowPatterns(result);
  timeline.dataset.selectedDate = selectedDate;
  timeline.dataset.analysisStatus = result.status;
}

function renderForecast(days, city, currentDate, error = '', stale = false) {
  const list = $('forecast-days');
  const status = $('forecast-status');
  const chartStatus = $('forecast-chart-status');
  const staleNotice = stale ? ' · Source current-condition timestamp is over a day old; forecast values may be stale.' : '';
  renderDailyForecastCharts({
    rainfall:$('forecast-rain-chart'),
    temperature:$('forecast-temperature-chart'),
    status:$('forecast-chart-status'),
  }, days, city, currentDate, error);
  list.replaceChildren();
  const upcoming = Array.isArray(days) ? days.filter(day => !currentDate || day.date >= currentDate) : [];
  if (!upcoming.length) {
    status.textContent = `Upcoming daily forecasts are not available for this location right now.${staleNotice}`;
    if (stale) chartStatus.textContent += staleNotice;
    return;
  }
  const rainValues = upcoming.map(day => day.rainMm).filter(Number.isFinite);
  const maxRain = Math.max(1, ...rainValues);
  status.textContent = `Forecast for ${city} · ${upcoming.length} upcoming day${upcoming.length === 1 ? '' : 's'}${staleNotice}`;
  if (stale) chartStatus.textContent += staleNotice;
  for (const day of upcoming) {
    const item = document.createElement('article');
    item.className = 'forecast-day';
    const date = document.createElement('p');
    date.className = 'forecast-date';
    date.textContent = day.date === currentDate ? `Today · ${forecastDate(day.date)}` : forecastDate(day.date);
    const tempLabel = document.createElement('span');
    tempLabel.className = 'forecast-label';
    tempLabel.append(weatherIcon('temperature'), document.createTextNode('Daily high'));
    const temperature = document.createElement('strong');
    temperature.className = 'forecast-temperature';
    temperature.textContent = unit(day.maxC, '°C');
    const rainHeading = document.createElement('div');
    rainHeading.className = 'rain-heading';
    const rainLabel = document.createElement('span');
    rainLabel.className = 'rain-label';
    rainLabel.append(weatherIcon('rain'), document.createTextNode('Rainfall'));
    const rainfall = document.createElement('strong');
    rainfall.textContent = unit(day.rainMm, 'mm');
    rainHeading.append(rainLabel, rainfall);
    const track = document.createElement('div');
    track.className = 'rain-track';
    track.setAttribute('aria-hidden', 'true');
    const bar = document.createElement('span');
    bar.className = 'rain-bar';
    bar.style.width = Number.isFinite(day.rainMm) ? `${Math.max(0, day.rainMm) / maxRain * 100}%` : '0%';
    track.append(bar);
    item.append(date, tempLabel, temperature, rainHeading, track);
    list.append(item);
  }
}

function renderAdvice(weather, error, currentDate = forecastLocalDate(weather?.timezone || 'Asia/Kolkata')) {
  const farmer = $('farmer-insights');
  const life = $('life-insights');
  farmer.replaceChildren();
  life.replaceChildren();
  const days = Array.isArray(weather?.days)
    ? weather.days.filter(day => !currentDate || day.date >= currentDate)
    : [];
  if (!weather || !days.length) {
    const message = error ? `Local forecast unavailable: ${error}` : 'Local forecast details are unavailable right now.';
    line(farmer, message);
    line(life, message);
    return;
  }

  if (weather.current?.stale) {
    const notice = 'The source current-condition timestamp is over a day old; these forecast summaries may be out of date.';
    line(farmer, notice, 'forecast-stale');
    line(life, notice, 'forecast-stale');
  }

  const rainData = days.filter(day => Number.isFinite(day.rainMm));
  const temperatureData = days.filter(day => Number.isFinite(day.maxC));
  const wetDays = rainData.filter(day => day.rainMm > 0);
  const heaviestRain = rainData.reduce((highest, day) => !highest || day.rainMm > highest.rainMm ? day : highest, null);
  const highestTemperature = temperatureData.reduce((highest, day) => !highest || day.maxC > highest.maxC ? day : highest, null);
  const rainSummary = rainData.length !== days.length
    ? 'Rainfall detail is unavailable for some forecast days.'
    : wetDays.length
      ? `Rain is forecast on ${wetDays.length} of the next ${days.length} days. The highest daily amount shown is ${unit(heaviestRain.rainMm, 'mm')} on ${forecastDate(heaviestRain.date)}.`
      : `No measurable rain appears in the ${days.length}-day forecast.`;
  const temperatureSummary = highestTemperature
    ? `${temperatureData.length === days.length ? 'The highest daily temperature' : 'The highest available daily temperature'} in this outlook is ${unit(highestTemperature.maxC, '°C')} on ${forecastDate(highestTemperature.date)}.${temperatureData.length < days.length ? ' Some forecast days have no temperature reading.' : ''}`
    : 'Daily high temperatures are unavailable.';
  line(farmer, rainSummary);
  line(farmer, temperatureSummary);
  if (heaviestRain && heaviestRain.rainMm >= 65) {
    line(farmer, `The daily rainfall estimate reaches the project's 65 mm screening threshold on ${forecastDate(heaviestRain.date)}; this is not a flood warning.`);
  }
  if (highestTemperature && highestTemperature.maxC >= 35) {
    line(farmer, 'The highest daily temperature reaches the project’s 35 °C heat-screening threshold, not an official warning.');
    line(life, 'The highest daily temperature reaches the project’s 35 °C heat-screening threshold, not an official warning.');
  }
  if (rainData.length || temperatureData.length) line(farmer, 'Keep an eye on updated local forecasts; amounts and timing can change.');
  line(life, temperatureSummary);
  line(life, rainSummary);
  if (heaviestRain && heaviestRain.rainMm >= 65) {
    line(life, `The largest daily rainfall estimate is ${unit(heaviestRain.rainMm, 'mm')}; this is a forecast amount, not a flood warning.`);
  }
}

function renderClimate({oni, officialAdvisory}) {
  const reading = $('climate-outlook-data');
  const alert = $('climate-alert');
  reading.replaceChildren();
  if (!oni) {
    line(reading, 'The latest Pacific climate reading is unavailable.');
  } else {
    const anomaly = oni.latest.anomalyC;
    const comparison = anomaly > 0 ? `${Math.abs(anomaly).toFixed(2)} °C warmer than average`
      : anomaly < 0 ? `${Math.abs(anomaly).toFixed(2)} °C cooler than average`
        : 'close to average';
    line(reading, `NOAA’s latest seasonal Pacific reading (${oni.latest.season} ${oni.latest.year}) was ${comparison}.`, 'climate-reading-title');
    line(reading, 'Changes in the Pacific can influence India’s monsoon, but they do not determine rainfall in any one place.', 'climate-reading-copy');
    if (oni.stale) line(reading, 'This reading may be out of date.', 'climate-stale');
    credit(reading, oni, 'NOAA climate record');
  }
  alert.replaceChildren();
  if (officialAdvisory) {
    line(alert, `Official NOAA advisory: ${officialAdvisory.status} · issued ${officialAdvisory.issued}.`);
    credit(alert, officialAdvisory, 'Read the NOAA discussion');
  } else {
    line(alert, 'The latest official NOAA climate advisory is unavailable.');
  }
  $('bulletin').textContent = officialAdvisory
    ? `${officialAdvisory.status} · issued ${officialAdvisory.issued}`
    : 'Official NOAA advisory unavailable.';
}

export function connect() {
  const city = $('city');
  const status = $('feed-status');
  let sequence = 0;
  let latestWindowWeather = null;
  const weatherMapElements = {
    markers:$('india-weather-map-markers'),
    cityList:$('weather-map-city-list'),
    status:$('weather-map-status'),
  };
  city.replaceChildren(...Object.keys(cities).map(name => new Option(name, name)));

  $('india-weather-map').addEventListener('click', event => {
    const marker = event.target.closest('[data-map-city]');
    const selectedCity = marker?.dataset.mapCity;
    if (!selectedCity || !Object.hasOwn(cities, selectedCity) || city.value === selectedCity) return;
    city.value = selectedCity;
    city.dispatchEvent(new Event('change', {bubbles:true}));
  });

  $('india-weather-map').addEventListener('keydown', event => {
    const marker = event.target.closest('g.weather-map-marker[data-map-city]');
    if (!marker || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    marker.dispatchEvent(new MouseEvent('click', {bubbles:true}));
  });

  $('monsoon-window-timeline').addEventListener('click', event => {
    const button = event.target.closest('button[data-window-day]');
    if (!button || !$('monsoon-window-timeline').contains(button) || !latestWindowWeather) return;
    $('monsoon-window-timeline').querySelectorAll('[data-window-day]').forEach(dayButton => {
      const selected = dayButton === button;
      dayButton.classList.toggle('is-selected', selected);
      dayButton.setAttribute('aria-pressed', String(selected));
    });
    renderWindowDayDetail(analyzeMonsoonWindow(
      latestWindowWeather,
      forecastLocalDate(latestWindowWeather.timezone || 'Asia/Kolkata'),
    ), button.dataset.windowDay);
  });

  async function show(request, targets, render) {
    try {
      const data = await request;
      if (sequence === activeSequence) render(data);
    } catch (error) {
      if (sequence === activeSequence) {
        const message = error instanceof Error ? error.message : 'Unexpected error while loading data.';
        targets.forEach(target => target.textContent = `${message} Use Refresh to retry.`);
      }
    }
  }
  let activeSequence = 0;

  async function refresh() {
    const currentSequence = ++sequence;
    activeSequence = currentSequence;
    const selected = city.value;
    latestWindowWeather = null;
    renderIndiaWeatherMap(weatherMapElements, null, selected, true);
    $('hero-city').textContent = selected;
    $('hero-temp').textContent = '—';
    $('hero-temp-unit').textContent = '';
    $('hero-condition').textContent = 'Getting current conditions…';
    $('hero-humidity').textContent = '—';
    $('hero-wind').textContent = '—';
    $('hero-rain').textContent = '—';
    $('asof').textContent = 'Local estimate · loading update time';
    $('forecast-status').textContent = 'Loading daily forecast…';
    $('forecast-chart-status').textContent = 'Loading daily forecast charts…';
    $('forecast-rain-chart').textContent = 'Loading rainfall chart…';
    $('forecast-temperature-chart').textContent = 'Loading temperature chart…';
    $('monsoon-window-status').textContent = `Loading ${selected} forecast…`;
    $('monsoon-window-city').textContent = `${selected} · upcoming forecast`;
    $('monsoon-window-timeline').replaceChildren();
    appendWindowParagraph($('monsoon-window-timeline'), 'Reading the selected city forecast…', 'mw-empty');
    $('monsoon-window-detail').replaceChildren();
    appendWindowParagraph($('monsoon-window-detail'), 'Forecast day details will appear here.');
    $('monsoon-window-patterns').replaceChildren();
    appendWindowParagraph($('monsoon-window-patterns'), 'Analyzing available forecast days…');
    $('monsoon-window-meaning').replaceChildren();
    appendWindowParagraph($('monsoon-window-meaning'), 'Reading the forecast pattern…');
    $('risk-summary').textContent = 'First-day screening will appear when forecast data is available.';
    $('forecast-days').replaceChildren();
    $('farmer-insights').replaceChildren(line(document.createElement('div'), 'Reading the latest forecast…'));
    $('life-insights').replaceChildren(line(document.createElement('div'), 'Reading the latest forecast…'));
    status.textContent = 'Getting the latest local forecast…';
    $('climate-outlook-data').textContent = 'Loading the latest Pacific climate update…';
    $('climate-alert').textContent = 'Checking the latest official climate advisory…';
    $('historical-analysis-data').textContent = 'Loading seasonal history…';
    $('el-nino-tracker-data').textContent = 'Loading seasonal readings…';
    $('archive').textContent = 'Loading historical rainfall…';

    await Promise.all([
      show(dashboard(selected), [status, $('hero-condition'), $('forecast-status'), $('forecast-chart-status'), $('forecast-rain-chart'), $('forecast-temperature-chart'), $('farmer-insights'), $('life-insights'), $('risk-summary'), $('monsoon-window-status'), $('monsoon-window-timeline'), $('monsoon-window-detail'), $('monsoon-window-patterns'), $('monsoon-window-meaning')], data => {
        const weather = data.weather;
        if (!weather) {
          const error = data.errors.weather || 'Weather data could not be retrieved.';
          status.textContent = `Local weather unavailable · ${error}`;
          $('risk-summary').textContent = 'First-day screening unavailable because the city forecast is unavailable.';
          $('hero-condition').textContent = 'Current conditions unavailable';
          $('asof').textContent = 'No local estimate is available right now.';
          renderForecast(null, selected, null, error);
          renderAdvice(null, error);
          renderMonsoonWindow(null, error);
          return;
        }
        latestWindowWeather = weather;
        status.textContent = weather.current.stale
          ? 'Weather data loaded · current-condition timestamp is over a day old; forecast values may be stale'
          : 'Latest local forecast loaded';
        $('hero-temp').textContent = Number.isFinite(weather.current.tempC) ? weather.current.tempC.toFixed(1) : 'Unavailable';
        $('hero-temp-unit').textContent = Number.isFinite(weather.current.tempC) ? '°C' : '';
        const intervalMinutes = Number.isFinite(weather.current.intervalSeconds)
          ? Math.round(weather.current.intervalSeconds / 60)
          : null;
        $('hero-condition').textContent = Number.isFinite(weather.current.precipMm) && intervalMinutes
          ? `${weather.current.precipMm > 0 ? `${weather.current.precipMm} mm precipitation` : 'No precipitation'} in the last ${intervalMinutes} min · model estimate`
          : 'Current model estimate';
        $('hero-humidity').textContent = unit(weather.current.humidityPct, '%');
        $('hero-wind').textContent = unit(weather.current.windKmh, 'km/h');
        $('hero-rain-label').textContent = intervalMinutes ? `Rain in last ${intervalMinutes} min` : 'Recent rain';
        $('hero-rain').textContent = Number.isFinite(weather.current.precipMm)
          ? `${weather.current.precipMm} mm`
          : 'Unavailable';
        $('asof').textContent = `Open-Meteo estimate · ${weather.current.time.replace('T', ' ')} IST${weather.current.stale ? ' · update may be old' : ''}`;
        const currentDate = forecastLocalDate(weather.timezone || 'Asia/Kolkata');
        renderForecast(weather.days, weather.city, currentDate, '', weather.current.stale);
        renderAdvice(weather, '', currentDate);
        renderMonsoonWindow(weather, '', currentDate);
        const firstRisk = data.risk;
        $('risk-summary').textContent = weather.current.stale
          ? 'First-day screening unavailable because current-condition data are more than a day old.'
          : firstRisk?.date && firstRisk.date >= currentDate
          ? `First-day project screen: heat ${firstRisk.heat.toLowerCase()} · rainfall ${firstRisk.rain.toLowerCase()}. These screening heuristics are not official warnings or flood-risk predictions.`
          : 'First-day screening is unavailable because the first daily input is not an upcoming forecast day.';
      }),
      show(loadMapCityWeather(), [weatherMapElements.status], rows => renderIndiaWeatherMap(weatherMapElements, rows, selected)),
      show(Promise.all([
        enso().catch(() => null),
        advisory().catch(() => null),
      ]).then(([oni, officialAdvisory]) => ({oni, officialAdvisory})), [$('climate-outlook-data'), $('climate-alert')], renderClimate),
      show(enso().then(data => ({...data, comparison:data.history.filter(row => row.season === data.latest.season).slice(-10)})), [$('historical-analysis-data')], data => {
        chart($('historical-analysis-data'), data.comparison);
        credit($('historical-analysis-data'), data, 'NOAA CPC seasonal archive');
      }),
      show(loadSummers(selected), [$('archive')], rows => renderSummers(selected, rows)),
    ]);
  }

  $('refresh').onclick = refresh;
  city.onchange = refresh;
  refresh();
}

function loadSummers(city) {
  const year = lastSummer();
  return Promise.allSettled([summerRain(city, year - 1), summerRain(city, year)]);
}

function renderSummers(city, rows) {
  const element = $('archive');
  element.replaceChildren();
  line(element, `${city}: June 1 to September 30`, 'history-intro');
  line(element, 'Historical reanalysis is a model reconstruction, not station observations. Each total requires all 122 daily estimates.', 'history-help');
  rows.forEach((result, index) => {
    if (result.status === 'rejected') {
      line(element, `${lastSummer() - 1 + index}: ${result.reason.message}`, 'history-error');
      return;
    }
    line(element, `${result.value.year}: ${unit(result.value.totalMm, 'mm')}`, 'history-total');
    credit(element, result.value, 'Open-Meteo · ERA5');
  });
  if (rows.every(result => result.status === 'fulfilled')) {
    const [older, newer] = rows.map(result => result.value);
    const delta = Math.round((newer.totalMm - older.totalMm) * 10) / 10;
    line(element, `${newer.year} had ${Math.abs(delta)} mm ${delta < 0 ? 'less' : 'more'} precipitation than ${older.year}. This compares two seasons, not a climate normal or an effect attributed to El Niño.`, 'history-help');
  }
}
