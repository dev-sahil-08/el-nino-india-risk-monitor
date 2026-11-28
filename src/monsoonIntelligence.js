const INSIGHT_METHOD = 'Plain-language interpretation of the supplied Monsoon Window forecast analysis; not a seasonal monsoon outlook or official warning.';

export function interpretMonsoonWindow(analysis) {
  if (analysis?.status === 'unavailable') {
    return {
      status: 'limited',
      summary: 'The selected city forecast is unavailable, so no weather pattern can be described.',
      insights: [{
        type: 'limited-data',
        title: 'Forecast unavailable',
        description: 'No forecast data is available for this city right now; no pattern summary is generated.',
        evidence: [],
      }],
      methodology: INSIGHT_METHOD,
    };
  }

  if (!hasCompleteAnalysis(analysis)) {
    return {
      status: 'limited',
      summary: 'There is not enough complete forecast information to describe a reliable weather pattern.',
      insights: [{
        type: 'limited-data',
        title: 'Limited forecast information',
        description: 'Some dates or weather values are missing, so pattern summaries are withheld.',
        evidence: [],
      }],
      methodology: INSIGHT_METHOD,
    };
  }

  const {days, rainWindows, dryStretches, heatPeriods, transitions} = analysis;
  const insights = [];

  for (const window of rainWindows.filter(period => period.length >= 2)) {
    const evidence = window.dates.map(date => evidenceFor(days, date));
    insights.push({
      type: 'rain-period',
      title: 'Rain is clustering',
      description: `Rain is forecast on ${window.length} consecutive days, from ${formatDate(window.startDate)} to ${formatDate(window.endDate)}.`,
      evidence,
    });
  }

  for (const spell of dryStretches) {
    const evidence = spell.dates.map(date => evidenceFor(days, date));
    insights.push({
      type: 'dry-spell',
      title: 'A dry spell is forecast',
      description: `Very little rain is forecast for ${spell.length} consecutive days, from ${formatDate(spell.startDate)} to ${formatDate(spell.endDate)}.`,
      evidence,
    });
  }

  const hotDryRuns = groupConsecutive(days.filter(day => day.heatSignal && day.rainClass === 'dry'));
  for (const run of hotDryRuns) {
    insights.push({
      type: 'heat-dryness',
      title: 'Heat and dry conditions overlap',
      description: `Daily highs reach at least 35 °C while rainfall is 1 mm or less${run.length > 1 ? ` on ${formatDate(run[0].date)} to ${formatDate(run[run.length - 1].date)}` : ` on ${formatDate(run[0].date)}`}.`,
      evidence: run.map(day => evidenceFor(days, day.date)),
    });
  }

  for (const transition of transitions) {
    const evidence = [transition.fromDate, transition.date].map(date => evidenceFor(days, date));
    if (evidence.some(day => !day)) continue;
    const from = evidence[0];
    const to = evidence[1];
    insights.push({
      type: 'transition',
      title: 'The pattern changes',
      description: `The forecast shifts from ${transition.from} conditions (${from.rainMm} mm on ${formatDate(from.date)}) to ${transition.to} conditions (${to.rainMm} mm on ${formatDate(to.date)}).`,
      evidence,
    });
  }

  const sustainedRain = rainWindows.some(period => period.length >= 2);
  const sustainedDry = dryStretches.length > 0;
  const hasHeatAndDryness = hotDryRuns.length > 0;
  const isolatedRain = rainWindows.filter(period => period.length === 1);
  if (!sustainedRain && !sustainedDry && !hasHeatAndDryness && isolatedRain.length >= 2) {
    const evidence = isolatedRain.map(period => evidenceFor(days, period.startDate)).filter(Boolean);
    insights.push({
      type: 'mixed-conditions',
      title: 'Rainfall is scattered',
      description: 'Rain appears on separate days, without a multi-day rain window or a two-day dry spell standing out.',
      evidence,
    });
  }

  insights.sort((left, right) => {
    const dateOrder = (left.evidence[0]?.date || '').localeCompare(right.evidence[0]?.date || '');
    return dateOrder || left.type.localeCompare(right.type);
  });

  return {
    status: 'available',
    summary: insights.length
      ? insights.map(insight => insight.description).join(' ')
      : 'No clear multi-day rain, dry-spell or heat-and-dry pattern stands out in the available forecast.',
    insights,
    methodology: INSIGHT_METHOD,
  };
}

function hasCompleteAnalysis(analysis) {
  return analysis?.status === 'available' &&
    Array.isArray(analysis.days) &&
    analysis.days.length > 0 &&
    Array.isArray(analysis.rainWindows) &&
    Array.isArray(analysis.dryStretches) &&
    Array.isArray(analysis.heatPeriods) &&
    Array.isArray(analysis.transitions) &&
    analysis.days.every(day =>
      typeof day.date === 'string' &&
      Number.isFinite(day.rainMm) &&
      Number.isFinite(day.maxC) &&
      typeof day.heatSignal === 'boolean' &&
      ['rain', 'dry', 'between'].includes(day.rainClass));
}

function evidenceFor(days, date) {
  const day = days.find(item => item.date === date);
  if (!day) return null;
  return {date:day.date, rainMm:day.rainMm, maxC:day.maxC};
}

function groupConsecutive(days) {
  const groups = [];
  let group = [];
  for (const day of days) {
    const previous = group[group.length - 1];
    if (previous && daysBetween(previous.date, day.date) !== 1) {
      groups.push(group);
      group = [];
    }
    group.push(day);
  }
  if (group.length) groups.push(group);
  return groups;
}

function daysBetween(first, second) {
  const [firstYear, firstMonth, firstDay] = first.split('-').map(Number);
  const [secondYear, secondMonth, secondDay] = second.split('-').map(Number);
  return (Date.UTC(secondYear, secondMonth - 1, secondDay) - Date.UTC(firstYear, firstMonth - 1, firstDay)) / 86400000;
}

function formatDate(value) {
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('en-IN', {day:'numeric', month:'short', timeZone:'UTC'});
}
