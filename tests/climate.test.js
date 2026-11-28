import test from 'node:test';
import assert from 'node:assert/strict';
import {risk, dashboard, weather, enso, advisory, clearFeedCache} from '../src/climate.js';
import feedsHandler from '../api/feeds.js';
import { renderDashboard } from '../src/components/dashboard.js';
import { renderNavbar } from '../src/components/navbar.js';

test('temperature and rainfall thresholds retain their exact boundaries',()=>{
 for(const [maxC,rainMm,heat,rain] of [[34.9,24.9,'Low','Low'],[35,25,'Moderate','Moderate'],[39.9,64.9,'Moderate','Moderate'],[40,65,'High','High']]){
 const result=risk({days:[{maxC,rainMm}]});assert.equal(result.heat,heat);assert.equal(result.rain,rain);}
});
test('risk handles missing weather and missing first forecast day',()=>{
 for(const weather of [undefined,null,{}, {days:[]}, {days:[null]}]){
 const result=risk(weather);assert.equal(result.heat,'Insufficient data');assert.equal(result.rain,'Insufficient data');}
});
test('missing temperature or rainfall does not prevent rating the other input',()=>{
 const missingTemperature=risk({days:[{rainMm:25}]});
 assert.equal(missingTemperature.heat,'Not rated');assert.equal(missingTemperature.rain,'Moderate');
 const missingRainfall=risk({days:[{maxC:35}]});
 assert.equal(missingRainfall.heat,'Moderate');assert.equal(missingRainfall.rain,'Not rated');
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

function mockRes(){
  const headers={};
  return {
    statusCode:200,
    body:'',
    headers,
    setHeader(k,v){headers[k.toLowerCase()]=v;},
    end(chunk=''){this.body=chunk;}
  };
}

test('Vercel proxy serves valid NOAA ONI and advisory feeds with cache headers',async t=>{
  t.mock.method(globalThis,'fetch',async url=>{
    if(url.includes('oni.ascii.txt'))return new Response('SEAS YR TOTAL ANOM\nDJF 2024 27.1 1.50');
    if(url.includes('ensodisc.shtml'))return new Response('<html><p>10 January 2025 ENSO Alert System Status: Neutral Synopsis: normal.</p></html>');
    return new Response(null,{status:404});
  });

  const oniRes=mockRes();
  await feedsHandler({method:'GET',url:'/api/feeds?name=oni',query:{name:'oni'}},oniRes);
  assert.equal(oniRes.statusCode,200);
  assert.match(oniRes.headers['cache-control'],/s-maxage=3600/);
  assert.match(oniRes.body,/DJF 2024/);

  const advRes=mockRes();
  await feedsHandler({method:'GET',url:'/api/feeds?name=advisory',query:{name:'advisory'}},advRes);
  assert.equal(advRes.statusCode,200);
  assert.match(advRes.body,/ENSO Alert System Status/);
});

test('Vercel proxy rejects unknown feeds, bad methods, malformed bodies, rate limits, and timeouts',async t=>{
  const badMethod=mockRes();
  await feedsHandler({method:'POST',url:'/api/feeds?name=oni',query:{name:'oni'}},badMethod);
  assert.equal(badMethod.statusCode,405);

  const unknownRes=mockRes();
  await feedsHandler({method:'GET',url:'/api/feeds?name=evil',query:{name:'evil'}},unknownRes);
  assert.equal(unknownRes.statusCode,404);

  t.mock.method(globalThis,'fetch',async()=>new Response('<html>Maintenance page</html>'));
  const malformedRes=mockRes();
  await feedsHandler({method:'GET',url:'/api/feeds?name=oni',query:{name:'oni'}},malformedRes);
  assert.equal(malformedRes.statusCode,502);

  t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:429}));
  const rateLimitRes=mockRes();
  await feedsHandler({method:'GET',url:'/api/feeds?name=oni',query:{name:'oni'}},rateLimitRes);
  assert.equal(rateLimitRes.statusCode,503);

  t.mock.method(globalThis,'fetch',async()=>{const e=new Error('timed out');e.name='TimeoutError';throw e;});
  const timeoutRes=mockRes();
  await feedsHandler({method:'GET',url:'/api/feeds?name=advisory',query:{name:'advisory'}},timeoutRes);
  assert.equal(timeoutRes.statusCode,504);
});

test('weather rejects mismatched Open-Meteo units',async t=>{
  clearFeedCache();
  t.mock.method(globalThis,'fetch',async()=>Response.json({
    current_units:{temperature_2m:'°F'},
    daily_units:{precipitation_sum:'mm'},
    current:{time:'2026-11-28T14:00',temperature_2m:80},
    daily:{time:['2026-11-28'],temperature_2m_max:[85],precipitation_sum:[0]}
  }));
  await assert.rejects(weather('Nagpur'));
});

test('weather returns valid forecast with current and daily data',async t=>{
  clearFeedCache();
  t.mock.method(globalThis,'fetch',async url=>{
    if(url.includes('api.open-meteo.com/v1/forecast')) {
      assert.equal(new URL(url).searchParams.get('forecast_days'),'7');
      return Response.json({
      current_units:{temperature_2m:'°C',relative_humidity_2m:'%',wind_speed_10m:'km/h',precipitation:'mm'},
      daily_units:{temperature_2m_max:'°C',precipitation_sum:'mm'},
      current:{time:'2026-11-28T14:00',temperature_2m:28.5,relative_humidity_2m:60,wind_speed_10m:10.2,precipitation:0,interval:900},
      daily:{time:['2026-11-28','2026-11-29','2026-11-30','2026-12-01','2026-12-02','2026-12-03','2026-12-04'],temperature_2m_max:[30,29,28,31,32,33,34],precipitation_sum:[0,5,10,0,1,2,3]}
    });}
    return new Response(null,{status:404});
  });
  const w=await weather('Nagpur');
  assert.equal(w.city,'Nagpur');
  assert.equal(w.current.tempC,28.5);
  assert.equal(w.current.precipMm,0);
  assert.equal(Number.isFinite(w.current.intervalSeconds),true);
  assert.equal(w.days.length,7);
  assert.deepEqual(w.days.map(day=>day.date),['2026-11-28','2026-11-29','2026-11-30','2026-12-01','2026-12-02','2026-12-03','2026-12-04']);
  assert.equal(w.days[0].date,'2026-11-28');
  assert.equal(w.days[0].maxC,30);
  assert.equal(w.days[0].rainMm,0);
  assert.equal(w.days[6].maxC,34);
  assert.equal(w.days[6].rainMm,3);
  assert.equal(w.type,'Modelled current conditions and daily forecast');
});

test('weather accepts fewer than seven provider days without inventing entries',async t=>{
  clearFeedCache();
  t.mock.method(globalThis,'fetch',async url=>{
    if(url.includes('api.open-meteo.com/v1/forecast'))return Response.json({
      current_units:{temperature_2m:'°C',relative_humidity_2m:'%',wind_speed_10m:'km/h',precipitation:'mm'},
      daily_units:{temperature_2m_max:'°C',precipitation_sum:'mm'},
      current:{time:'2026-11-28T14:00',temperature_2m:28.5,relative_humidity_2m:60,wind_speed_10m:10.2,precipitation:0,interval:900},
      daily:{time:['2026-11-28','2026-11-29','2026-11-30'],temperature_2m_max:[30,29,28],precipitation_sum:[0,5,10]}
    });
    return new Response(null,{status:404});
  });
  const w=await weather('Mumbai');
  assert.equal(w.days.length,3);
  assert.deepEqual(w.days.map(day=>day.date),['2026-11-28','2026-11-29','2026-11-30']);
});

test('weather treats missing precipitation as unavailable not zero',async t=>{
  clearFeedCache();
  t.mock.method(globalThis,'fetch',async url=>{
    if(url.includes('api.open-meteo.com/v1/forecast'))return Response.json({
      current_units:{temperature_2m:'°C',relative_humidity_2m:'%',wind_speed_10m:'km/h',precipitation:'mm'},
      daily_units:{temperature_2m_max:'°C',precipitation_sum:'mm'},
      current:{time:'2026-11-28T14:00',temperature_2m:28.5,relative_humidity_2m:60,wind_speed_10m:10.2,precipitation:null,interval:900},
      daily:{time:['2026-11-28','2026-11-29','2026-11-30'],temperature_2m_max:[30,29,28],precipitation_sum:[null,5,10]}
    });
    return new Response(null,{status:404});
  });
  const w=await weather('Nagpur');
  assert.equal(w.current.precipMm,null);
  assert.equal(Number.isFinite(w.current.precipMm),false);
  assert.equal(w.days[0].rainMm,null);
  assert.equal(Number.isFinite(w.days[0].rainMm),false);
});

test('weather rejects missing daily arrays',async t=>{
  clearFeedCache();
  t.mock.method(globalThis,'fetch',async url=>{
    if(url.includes('api.open-meteo.com/v1/forecast'))return Response.json({
      current_units:{temperature_2m:'°C'},
      daily_units:{precipitation_sum:'mm'},
      current:{time:'2026-11-28T14:00',temperature_2m:28.5},
      daily:{time:[]}
    });
    return new Response(null,{status:404});
  });
  await assert.rejects(weather('Nagpur'));
});

test('weather rejects short daily arrays',async t=>{
  clearFeedCache();
  t.mock.method(globalThis,'fetch',async url=>{
    if(url.includes('api.open-meteo.com/v1/forecast'))return Response.json({
      current_units:{temperature_2m:'°C',relative_humidity_2m:'%',wind_speed_10m:'km/h',precipitation:'mm'},
      daily_units:{temperature_2m_max:'°C',precipitation_sum:'mm'},
      current:{time:'2026-11-28T14:00',temperature_2m:28.5,relative_humidity_2m:60,wind_speed_10m:10.2,precipitation:0,interval:900},
      daily:{time:['2026-11-28'],temperature_2m_max:[30],precipitation_sum:[]}
    });
    return new Response(null,{status:404});
  });
  await assert.rejects(weather('Nagpur'));
});

test('weather handles upstream HTTP failure',async t=>{
  clearFeedCache();
  t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:502}));
  await assert.rejects(weather('Nagpur'));
});

test('weather handles upstream timeout',async t=>{
  clearFeedCache();
  t.mock.method(globalThis,'fetch',async()=>{const e=new Error('timeout');e.name='TimeoutError';throw e;});
  await assert.rejects(weather('Nagpur'));
});

test('Open-Meteo failure does not block ONI',async t=>{
  clearFeedCache();
  t.mock.method(globalThis,'fetch',async url=>{
    if(url==='/feeds/oni')return new Response('SEAS YR TOTAL ANOM\nDJF 2000 26.1 -0.55');
    if(url.includes('api.open-meteo.com'))throw new Error('Open-Meteo down');
    return new Response(null,{status:404});
  });
  const [d]=await Promise.all([dashboard('Nagpur')]);
  assert.equal(d.enso.band,'Cool range');
  assert.equal(d.weather,null);
  assert.equal(d.risk,null);
  assert.match(d.errors.weather,/unavailable|timeout/);
});

test('enso sorts history and flags stale observations',async t=>{
  clearFeedCache();
  const oldYear=new Date().getFullYear()-3;
  t.mock.method(globalThis,'fetch',async url=>{
    if(url==='/feeds/oni')return new Response(`SEAS YR TOTAL ANOM\nDJF ${oldYear} 26.1 -0.55`);
    return new Response(null,{status:404});
  });
  const oni=await enso();
  assert.equal(oni.stale,true);
  assert.equal(oni.latest.year,oldYear);
});

test('enso rejects unsorted data by ordering chronologically',async t=>{
  clearFeedCache();
  t.mock.method(globalThis,'fetch',async url=>{
    if(url==='/feeds/oni')return new Response('SEAS YR TOTAL ANOM\nJJA 2005 27.0 0.50\nDJF 2000 26.1 -0.55\nMAM 2001 27.0 0.10');
    return new Response(null,{status:404});
  });
  const oni=await enso();
  assert.equal(oni.latest.year,2005);
  assert.equal(oni.latest.season,'JJA');
  assert.equal(oni.history[0].year,2000);
  assert.equal(oni.history[1].year,2001);
  assert.equal(oni.history[2].year,2005);
});

test('advisory rejects unparseable issued date',async t=>{
  clearFeedCache();
  t.mock.method(globalThis,'fetch',async url=>{
    if(url==='/feeds/advisory')return new Response('<html><p>Not a real date ENSO Alert System Status: Neutral Synopsis: normal.</p></html>');
    return new Response(null,{status:404});
  });
  await assert.rejects(advisory());
});

test('weather rejects future timestamp',async t=>{
  clearFeedCache();
  const future=new Date(Date.now()+86400000*2).toISOString().slice(0,16);
  t.mock.method(globalThis,'fetch',async url=>{
    if(url.includes('api.open-meteo.com/v1/forecast'))return Response.json({
      current_units:{temperature_2m:'°C',relative_humidity_2m:'%',wind_speed_10m:'km/h',precipitation:'mm'},
      daily_units:{temperature_2m_max:'°C',precipitation_sum:'mm'},
      current:{time:future,temperature_2m:28.5,relative_humidity_2m:60,wind_speed_10m:10.2,precipitation:0,interval:900},
      daily:{time:['2026-11-28','2026-11-29','2026-11-30'],temperature_2m_max:[30,29,28],precipitation_sum:[0,5,10]}
    });
    return new Response(null,{status:404});
  });
  await assert.rejects(weather('Nagpur'));
});

test('weather flags stale current conditions',async t=>{
  clearFeedCache();
  const stale=new Date(Date.now()-86400000*2).toISOString().slice(0,16);
  t.mock.method(globalThis,'fetch',async url=>{
    if(url.includes('api.open-meteo.com/v1/forecast'))return Response.json({
      current_units:{temperature_2m:'°C',relative_humidity_2m:'%',wind_speed_10m:'km/h',precipitation:'mm'},
      daily_units:{temperature_2m_max:'°C',precipitation_sum:'mm'},
      current:{time:stale,temperature_2m:28.5,relative_humidity_2m:60,wind_speed_10m:10.2,precipitation:0,interval:900},
      daily:{time:['2026-11-28','2026-11-29','2026-11-30'],temperature_2m_max:[30,29,28],precipitation_sum:[0,5,10]}
    });
    return new Response(null,{status:404});
  });
  const w=await weather('Nagpur');
  assert.equal(w.current.stale,true);
});

test('risk returns insufficient data for stale weather inputs',()=>{
  const result=risk({days:[{maxC:38,rainMm:10}]},true);
  assert.equal(result.heat,'Insufficient data');
  assert.equal(result.rain,'Insufficient data');
  assert.equal(result.stale,true);
});

test('risk detects staleness from the current weather object',()=>{
  const result=risk({current:{stale:true},days:[{maxC:40,rainMm:65}]});
  assert.equal(result.heat,'Insufficient data');
  assert.equal(result.rain,'Insufficient data');
  assert.equal(result.stale,true);
});

test('dashboard does not rate stale city forecasts',async t=>{
  clearFeedCache();
  const stale=new Date(Date.now()-86400000*2).toISOString().slice(0,16);
  t.mock.method(globalThis,'fetch',async url=>{
    if(url==='/feeds/oni')return new Response('SEAS YR TOTAL ANOM\nDJF 2000 26.1 -0.55');
    if(url.includes('api.open-meteo.com/v1/forecast'))return Response.json({
      current_units:{temperature_2m:'°C',relative_humidity_2m:'%',wind_speed_10m:'km/h',precipitation:'mm'},
      daily_units:{temperature_2m_max:'°C',precipitation_sum:'mm'},
      current:{time:stale,temperature_2m:28.5,relative_humidity_2m:60,wind_speed_10m:10.2,precipitation:0,interval:900},
      daily:{time:[new Date().toISOString().slice(0,10)],temperature_2m_max:[40],precipitation_sum:[65]}
    });
    return new Response(null,{status:404});
  });
  const result=await dashboard('Nagpur');
  assert.equal(result.weather.current.stale,true);
  assert.equal(result.risk.heat,'Insufficient data');
  assert.equal(result.risk.rain,'Insufficient data');
});

test('risk returns normal ratings for fresh inputs',()=>{
  const result=risk({days:[{maxC:42,rainMm:70}]},false);
  assert.equal(result.heat,'High');
  assert.equal(result.rain,'High');
  assert.equal(result.stale,false);
});
