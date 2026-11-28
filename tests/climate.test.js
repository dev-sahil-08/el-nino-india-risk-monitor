import test from 'node:test';
import assert from 'node:assert/strict';
import {risk, dashboard, weather, enso, advisory, clearFeedCache} from '../src/climate.js';
import { renderDashboard } from '../src/components/dashboard.js';
import { renderNavbar } from '../src/components/navbar.js';

test('thresholds are inclusive and missing data is never low',()=>{
 for(const [maxC,rainMm,heat,rain] of [[null,null,'Not rated','Not rated'],[34,0,'Low','Low'],[35,25,'Moderate','Moderate'],[40,65,'High','High']]){
 const result=risk({days:[{maxC,rainMm}]});assert.equal(result.heat,heat);assert.equal(result.rain,rain);}
});
test('all navigation anchors resolve to dashboard sections',()=>{for(const [,id] of renderNavbar().matchAll(/href="#([\w-]+)"/g))assert.ok(renderDashboard().includes(`id="${id}"`));});
test('partial upstream outage preserves NOAA; city requests are coalesced',async t=>{
 const fetch=t.mock.method(globalThis,'fetch',async url=>url==='/feeds/oni'?new Response('SEAS YR TOTAL ANOM\nDJF 2000 26.1 -0.55'):new Response(null,{status:429}));
 const [d]=await Promise.all([dashboard('Nagpur'),dashboard('Nagpur')]);assert.equal(d.enso.band,'Cool range');assert.equal(d.weather,null);assert.equal(d.risk,null);assert.match(d.errors.weather,/rate limit/);assert.equal(fetch.mock.callCount(),2);assert.throws(()=>weather('constructor'),/Unsupported/);
});

import {summerRain,lastSummer} from '../src/climate.js';
test('seasonal totals require every dated value in mm; October cutoff avoids partial seasons',async t=>{
 assert.equal(lastSummer(new Date('2024-09-29')),2023);
 const dates=Array.from({length:122},(_,i)=>new Date(Date.UTC(2020,5,1+i)).toISOString().slice(0,10));
 const values=dates.map(()=>1);t.mock.method(globalThis,'fetch',async()=>Response.json({daily_units:{precipitation_sum:'mm'},daily:{time:dates,precipitation_sum:values}}));
 assert.equal((await summerRain('Delhi',2020)).totalMm,122);values[3]=null;await assert.rejects(summerRain('Chennai',2020));
});

test('NOAA ONI and advisory both succeed',async t=>{
  clearFeedCache();
  t.mock.method(globalThis,'fetch',async url=>{
    if(url==='/feeds/oni')return new Response('SEAS YR TOTAL ANOM\nDJF 2000 26.1 -0.55');
    if(url==='/feeds/advisory')return new Response('<html><p>10 January 2025 ENSO Alert System Status: La Niña Advisory Synopsis: cool waters.</p></html>');
    return new Response(null,{status:404});
  });
  const [oni,adv]=await Promise.all([enso(),advisory()]);
  assert.equal(oni.band,'Cool range');
  assert.equal(oni.latest.anomalyC,-0.55);
  assert.equal(adv.issued,'10 January 2025');
  assert.equal(adv.status,'La Niña Advisory');
});

test('ONI failure does not hide a successful advisory',async t=>{
  clearFeedCache();
  t.mock.method(globalThis,'fetch',async url=>{
    if(url==='/feeds/oni')throw new Error('ONI unavailable');
    if(url==='/feeds/advisory')return new Response('<html><p>10 January 2025 ENSO Alert System Status: El Niño Advisory Synopsis: warm waters.</p></html>');
    return new Response(null,{status:404});
  });
  await assert.rejects(enso());
  const adv=await advisory();
  assert.equal(adv.status,'El Niño Advisory');
  assert.equal(adv.issued,'10 January 2025');
});

test('advisory failure does not hide ONI data',async t=>{
  clearFeedCache();
  t.mock.method(globalThis,'fetch',async url=>{
    if(url==='/feeds/oni')return new Response('SEAS YR TOTAL ANOM\nMAM 2001 27.0 0.75');
    if(url==='/feeds/advisory')throw new Error('Advisory unavailable');
    return new Response(null,{status:404});
  });
  const oni=await enso();
  assert.equal(oni.band,'Warm range');
  assert.equal(oni.latest.anomalyC,0.75);
  await assert.rejects(advisory());
});

test('both NOAA sources fail independently',async t=>{
  clearFeedCache();
  t.mock.method(globalThis,'fetch',async url=>{
    if(url==='/feeds/oni'||url==='/feeds/advisory')throw new Error('NOAA unavailable');
    return new Response(null,{status:404});
  });
  await assert.rejects(enso());
  await assert.rejects(advisory());
});
