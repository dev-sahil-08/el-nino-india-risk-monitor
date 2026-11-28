import test from 'node:test';
import assert from 'node:assert/strict';
import {cities} from '../src/climate.js';
import {renderDashboard} from '../src/components/dashboard.js';
import {normalizeCityWeatherResults, projectCityCoordinate} from '../src/indiaWeatherMap.js';

test('every supported map marker projects from its configured latitude and longitude',()=>{
  for(const [city,[latitude,longitude]] of Object.entries(cities)){
    const point=projectCityCoordinate(city);
    assert.deepEqual(point,{x:(longitude-67)*13,y:(37-latitude)*13});
    assert.ok(point.x>=0&&point.x<=420&&point.y>=0&&point.y<=420);
  }
  assert.equal(projectCityCoordinate('Unknown'),null);
  assert.equal(projectCityCoordinate('constructor'),null);
});

test('map weather results stay matched to their city and failures remain unavailable',()=>{
  const cityNames=Object.keys(cities);
  const results=cityNames.map(city=>({status:'fulfilled',value:{city,current:{tempC:24,precipMm:0}}}));
  results[1]={status:'rejected',reason:new Error('Provider unavailable.')};
  results[3]={status:'fulfilled',value:{city:'Wrong city',current:{tempC:99,precipMm:50}}};

  const entries=normalizeCityWeatherResults(cityNames,results);
  assert.deepEqual(entries.map(entry=>entry.city),cityNames);
  assert.equal(entries[0].weather.city,cityNames[0]);
  assert.equal(entries[1].weather,null);
  assert.equal(entries[1].error,'Provider unavailable.');
  assert.equal(entries[3].weather,null);
  assert.match(entries[3].error,/did not match/);
});

test('weather map markup has accessible controls and credits its outline source',()=>{
  const dashboard=renderDashboard();
  assert.match(dashboard,/<section id="india-weather-map"/);
  assert.match(dashboard,/role="group" aria-label="Interactive India city weather map"/);
  assert.match(dashboard,/id="india-weather-map-markers"/);
  assert.match(dashboard,/id="weather-map-city-list"/);
  assert.match(dashboard,/Natural Earth 1:110m/);
});
