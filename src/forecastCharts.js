const SVG_NS = 'http://www.w3.org/2000/svg';
const WIDTH = 720;
const HEIGHT = 260;
const PLOT = {left:56, right:704, top:18, bottom:214};

function validForecastDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const timestamp = Date.parse(`${date}T00:00:00Z`);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === date;
}

export function buildForecastChartModel(days, currentDate) {
  if (!Array.isArray(days)) return [];
  return days
    .filter(day => day && typeof day.date === 'string'
      && validForecastDate(day.date)
      && (!currentDate || day.date >= currentDate))
    .map(day => ({
      date: day.date,
      rainMm: Number.isFinite(day.rainMm) && day.rainMm >= 0 ? day.rainMm : null,
      maxC: Number.isFinite(day.maxC) ? day.maxC : null,
    }));
}

function svgNode(name, attributes = {}, text = '') {
  const node = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (text) node.textContent = text;
  return node;
}

function formatForecastDate(date, options = {day:'numeric', month:'short'}) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-IN', {...options, timeZone:'UTC'});
}

function formatAxisValue(value) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function niceStep(range, targetTicks = 4) {
  const raw = range / targetTicks;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const fraction = raw / magnitude;
  const factor = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10;
  return factor * magnitude;
}

function niceRainMaximum(value) {
  if (value <= 0) return 1;
  const raw = value * 1.1;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const fraction = raw / magnitude;
  const factor = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10;
  return factor * magnitude;
}

function addGrid(svg, ticks, yForValue, suffix = '') {
  for (const tick of ticks) {
    const y = yForValue(tick);
    svg.append(
      svgNode('line', {x1:PLOT.left, x2:PLOT.right, y1:y, y2:y, class:'forecast-chart-gridline'}),
      svgNode('text', {x:PLOT.left - 10, y:y + 3, class:'forecast-chart-axis-label', 'text-anchor':'end'}, `${formatAxisValue(tick)}${suffix}`),
    );
  }
}

function addDateLabels(svg, days, xForIndex) {
  days.forEach((day, index) => {
    svg.append(svgNode('text', {
      x:xForIndex(index),
      y:HEIGHT - 10,
      class:'forecast-chart-date-label',
      'text-anchor':'middle',
    }, formatForecastDate(day.date)));
  });
}

function chartShell(container, ariaLabel) {
  const svg = svgNode('svg', {
    viewBox:`0 0 ${WIDTH} ${HEIGHT}`,
    role:'img',
    'aria-label':ariaLabel,
    focusable:'false',
  });
  container.replaceChildren(svg);
  return svg;
}

function addUnknownMark(svg, x, date, label) {
  const marker = svgNode('text', {
    x,
    y:PLOT.bottom - 8,
    class:'forecast-chart-unknown',
    'text-anchor':'middle',
  }, '?');
  marker.append(svgNode('title', {}, `${formatForecastDate(date, {weekday:'long', day:'numeric', month:'long'})}: ${label} unavailable`));
  svg.append(marker);
}

function renderRainfallChart(container, days, city) {
  const values = days.map(day => day.rainMm);
  if (!values.some(Number.isFinite)) {
    const empty = document.createElement('p');
    empty.className = 'forecast-chart-empty';
    empty.textContent = days.length ? 'Rainfall values are unavailable for these forecast days.' : 'No dated forecast days are available.';
    container.replaceChildren(empty);
    return 0;
  }

  const maximum = niceRainMaximum(Math.max(...values.filter(Number.isFinite)));
  const xStep = (PLOT.right - PLOT.left) / days.length;
  const xForIndex = index => PLOT.left + xStep * (index + 0.5);
  const yForValue = value => PLOT.bottom - value / maximum * (PLOT.bottom - PLOT.top);
  const ticks = [0, maximum / 2, maximum];
  const svg = chartShell(container, `Daily rainfall forecast for ${city}, in millimetres`);
  svg.append(svgNode('title', {}, `Daily rainfall forecast · ${city}`));
  svg.append(svgNode('desc', {}, 'Blue bars show daily rainfall in millimetres. A question mark marks an unavailable forecast value.'));
  addGrid(svg, ticks, yForValue);

  const barWidth = Math.min(34, xStep * 0.52);
  days.forEach((day, index) => {
    const x = xForIndex(index);
    if (!Number.isFinite(day.rainMm)) {
      addUnknownMark(svg, x, day.date, 'rainfall');
      return;
    }
    const y = yForValue(day.rainMm);
    if (day.rainMm === 0) {
      const zero = svgNode('circle', {cx:x, cy:PLOT.bottom, r:3, class:'forecast-rain-zero'});
      zero.append(svgNode('title', {}, `${formatForecastDate(day.date, {weekday:'long', day:'numeric', month:'long'})}: 0 mm rainfall`));
      svg.append(zero);
      return;
    }
    const bar = svgNode('rect', {
      x:x - barWidth / 2,
      y,
      width:barWidth,
      height:PLOT.bottom - y,
      rx:3,
      class:'forecast-rain-bar',
    });
    bar.append(svgNode('title', {}, `${formatForecastDate(day.date, {weekday:'long', day:'numeric', month:'long'})}: ${day.rainMm} mm rainfall`));
    svg.append(bar);
  });
  addDateLabels(svg, days, xForIndex);
  return values.filter(Number.isFinite).length;
}

function renderTemperatureChart(container, days, city) {
  const values = days.map(day => day.maxC);
  const available = values.filter(Number.isFinite);
  if (!available.length) {
    const empty = document.createElement('p');
    empty.className = 'forecast-chart-empty';
    empty.textContent = days.length ? 'Maximum temperatures are unavailable for these forecast days.' : 'No dated forecast days are available.';
    container.replaceChildren(empty);
    return 0;
  }

  const step = niceStep(Math.max(1, Math.max(...available) - Math.min(...available)));
  let minimum = Math.floor(Math.min(...available) / step) * step;
  let maximum = Math.ceil(Math.max(...available) / step) * step;
  if (minimum === maximum) {
    minimum -= step;
    maximum += step;
  }
  const ticks = [];
  for (let tick = minimum; tick <= maximum + step / 100; tick += step) ticks.push(Number(tick.toFixed(8)));
  const xStep = (PLOT.right - PLOT.left) / days.length;
  const xForIndex = index => PLOT.left + xStep * (index + 0.5);
  const yForValue = value => PLOT.bottom - (value - minimum) / (maximum - minimum) * (PLOT.bottom - PLOT.top);
  const svg = chartShell(container, `Daily maximum temperature forecast for ${city}, in degrees Celsius`);
  svg.append(svgNode('title', {}, `Daily maximum temperature forecast · ${city}`));
  svg.append(svgNode('desc', {}, 'An amber line shows the daily maximum temperature in degrees Celsius. The line breaks where forecast values are unavailable.'));
  addGrid(svg, ticks, yForValue, '°');

  let pathData = '';
  let inSegment = false;
  days.forEach((day, index) => {
    if (!Number.isFinite(day.maxC)) {
      inSegment = false;
      addUnknownMark(svg, xForIndex(index), day.date, 'maximum temperature');
      return;
    }
    const command = inSegment ? 'L' : 'M';
    pathData += `${command}${xForIndex(index)},${yForValue(day.maxC)} `;
    inSegment = true;
  });
  svg.append(svgNode('path', {d:pathData.trim(), class:'forecast-temperature-line'}));

  days.forEach((day, index) => {
    if (!Number.isFinite(day.maxC)) return;
    const point = svgNode('circle', {
      cx:xForIndex(index),
      cy:yForValue(day.maxC),
      r:4,
      class:'forecast-temperature-point',
    });
    point.append(svgNode('title', {}, `${formatForecastDate(day.date, {weekday:'long', day:'numeric', month:'long'})}: ${day.maxC} °C maximum temperature`));
    svg.append(point);
  });
  addDateLabels(svg, days, xForIndex);
  return available.length;
}

export function renderForecastCharts(elements, days, city, currentDate, error = '') {
  const model = buildForecastChartModel(days, currentDate);
  if (error) {
    elements.rainfall.replaceChildren();
    elements.temperature.replaceChildren();
    for (const container of [elements.rainfall, elements.temperature]) {
      const message = document.createElement('p');
      message.className = 'forecast-chart-empty';
      message.textContent = 'Charts are unavailable while the local forecast is unavailable.';
      container.append(message);
    }
    elements.status.textContent = `Local forecast charts unavailable · ${error}`;
    return;
  }

  const rainCount = renderRainfallChart(elements.rainfall, model, city);
  const temperatureCount = renderTemperatureChart(elements.temperature, model, city);
  if (!model.length) {
    elements.status.textContent = 'No dated daily forecast is available to chart.';
    return;
  }
  const hasGaps = rainCount < model.length || temperatureCount < model.length;
  elements.status.textContent = `${city} · ${model.length} forecast day${model.length === 1 ? '' : 's'}${hasGaps ? ' · ? marks unavailable values' : ' · hover over a chart mark for its value'}.`;
}
