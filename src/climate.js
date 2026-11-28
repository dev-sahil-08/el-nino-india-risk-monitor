export const ONI='https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt';
export const ALERT='https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso_advisory/ensodisc.shtml';
export const cities = {Nagpur:[21.15,79.09], Mumbai:[19.08,72.88], Pune:[18.52,73.86], Delhi:[28.61,77.21], Chennai:[13.08,80.27], Bengaluru:[12.97,77.59], Kolkata:[22.57,88.36], Guwahati:[26.14,91.74], Jaipur:[26.91,75.79]};
export class ApiError extends Error { constructor(message,statusCode=502){super(message);this.statusCode=statusCode;} }
const cache=new Map();
function load(source,ttl,parse){
  const hit=cache.get(source); if(hit && hit.until>Date.now()) return hit.promise;
  const entry={until:Infinity};
  entry.promise=(async()=>{try{
    const path=source===ONI?'/feeds/oni':source===ALERT?'/feeds/advisory':source;
    const res=await fetch(path,{signal:AbortSignal.timeout(10000)});
    if(!res.ok) throw new ApiError(res.status===429?'Provider rate limit; retry later.':'Provider unavailable.',503);
    const body=await res.text();
    if(!body||!body.trim()) throw new ApiError('Climate feed returned an empty response.',502);
    const data=parse(body); entry.until=Date.now()+ttl;
    return {...data,source,retrievedAt:new Date().toISOString()};
  }catch(e){entry.until=Date.now()+15000;throw e instanceof ApiError?e:new ApiError('Climate feed unavailable or invalid. Please retry.');}})();
  cache.set(source,entry);return entry.promise;
}

// Test hook: clear the in-memory feed cache so scenarios start uncached.
export function clearFeedCache(){cache.clear();}

const seasons='DJF JFM FMA MAM AMJ MJJ JJA JAS ASO SON OND NDJ'.split(' ');
export function enso(){return load(ONI,21600000,text=>{
  const history=text.trim().split(/\r?\n/).map(line=>line.trim().split(/\s+/)).filter(([s,y,t,a])=>seasons.includes(s)&&/^\d{4}$/.test(y)&&Math.abs(Number(a))<10).map(([season,y,t,a])=>({season,year:Number(y),anomalyC:Number(a),seasonIndex:seasons.indexOf(season)}));
  if(!history.length)throw Error();
  history.sort((a,b)=>a.year-b.year||a.seasonIndex-b.seasonIndex);
  const latest=history.at(-1);
  const monthsOld=(new Date().getFullYear()-latest.year)*12+(new Date().getMonth()-seasons.indexOf(latest.season));
  const stale=monthsOld>12;
  return {latest,history,stale,band:latest.anomalyC>=0.5?'Warm range':latest.anomalyC<=-0.5?'Cool range':'Neutral range',explanation:'ONI is a three-month average sea-surface temperature anomaly in the tropical Pacific. A seasonal index band is not an official ENSO phase declaration.'};
});}
const num=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max?x:null;
export function weather(city){
  if(!Object.hasOwn(cities,city))throw new ApiError('Unsupported city.',400);
  const [latitude,longitude]=cities[city];const q=new URLSearchParams({latitude,longitude,current:'temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation',daily:'temperature_2m_max,precipitation_sum',forecast_days:7,timezone:'Asia/Kolkata'});
  return load('https://api.open-meteo.com/v1/forecast?'+q,600000,text=>{
    const {current:c,daily:d,current_units:cu,daily_units:du}=JSON.parse(text);
    if(!c||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(c.time)||Number.isNaN(Date.parse(c.time)))throw Error();
    if(Date.parse(c.time)>Date.now()+86400000)throw Error();
    if(!Array.isArray(d?.time)||!d.time.length)throw Error();
    if(!Array.isArray(d.temperature_2m_max)||!Array.isArray(d.precipitation_sum))throw Error();
    if(d.temperature_2m_max.length<d.time.length||d.precipitation_sum.length<d.time.length)throw Error();
    if((cu?.temperature_2m&&cu.temperature_2m!=='°C')||(du?.precipitation_sum&&du.precipitation_sum!=='mm'))throw Error();
    const days=d.time.map((date,i)=>{if(!/^\d{4}-\d\d-\d\d$/.test(date))throw Error();return {date,maxC:num(d.temperature_2m_max[i],-80,65),rainMm:num(d.precipitation_sum[i],0,3000)};});
    return {city,latitude,longitude,timezone:'Asia/Kolkata',type:'Modelled current conditions and daily forecast',current:{time:c.time,tempC:num(c.temperature_2m,-80,65),humidityPct:num(c.relative_humidity_2m,0,100),windKmh:num(c.wind_speed_10m,0,500),precipMm:num(c.precipitation,0,1000),intervalSeconds:Number.isFinite(c.interval)?c.interval:null,stale:Date.now()-Date.parse(c.time)>86400000},days};
  });
}
export const methodology='Ratings apply to the individual forecast city point, not a region, for the first local forecast day. Heat: moderate from 35 °C, high from 40 °C (daily maximum). Rain: moderate from 25 mm, high from 65 mm (daily total). These project screening heuristics are not official IMD warnings; rainfall ratings are not flood-risk predictions. ENSO is not used to calculate these city ratings. Missing inputs are not rated.';
export function risk(w,stale=false){const weather=w&&typeof w==='object'?w:{};const firstDay=Array.isArray(weather.days)?weather.days[0]:null;const d=firstDay&&typeof firstDay==='object'?firstDay:null;const staleInput=stale||weather.current?.stale===true;const unavailable=staleInput||!d;const level=(v,m,h)=>!Number.isFinite(v)?'Not rated':v>=h?'High':v>=m?'Moderate':'Low';return {city:weather.city,...(d||{}),heat:unavailable?'Insufficient data':level(d.maxC,35,40),rain:unavailable?'Insufficient data':level(d.rainMm,25,65),methodology,source:weather.source,retrievedAt:weather.retrievedAt,stale:staleInput};}
export async function dashboard(city){const [a,b]=await Promise.allSettled([enso(),weather(city)]);const w=b.value;return {city,cities:Object.keys(cities),enso:a.value?{...a.value,history:undefined,stale:a.value?.stale}:null,weather:w??null,risk:w?risk(w,w?.current?.stale):null,errors:{enso:a.reason?.message,weather:b.reason?.message}};}

// Keep the official alert distinct from our numeric ONI band; fail closed on format changes.
export function advisory(){return load(ALERT,21600000,html=>{
 const plain=html.replace(/<[^>]*>/g,' ').replace(/&nbsp;/gi,' ').replace(/&ntilde;/g,'ñ').replace(/\s+/g,' ');
 const m=plain.match(/(\d{1,2} [A-Za-z]+ \d{4}) ENSO Alert System Status:\s*(.{1,120}?)\s*Synopsis:/i);if(!m)throw Error();const issuedDate=new Date(m[1]);if(Number.isNaN(issuedDate.getTime()))throw Error();return {issued:m[1],status:m[2]};
});}


// Allow for the archive publication delay before choosing a completed season.
export function lastSummer(now=new Date()) {
  const y=now.getUTCFullYear(); return now >= new Date(Date.UTC(y,9,10)) ? y : y-1;
}
export function summerRain(city,year) {
  if(!Object.hasOwn(cities,city)) throw new ApiError('Unsupported city.',400);
  const [latitude,longitude]=cities[city];
  const q=new URLSearchParams({latitude,longitude,start_date:`${year}-06-01`,end_date:`${year}-09-30`,daily:'precipitation_sum',models:'era5',timezone:'Asia/Kolkata'});
  return load('https://archive-api.open-meteo.com/v1/archive?'+q,86400000,text=>{
    const {daily,daily_units}=JSON.parse(text);
    if(daily_units?.precipitation_sum!=='mm'||daily?.time?.length!==122||daily?.precipitation_sum?.length!==122) throw Error();
    let total=0;
    for(let i=0;i<122;i++) {
      const expected=new Date(Date.UTC(year,5,1+i)).toISOString().slice(0,10);
      const mm=daily.precipitation_sum[i];
      if(daily.time[i]!==expected||!Number.isFinite(mm)||mm<0) throw Error();
      total+=mm;
    }
    return {city,year,totalMm:Math.round(total*10)/10};
  });
}

