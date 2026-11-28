import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeMonsoonWindow} from '../src/monsoonWindow.js';
import {interpretMonsoonWindow} from '../src/monsoonIntelligence.js';

const analysisFor = days => analyzeMonsoonWindow({
  city:'Nagpur',
  current:{time:'2026-06-30T12:00:00'},
  days,
});
const insightOf = (result, type) => result.insights.find(insight => insight.type === type);

test('multi-day rain pattern includes its dates and actual rainfall evidence',()=>{
  const result=interpretMonsoonWindow(analysisFor([
    {date:'2026-07-01',rainMm:3.2,maxC:30},
    {date:'2026-07-02',rainMm:8.5,maxC:29},
    {date:'2026-07-03',rainMm:0,maxC:30},
  ]));
  const insight=insightOf(result,'rain-period');
  assert.equal(result.status,'available');
  assert.equal(insight.title,'Rain is clustering');
  assert.match(insight.description,/2 consecutive days, from 1 Jul to 2 Jul/);
  assert.deepEqual(insight.evidence,[
    {date:'2026-07-01',rainMm:3.2,maxC:30},
    {date:'2026-07-02',rainMm:8.5,maxC:29},
  ]);
});

test('consecutive low-rain days produce a dry-spell insight',()=>{
  const result=interpretMonsoonWindow(analysisFor([
    {date:'2026-07-01',rainMm:0,maxC:30},
    {date:'2026-07-02',rainMm:1,maxC:31},
  ]));
  const insight=insightOf(result,'dry-spell');
  assert.match(insight.description,/Very little rain is forecast for 2 consecutive days/);
  assert.deepEqual(insight.evidence.map(day=>day.rainMm),[0,1]);
});

test('overlapping heat signals and dry days produce a heat-and-dryness insight',()=>{
  const result=interpretMonsoonWindow(analysisFor([
    {date:'2026-07-01',rainMm:0.5,maxC:35},
    {date:'2026-07-02',rainMm:1,maxC:37.2},
  ]));
  const insight=insightOf(result,'heat-dryness');
  assert.equal(insight.title,'Heat and dry conditions overlap');
  assert.match(insight.description,/at least 35 °C while rainfall is 1 mm or less/);
  assert.deepEqual(insight.evidence.map(day=>[day.date,day.rainMm,day.maxC]),[
    ['2026-07-01',0.5,35],
    ['2026-07-02',1,37.2],
  ]);
});

test('dry-to-rain and rain-to-dry transitions include both observed forecast days',()=>{
  const result=interpretMonsoonWindow(analysisFor([
    {date:'2026-07-01',rainMm:0,maxC:29},
    {date:'2026-07-02',rainMm:4,maxC:30},
    {date:'2026-07-03',rainMm:0,maxC:31},
  ]));
  const transitions=result.insights.filter(insight=>insight.type==='transition');
  assert.equal(transitions.length,2);
  assert.match(transitions[0].description,/dry conditions \(0 mm on 1 Jul\) to rain conditions \(4 mm on 2 Jul\)/);
  assert.deepEqual(transitions[1].evidence.map(day=>day.date),['2026-07-02','2026-07-03']);
});

test('separated single rain days with no sustained pattern produce a mixed-conditions insight',()=>{
  const result=interpretMonsoonWindow(analysisFor([
    {date:'2026-07-01',rainMm:3,maxC:29},
    {date:'2026-07-02',rainMm:0,maxC:30},
    {date:'2026-07-03',rainMm:4,maxC:31},
    {date:'2026-07-04',rainMm:0,maxC:30},
  ]));
  const insight=insightOf(result,'mixed-conditions');
  assert.equal(insight.title,'Rainfall is scattered');
  assert.deepEqual(insight.evidence.map(day=>day.date),['2026-07-01','2026-07-03']);
});

test('partial, unavailable or insufficient forecast data yields only a limited-data insight',()=>{
  const partial=analysisFor([
    {date:'2026-07-01',rainMm:null,maxC:38},
    {date:'2026-07-02',rainMm:0,maxC:37},
  ]);
  for(const analysis of [partial, analyzeMonsoonWindow(null), analysisFor([
    {date:'2026-07-01',rainMm:null,maxC:null},
  ])]){
    const result=interpretMonsoonWindow(analysis);
    assert.equal(result.status,'limited');
    assert.deepEqual(result.insights.map(insight=>insight.type),['limited-data']);
    assert.deepEqual(result.insights[0].evidence,[]);
  }
});

test('unavailable forecast data is not described as partial missing values',()=>{
  const result=interpretMonsoonWindow(analyzeMonsoonWindow(null));
  assert.equal(result.status,'limited');
  assert.equal(result.insights[0].title,'Forecast unavailable');
  assert.match(result.insights[0].description,/No forecast data is available/);
  assert.deepEqual(result.insights[0].evidence,[]);
});

test('null rainfall or temperature cannot be used to claim a rain or heat pattern',()=>{
  const missingRain=analysisFor([
    {date:'2026-07-01',rainMm:null,maxC:39},
    {date:'2026-07-02',rainMm:null,maxC:38},
  ]);
  const missingTemperature=analysisFor([
    {date:'2026-07-01',rainMm:0,maxC:null},
    {date:'2026-07-02',rainMm:0,maxC:null},
  ]);
  for(const analysis of [missingRain,missingTemperature]){
    const result=interpretMonsoonWindow(analysis);
    assert.deepEqual(result.insights.map(insight=>insight.type),['limited-data']);
    assert.doesNotMatch(result.summary,/Rain is forecast|dry spell|heat/i);
  }
});

test('complete but weak evidence produces no fabricated pattern insight',()=>{
  const result=interpretMonsoonWindow(analysisFor([
    {date:'2026-07-01',rainMm:1.5,maxC:30},
    {date:'2026-07-02',rainMm:1.5,maxC:31},
    {date:'2026-07-03',rainMm:1.5,maxC:30},
  ]));
  assert.equal(result.status,'available');
  assert.deepEqual(result.insights,[]);
  assert.match(result.summary,/No clear multi-day/);
});

test('claimed complete data with missing values is downgraded to limited',()=>{
  const result=interpretMonsoonWindow({
    status:'available',
    days:[{date:'2026-07-01',rainMm:null,maxC:36,rainClass:'unknown',heatSignal:true}],
    rainWindows:[],
    dryStretches:[],
    heatPeriods:[],
    transitions:[],
  });
  assert.equal(result.status,'limited');
  assert.deepEqual(result.insights.map(insight=>insight.type),['limited-data']);
});
