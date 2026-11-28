import test from 'node:test';
import assert from 'node:assert/strict';
import {buildForecastChartModel} from '../src/forecastCharts.js';

test('chart model includes only forecast dates from the selected local day onward',()=>{
  const model=buildForecastChartModel([
    {date:'2026-11-28',rainMm:1,maxC:29},
    {date:'2026-11-29',rainMm:0,maxC:30},
    {date:'2026-11-30',rainMm:4,maxC:31},
  ],'2026-11-29');

  assert.deepEqual(model,[
    {date:'2026-11-29',rainMm:0,maxC:30},
    {date:'2026-11-30',rainMm:4,maxC:31},
  ]);
});

test('chart model keeps missing and invalid readings unavailable rather than zero',()=>{
  const model=buildForecastChartModel([
    {date:'2026-11-29',rainMm:null,maxC:undefined},
    {date:'2026-11-30',rainMm:-1,maxC:32},
    {date:'2026-12-01',rainMm:3,maxC:null},
  ],'2026-11-29');

  assert.deepEqual(model,[
    {date:'2026-11-29',rainMm:null,maxC:null},
    {date:'2026-11-30',rainMm:null,maxC:32},
    {date:'2026-12-01',rainMm:3,maxC:null},
  ]);
});

test('chart model does not invent days for unavailable or malformed forecast input',()=>{
  assert.deepEqual(buildForecastChartModel(null,'2026-11-29'),[]);
  assert.deepEqual(buildForecastChartModel([{date:'not-a-date',rainMm:0,maxC:30}],null),[]);
  assert.deepEqual(buildForecastChartModel([{date:'2026-02-30',rainMm:0,maxC:30}],null),[]);
});
