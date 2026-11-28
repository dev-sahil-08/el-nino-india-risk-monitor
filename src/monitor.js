import {cities, dashboard, enso, advisory, summerRain, lastSummer} from './climate.js';

const $ = id => document.getElementById(id);
const unit = (value, label) => Number.isFinite(value) ? `${value} ${label}` : 'Unavailable';
const line = (element, text, className = '') => {
  const paragraph = document.createElement('p');
  paragraph.textContent = text;
  if (className) paragraph.className = className;
  element.append(paragraph);
  return paragraph;
};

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

function renderForecast(days, city, currentDate) {
  const list = $('forecast-days');
  const status = $('forecast-status');
  list.replaceChildren();
  const upcoming = Array.isArray(days) ? days.filter(day => !currentDate || day.date >= currentDate) : [];
  if (!upcoming.length) {
    status.textContent = 'Upcoming daily forecasts are not available for this location right now.';
    return;
  }
  const rainValues = upcoming.map(day => day.rainMm).filter(Number.isFinite);
  const maxRain = Math.max(1, ...rainValues);
  status.textContent = `Forecast for ${city} · ${upcoming.length} upcoming day${upcoming.length === 1 ? '' : 's'}`;
  for (const day of upcoming) {
    const item = document.createElement('article');
    item.className = 'forecast-day';
    const date = document.createElement('p');
    date.className = 'forecast-date';
    date.textContent = day.date === currentDate ? `Today · ${forecastDate(day.date)}` : forecastDate(day.date);
    const tempLabel = document.createElement('span');
    tempLabel.className = 'forecast-label';
    tempLabel.textContent = 'Daily high';
    const temperature = document.createElement('strong');
    temperature.className = 'forecast-temperature';
    temperature.textContent = unit(day.maxC, '°C');
    const rainHeading = document.createElement('div');
    rainHeading.className = 'rain-heading';
    const rainLabel = document.createElement('span');
    rainLabel.textContent = 'Rainfall';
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

function renderAdvice(weather, error) {
  const farmer = $('farmer-insights');
  const life = $('life-insights');
  farmer.replaceChildren();
  life.replaceChildren();
  const currentDate = weather?.current?.time?.slice(0, 10);
  const days = Array.isArray(weather?.days)
    ? weather.days.filter(day => !currentDate || day.date >= currentDate)
    : [];
  if (!weather || !days.length) {
    const message = error ? `Local forecast unavailable: ${error}` : 'Local forecast details are unavailable right now.';
    line(farmer, message);
    line(life, message);
    return;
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
  city.replaceChildren(...Object.keys(cities).map(name => new Option(name, name)));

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
    $('hero-city').textContent = selected;
    $('hero-temp').textContent = '—';
    $('hero-temp-unit').textContent = '';
    $('hero-condition').textContent = 'Getting current conditions…';
    $('hero-humidity').textContent = '—';
    $('hero-wind').textContent = '—';
    $('hero-rain').textContent = '—';
    $('asof').textContent = 'Local estimate · loading update time';
    $('forecast-status').textContent = 'Loading the three-day forecast…';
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
      show(dashboard(selected), [status, $('hero-condition'), $('forecast-status'), $('farmer-insights'), $('life-insights'), $('risk-summary')], data => {
        const weather = data.weather;
        if (!weather) {
          const error = data.errors.weather || 'Weather data could not be retrieved.';
          status.textContent = `Local weather unavailable · ${error}`;
          $('risk-summary').textContent = 'First-day screening unavailable because the city forecast is unavailable.';
          $('hero-condition').textContent = 'Current conditions unavailable';
          $('asof').textContent = 'No local estimate is available right now.';
          renderForecast(null, selected);
          renderAdvice(null, error);
          return;
        }
        status.textContent = weather.current.stale
          ? 'Forecast available · current conditions are more than a day old'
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
        renderForecast(weather.days, weather.city, weather.current.time.slice(0, 10));
        renderAdvice(weather);
        const firstRisk = data.risk;
        const currentDate = weather.current.time.slice(0, 10);
        $('risk-summary').textContent = firstRisk?.date && firstRisk.date >= currentDate
          ? `First-day project screen: heat ${firstRisk.heat.toLowerCase()} · rainfall ${firstRisk.rain.toLowerCase()}. These screening heuristics are not official warnings or flood-risk predictions.`
          : 'First-day screening is unavailable because the first daily input is not an upcoming forecast day.';
      }),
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
