import {cities, dashboard, enso, advisory, summerRain, lastSummer} from './climate.js';
const $=id=>document.getElementById(id);
const panel=id=>$(id+'-data');
const unit=(v,u)=>Number.isFinite(v)?`${v} ${u}`:'Unavailable';
function line(el,text){const p=document.createElement('p');p.textContent=text;el.append(p);return p;}
function credit(el,d,name){const a=document.createElement('a');a.href=d.source;a.textContent=name;a.className='underline';const p=line(el,'Retrieved '+new Date(d.retrievedAt).toLocaleString()+' · ');p.className='text-xs text-slate-500';p.append(a);}
function chart(el,rows){el.replaceChildren();if(!rows.length){line(el,'No seasons available.');return;}const max=Math.max(1,...rows.map(r=>Math.abs(r.anomalyC)));for(const r of rows){const p=line(el,`${r.season} ${r.year} · ${r.anomalyC.toFixed(2)} °C`);p.className='text-xs font-mono';const bar=document.createElement('div');bar.className=r.anomalyC<0?'h-1 rounded bg-sky-600':'h-1 rounded bg-amber-600';bar.style.width=100*Math.abs(r.anomalyC)/max+'%';p.append(bar);}}
export function connect(){const city=$('city'),status=$('feed-status'),tracker=panel('el-nino-tracker'),history=panel('historical-analysis'),rain=panel('monsoon-monitor'),risk=panel('india-risk-map');let seq=0;city.replaceChildren(...Object.keys(cities).map(c=>new Option(c,c)));
 async function refresh(){const n=++seq,selected=city.value;document.getElementById('bulletin').textContent='See tracker for official bulletin.';status.textContent='Loading…';for(const el of [rain,risk,history,tracker,$('archive'),$('asof')])el.textContent='Loading…';for(let i=0;i<4;i++)$('metric-'+i).textContent='—';
 async function show(request,targets,render){try{const d=await request;if(n===seq)render(d);}catch(e){if(n===seq)targets.forEach(el=>el.textContent=e.message+' Use Refresh to retry.');}}
 await Promise.all([show(loadSummers(selected),[$('archive')],rows=>renderSummers(selected,rows)),show(Promise.all([enso().catch(()=>null),advisory().catch(()=>null)]).then(([oni,advisoryResult])=>({oni,advisory:advisoryResult})),[tracker],d=>{if(d.oni){chart(tracker,d.oni.history.slice(-8));line(tracker,'Bar length shows anomaly magnitude; minus means cooler. '+d.oni.explanation);credit(tracker,d.oni,'NOAA CPC');}else line(tracker,'ONI data unavailable.');if(d.advisory){line(tracker,'Official ENSO alert: '+d.advisory.status+' · issued '+d.advisory.issued);credit(tracker,d.advisory,'NOAA discussion');tracker.prepend(tracker.lastChild.previousSibling,tracker.lastChild);document.getElementById('bulletin').textContent=d.advisory.status+' · '+d.advisory.issued;}else line(tracker,'Official advisory unavailable.');}),show(enso().then(d=>({ ...d,comparison:d.history.filter(r=>r.season===d.latest.season).slice(-10) })),[history],d=>{chart(history,d.comparison);credit(history,d,'NOAA CPC seasonal archive');}),show(dashboard(selected),[status,rain,risk],d=>{
 const e=d.enso,w=d.weather,r=d.risk;
 status.textContent=e&&w?'ONI and weather available':e||w?'One feed unavailable':'Feeds unavailable';
 const metrics=[e?`${e.band} · ${e.latest.season} ${e.latest.year}`:'Unavailable',unit(e?.latest.anomalyC,'°C'),unit(w?.current.tempC,'°C'),unit(w?.days[0]?.rainMm,'mm')];metrics.forEach((m,i)=>$('metric-'+i).textContent=m);
 $('asof').textContent=w?'Open-Meteo city estimate: '+w.current.time.replace('T',' ')+' IST.':'City estimate unavailable.';if(!w){rain.textContent=risk.textContent=d.errors.weather||'Weather unavailable';return;}
 rain.replaceChildren();line(rain,`${w.city} · model estimate at ${w.current.time.replace('T',' ')} IST. Humidity ${unit(w.current.humidityPct,'%')}; wind ${unit(w.current.windKmh,'km/h')}; precipitation ${unit(w.current.precipMm,'mm')} over ${Number.isFinite(w.current.intervalSeconds)?w.current.intervalSeconds:'unknown'} seconds.`);
 for(const day of w.days)line(rain,`${day.date} forecast · ${unit(day.rainMm,'mm')} precipitation · high ${unit(day.maxC,'°C')}`);credit(rain,w,'Open-Meteo');
 risk.replaceChildren();line(risk,`${r.city} (${w.latitude}° N, ${w.longitude}° E) · ${r.date}`);line(risk,`Heat: ${r.heat} (${unit(r.maxC,'°C')}). Rain: ${r.rain} (${unit(r.rainMm,'mm')}).`);line(risk,r.methodology);credit(risk,r,'Open-Meteo forecast inputs');})]);}
 $('refresh').onclick=city.onchange=refresh;refresh();
}



function loadSummers(city) {
  const year=lastSummer();
  return Promise.allSettled([summerRain(city,year-1),summerRain(city,year)]);
}
function renderSummers(city,rows) {
  const el=$('archive');el.replaceChildren();
  line(el,`${city}: June 1 to September 30`).className='font-bold';
  line(el,'Historical reanalysis: a model reconstruction, not station observations. Each total requires all 122 daily estimates.');
  rows.forEach((r,i)=>{
    if(r.status==='rejected') {line(el,`${lastSummer()-1+i}: ${r.reason.message}`);return;}
    line(el,`${r.value.year}: ${unit(r.value.totalMm,'mm')}`);credit(el,r.value,'Open-Meteo · ERA5');
  });
  if(rows.every(r=>r.status==='fulfilled')) {
    const [older,newer]=rows.map(r=>r.value);
    const delta=Math.round((newer.totalMm-older.totalMm)*10)/10;
    line(el,`${newer.year} had ${Math.abs(delta)} mm ${delta<0?'less':'more'} precipitation than ${older.year}. This compares two seasons, not a long-term normal or an effect attributed to ENSO.`);
  }
}

