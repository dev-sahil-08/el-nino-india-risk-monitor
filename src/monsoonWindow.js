export const MONSOON_WINDOW_METHOD='Derived forecast interpretation from local daily rainfall and temperature. It uses project screening heuristics, not official IMD warnings.';

const RAIN_MM = 2;
const DRY_MM = 1;
const HEAT_C = 35;
const DAY_MS = 86400000;

function dateKey(value) {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:[T ].*)?$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const timestamp = Date.UTC(year, month - 1, day);
  const date = new Date(timestamp);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return `${match[1]}-${match[2]}-${match[3]}`;
}

function addDays(key, amount) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + amount)).toISOString().slice(0, 10);
}

function finiteNumber(value, minimum, maximum) {
  return Number.isFinite(value) && (!minimum || value >= minimum) && (!maximum || value <= maximum) ? value : null;
}

function classifyRain(value) {
  if (!Number.isFinite(value)) return 'unknown';
  if (value >= RAIN_MM) return 'rain';
  if (value <= DRY_MM) return 'dry';
  return 'between';
}

function periodFromRun(run, kind) {
  return {
    kind,
    startDate: run[0].date,
    endDate: run[run.length - 1].date,
    length: run.length,
    dates: run.map(day => day.date),
  };
}

function findRuns(days, classification, kind) {
  const runs = [];
  let run = [];
  for (const day of days) {
    if (classification(day) === kind) {
      run.push(day);
    } else if (run.length) {
      runs.push(periodFromRun(run, kind));
      run = [];
    }
  }
  if (run.length) runs.push(periodFromRun(run, kind));
  return runs;
}

export function analyzeMonsoonWindow(input, options = {}) {
  const weather = Array.isArray(input) ? {days: input} : input && typeof input === 'object' ? input : null;
  if (!weather) {
    return unavailableResult('Weather data is unavailable.');
  }

  if (typeof options === 'string') options = {today: options};

  const rawDays = Array.isArray(weather.days) ? weather.days : null;
  if (!rawDays) return unavailableResult('Daily forecast data is unavailable.');

  const today = dateKey(options.today || weather.current?.time);
  const seen = new Set();
  const validDays = rawDays
    .map(day => day && typeof day === 'object'
      ? {...day, dateKey: dateKey(day.date)}
      : null)
    .filter(day => day && day.dateKey)
    .filter(day => {
      if (seen.has(day.dateKey)) return false;
      seen.add(day.dateKey);
      if (today && day.dateKey <= today) return false;
      return true;
    })
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
    .slice(0, 7);

  if (!validDays.length) return unavailableResult(today ? 'No upcoming daily forecast days are available.' : 'No dated daily forecast data is available.');

  const days = validDays.map(day => {
    const rainMm = finiteNumber(day.rainMm, 0, 3000);
    const maxC = finiteNumber(day.maxC, -80, 65);
    return {
      date: day.dateKey,
      rainMm,
      maxC,
      rainClass: classifyRain(rainMm),
      heatSignal: maxC !== null && maxC >= HEAT_C,
    };
  });

  const rainWindows = findRuns(days, day => day.rainClass, 'rain');
  const dryRuns = findRuns(days, day => day.rainClass, 'dry');
  const dryStretches = dryRuns.filter(period => period.length >= 2);
  const heatSignals = days
    .filter(day => day.heatSignal)
    .map(day => ({date: day.date, maxC: day.maxC}));
  const heatPeriods = findRuns(days, day => day.heatSignal ? 'heat' : 'other', 'heat')
    .map(period => ({...period, maxC: Math.max(...period.dates.map(date => days.find(day => day.date === date).maxC))}));

  const transitions = [];
  for (let index = 1; index < days.length; index++) {
    const previous = days[index - 1];
    const current = days[index];
    if ((previous.rainClass === 'rain' || previous.rainClass === 'dry') &&
        (current.rainClass === 'rain' || current.rainClass === 'dry') &&
        previous.rainClass !== current.rainClass &&
        areConsecutiveDates(previous.date, current.date)) {
      transitions.push({
        from: previous.rainClass,
        to: current.rainClass,
        date: current.date,
        fromDate: previous.date,
      });
    }
  }

  const missingRainCount = days.filter(day => day.rainMm === null).length;
  const missingTemperatureCount = days.filter(day => day.maxC === null).length;
  const usableCount = days.filter(day => day.rainMm !== null || day.maxC !== null).length;
  const status = usableCount === 0 ? 'insufficient' : missingRainCount || missingTemperatureCount ? 'partial' : 'available';

  const explanations = [];
  for (const window of rainWindows) {
    explanations.push(window.length === 1
      ? `One rain day is forecast for ${formatDate(window.startDate)}.`
      : `A ${window.length}-day rain window is forecast from ${formatDate(window.startDate)} to ${formatDate(window.endDate)}.`);
  }
  for (const stretch of dryStretches) {
    explanations.push(`A ${stretch.length}-day dry stretch is forecast from ${formatDate(stretch.startDate)} to ${formatDate(stretch.endDate)}.`);
  }
  for (const heat of heatSignals) {
    explanations.push(`A heat signal is present on ${formatDate(heat.date)}: the daily maximum is ${heat.maxC.toFixed(1)} °C.`);
  }
  for (const transition of transitions) {
    explanations.push(`${transition.from === 'rain' ? 'Rainy' : 'Dry'} conditions transition to ${transition.to === 'rain' ? 'rainy' : 'dry'} conditions on ${formatDate(transition.date)}.`);
  }
  if (missingRainCount) explanations.push(`Rainfall data is missing or invalid for ${missingRainCount} of ${days.length} forecast day${days.length === 1 ? '' : 's'}; those days are not counted as rain or dry.`);
  if (missingTemperatureCount) explanations.push(`Temperature data is missing or invalid for ${missingTemperatureCount} of ${days.length} forecast day${days.length === 1 ? '' : 's'}; no heat conclusion is made for those days.`);

  return {
    state: status,
    status,
    city: typeof weather.city === 'string' ? weather.city : null,
    referenceDate: today,
    days,
    rainWindows,
    dryStretches,
    heatSignals,
    heatPeriods,
    transitions,
    explanations,
    methodology: MONSOON_WINDOW_METHOD,
  };
}

export const analyseMonsoonWindow = analyzeMonsoonWindow;

function unavailableResult(message) {
  return {
    state: 'unavailable',
    status: 'unavailable',
    city: null,
    referenceDate: null,
    days: [],
    rainWindows: [],
    dryStretches: [],
    heatSignals: [],
    heatPeriods: [],
    transitions: [],
    explanations: [message],
    methodology: MONSOON_WINDOW_METHOD,
  };
}

function areConsecutiveDates(first, second) {
  return addDays(first, 1) === second;
}

function formatDate(key) {
  if (!key) return 'an unknown date';
  const date = new Date(`${key}T12:00:00Z`);
  return Number.isNaN(date.getTime()) ? key : date.toLocaleDateString('en-IN', {day:'numeric', month:'short', timeZone:'UTC'});
}
