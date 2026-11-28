import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeMonsoonWindow} from '../src/monsoonWindow.js';

const weather = (days, extra = {}) => ({city:'Nagpur', current:{time:'2026-11-28T12:00:00'}, days, ...extra});

test('rain and dry thresholds include exact boundary values',()=>{
  const result=analyzeMonsoonWindow(weather([
    {date:'2026-11-29',rainMm:1.9,maxC:34.9},
    {date:'2026-11-30',rainMm:2,maxC:35},
    {date:'2026-12-01',rainMm:1,maxC:30},
  ]));
  assert.deepEqual(result.days.map(day=>day.rainClass),['between','rain','dry']);
  assert.equal(result.heatSignals.length,1);
  assert.equal(result.heatSignals[0].date,'2026-11-30');
});

test('dry stretches require two consecutive dry days',()=>{
  const result=analyzeMonsoonWindow(weather([
    {date:'2026-11-29',rainMm:0,maxC:30},
    {date:'2026-11-30',rainMm:1,maxC:30},
    {date:'2026-12-01',rainMm:3,maxC:30},
  ]));
  assert.equal(result.dryStretches.length,1);
  assert.equal(result.dryStretches[0].length,2);
});

test('a one-day rain period and a consecutive rain window are detected',()=>{
  const result=analyzeMonsoonWindow(weather([
    {date:'2026-11-29',rainMm:2,maxC:30},
    {date:'2026-11-30',rainMm:4,maxC:30},
    {date:'2026-12-01',rainMm:1,maxC:30},
  ]));
  assert.equal(result.rainWindows.length,1);
  assert.equal(result.rainWindows[0].length,2);
});

test('heat signals use the 35 degree inclusive boundary',()=>{
  const result=analyzeMonsoonWindow(weather([
    {date:'2026-11-29',rainMm:0,maxC:34.9},
    {date:'2026-11-30',rainMm:0,maxC:35},
    {date:'2026-12-01',rainMm:0,maxC:40},
  ]));
  assert.deepEqual(result.heatSignals.map(signal=>signal.date),['2026-11-30','2026-12-01']);
  assert.equal(result.heatPeriods[0].length,2);
});

test('transitions require consecutive known rain and dry days',()=>{
  const result=analyzeMonsoonWindow(weather([
    {date:'2026-11-29',rainMm:3,maxC:30},
    {date:'2026-11-30',rainMm:0,maxC:30},
    {date:'2026-12-01',rainMm:5,maxC:30},
  ]));
  assert.deepEqual(result.transitions.map(item=>[item.from,item.to,item.date]),[
    ['rain','dry','2026-11-30'],
    ['dry','rain','2026-12-01'],
  ]);
});

test('missing rainfall and invalid values break periods and are not zero',()=>{
  const result=analyzeMonsoonWindow(weather([
    {date:'2026-11-29',rainMm:0,maxC:30},
    {date:'2026-11-30',rainMm:null,maxC:30},
    {date:'2026-12-01',rainMm:1,maxC:30},
  ]));
  assert.equal(result.days[1].rainMm,null);
  assert.equal(result.dryStretches.length,0);
  assert.equal(result.status,'partial');
});

test('missing all usable weather data returns insufficient',()=>{
  const result=analyzeMonsoonWindow(weather([
    {date:'2026-11-29',rainMm:null,maxC:null},
  ]));
  assert.equal(result.status,'insufficient');
  assert.equal(result.days.length,1);
  assert.equal(result.rainWindows.length,0);
});

test('missing weather object or days returns unavailable',()=>{
  assert.equal(analyzeMonsoonWindow(null).status,'unavailable');
  assert.equal(analyzeMonsoonWindow({city:'Nagpur'}).status,'unavailable');
  assert.equal(analyzeMonsoonWindow({days:'bad'}).status,'unavailable');
});

test('today and past dates are excluded and up to seven future days are analyzed',()=>{
  const days=[];
  for(let index=0;index<10;index++){
    const date=new Date(Date.UTC(2026,10,27+index)).toISOString().slice(0,10);
    days.push({date,rainMm:0,maxC:30});
  }
  const result=analyzeMonsoonWindow(weather(days));
  assert.equal(result.days.length,7);
  assert.equal(result.days[0].date,'2026-11-29');
  assert.equal(result.days.at(-1).date,'2026-12-05');
});

test('invalid dates and duplicate dates do not enter the timeline',()=>{
  const result=analyzeMonsoonWindow(weather([
    {date:'not-a-date',rainMm:5,maxC:30},
    {date:'2026-11-29',rainMm:2,maxC:30},
    {date:'2026-11-29',rainMm:0,maxC:30},
    {date:'2026-11-30',rainMm:null,maxC:null},
  ],{city:'Pune'}));
  assert.equal(result.city,'Pune');
  assert.equal(result.days.length,2);
});
