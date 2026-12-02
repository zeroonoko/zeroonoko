'use strict';
/* 世界静态数据校验；供 check 与 tests 复用。 */
const { loadWorld } = require('./lib/load.cjs');

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function validateData(BW) {
  const errors = [];
  const cities = Array.isArray(BW.CITIES) ? BW.CITIES : [];
  if (!cities.length) errors.push('BW.CITIES 为空');
  if (cities.length < 70) errors.push(`城池数量异常：${cities.length}`);

  const ids = new Set();
  const names = new Map();
  for (const city of cities) {
    if (!city || !city.id) { errors.push('存在无 id 的城池'); continue; }
    if (ids.has(city.id)) errors.push(`城池 id 重复：${city.id}`);
    ids.add(city.id);
    if (!city.name) errors.push(`城池 ${city.id} 缺少名称`);
    if (names.has(city.name)) errors.push(`城池名重复：${city.name}`);
    names.set(city.name, city.id);
    for (const field of ['population', 'households', 'ablebodied', 'gentry', 'garrison', 'wall', 'morale', 'support', 'granary', 'maxGranary', 'grainOutput']) {
      if (!isFiniteNumber(city[field])) errors.push(`${city.id}.${field} 不是有效数字`);
    }
    if (!isFiniteNumber(city.lat) || !isFiniteNumber(city.lon)) errors.push(`${city.id} 缺少经纬度`);
    if (city.granary < 0 || city.garrison < 0) errors.push(`${city.id} 存粮/守军为负数`);
    if (city.maxGranary < city.granary) errors.push(`${city.id} maxGranary 小于 granary`);
  }

  if (!BW.CITY_BY_ID || Object.keys(BW.CITY_BY_ID).length !== cities.length) {
    errors.push('BW.CITY_BY_ID 与城池数量不一致');
  }

  for (const id of BW.INITIAL_KNOWN || []) {
    if (!BW.CITY_BY_ID[id]) errors.push(`初始已知城池不存在：${id}`);
  }

  for (const [townId, town] of Object.entries(BW.TOWNS || {})) {
    if (!town.cityId || !BW.CITY_BY_ID[town.cityId]) errors.push(`出生地 ${townId} 指向不存在的城池`);
    if (!town.name) errors.push(`出生地 ${townId} 缺少名称`);
  }
  if (Object.keys(BW.TOWNS || {}).length < 6) errors.push('出生地数量不足 6');

  for (const [factionId, faction] of Object.entries(BW.FACTIONS || {})) {
    if (factionId === 'player') continue;
    if (!faction.name) errors.push(`势力 ${factionId} 缺少名称`);
    if (faction.capital && !BW.CITY_BY_ID[faction.capital]) errors.push(`势力 ${factionId} 都城不存在：${faction.capital}`);
    if (faction.active && !faction.capital) errors.push(`活跃势力 ${factionId} 没有都城`);
    if (faction.join && !isFiniteNumber(faction.join.troops)) errors.push(`势力 ${factionId} join.troops 无效`);
  }

  const roadAdj = BW.ROAD_ADJ || {};
  let roadCount = 0;
  for (const [from, links] of Object.entries(roadAdj)) {
    if (!BW.CITY_BY_ID[from]) errors.push(`道路起点不存在：${from}`);
    for (const link of links || []) {
      roadCount++;
      if (!link || !BW.CITY_BY_ID[link.to]) errors.push(`道路终点不存在：${from} -> ${link && link.to}`);
      if (link && link.to === from) errors.push(`道路自连：${from}`);
      const back = (roadAdj[link && link.to] || []).some((x) => x.to === from);
      if (link && !back) errors.push(`道路不是双向：${from} <-> ${link.to}`);
    }
  }
  if (roadCount < 100) errors.push(`道路数量异常：${roadCount}`);

  if (!BW.START_DATE || BW.START_DATE.year !== 524) errors.push('START_DATE 不是正光五年');
  if (!BW.UNIT_TYPES || !Object.keys(BW.UNIT_TYPES).length) errors.push('UNIT_TYPES 为空');
  if (!BW.MOVES || !Object.keys(BW.MOVES).length) errors.push('MOVES 为空');

  return errors;
}

if (require.main === module) {
  const { BW } = loadWorld();
  const errors = validateData(BW);
  if (errors.length) {
    console.error(`数据校验失败：${errors.length}`);
    errors.slice(0, 30).forEach((e) => console.error(' - ' + e));
    process.exit(1);
  }
  console.log(`数据校验通过：${BW.CITIES.length} 城，${Object.keys(BW.FACTIONS).length} 势力，${Object.keys(BW.TOWNS).length} 镇。`);
}

module.exports = { validateData };
