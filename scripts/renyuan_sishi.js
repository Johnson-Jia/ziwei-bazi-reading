#!/usr/bin/env node
/**
 * 人元分日司令（月令用事之神）—— [古诀]·滴天髓·月令章 + 渊海子平·人元司事
 *
 * 原理：月支藏干按节气内天数分段"值班"，出生日轮到谁值班谁即"司令之神"。
 * 用途：定格真伪(透干+司令=聚得真最高级)/旺衰微调/真神假神判定（宅向两层）。
 * 数据：data/renyuan_sishi.json（主表渊海子平，参校通会/真诠，版本差异见 _variants）
 *
 * 用法：
 *   const { shiLingOfSolar } = require('./renyuan_sishi');
 *   shiLingOfSolar(SolarTime.fromYmdHms(1993,10,20,22,0,0))
 *   // → { zhi:'戌', jieqi:'寒露', daysAfter:12, ling:'丁', boundary:false }
 *   // 交界日(段末1-2日)输出 boundary:true 与 lingNext(下一值班之神)
 */
'use strict';
const path = require('path');
const DATA = require(path.join(__dirname, '..', 'data', 'renyuan_sishi.json'));
const { SolarTime } = require(path.join(__dirname, 'vendor/tyme4ts/dist/lib/index.cjs'));

const ZHI_OF_JIEQI = {};   // 节名 → 月支
Object.entries(DATA.table).forEach(([zhi, v]) => { ZHI_OF_JIEQI[v.jieqi] = zhi; });
const TERM_OF_ZHI = {};    // 月支 → 节名
Object.entries(DATA.table).forEach(([zhi, v]) => { TERM_OF_ZHI[zhi] = v.jieqi; });

/** 从出生日往前逐日找"当月之节"的起点日（getTerm 返回所处节气名，回溯至命中目标节） */
function findJieStartDay(st, jieName) {
  for (let back = 0; back <= 34; back++) {
    const d = SolarTime.fromYmdHms(st.getYear(), st.getMonth(), st.getDay() - back, 12, 0, 0);
    if (d.getTerm().getName() === jieName) {
      // 该日即节当天或节后首日——继续确认前一日不是此节（找到节的当天）
      const prev = SolarTime.fromYmdHms(st.getYear(), st.getMonth(), st.getDay() - (back + 1), 12, 0, 0);
      if (prev.getTerm().getName() !== jieName) return d; // back 即距节天数
    }
  }
  return null;
}

/** 核心：出生 SolarTime → 分日司令 */
function shiLingOfSolar(st) {
  // 月支由当前所处"节"决定：从 getTerm 取节名（中气则回溯）
  let jieName = st.getTerm().getName();
  if (!ZHI_OF_JIEQI[jieName]) {
    // getTerm 给了中气（如霜降）——回溯找最近的"节"
    for (let back = 1; back <= 34; back++) {
      const d = SolarTime.fromYmdHms(st.getYear(), st.getMonth(), st.getDay() - back, 12, 0, 0);
      const n = d.getTerm().getName();
      if (ZHI_OF_JIEQI[n]) { jieName = n; break; }
    }
  }
  const zhi = ZHI_OF_JIEQI[jieName];
  if (!zhi) return null;
  // 距节天数
  let daysAfter = -1;
  for (let back = 0; back <= 34; back++) {
    const d = SolarTime.fromYmdHms(st.getYear(), st.getMonth(), st.getDay() - back, 12, 0, 0);
    if (d.getTerm().getName() === jieName) {
      const prev = SolarTime.fromYmdHms(st.getYear(), st.getMonth(), st.getDay() - (back + 1), 12, 0, 0);
      if (prev.getTerm().getName() !== jieName) { daysAfter = back; break; }
    }
  }
  if (daysAfter < 0) return null;
  // 查表分段
  const segs = DATA.table[zhi].segments;
  let acc = 0, ling = null, lingNext = null, idx = 0, boundary = false;
  for (let i = 0; i < segs.length; i++) {
    const end = acc + segs[i].days;
    if (daysAfter < end) {
      ling = segs[i].gan; idx = i;
      boundary = (end - daysAfter <= 1) && i + 1 < segs.length;
      if (boundary) lingNext = segs[i + 1].gan;
      break;
    }
    acc = end;
  }
  return { zhi, jieqi: jieName, daysAfter, ling, lingIndex: idx, boundary, lingNext, total: segs.reduce((s, x) => s + x.days, 0) };
}

module.exports = { shiLingOfSolar, DATA, ZHI_OF_JIEQI, TERM_OF_ZHI };

// CLI: node renyuan_sishi.js Y M D
if (require.main === module) {
  const [Y, M, D] = process.argv.slice(2).map(Number);
  if (Y && M && D) {
    const r = shiLingOfSolar(SolarTime.fromYmdHms(Y, M, D, 12, 0, 0));
    console.log(JSON.stringify(r));
  } else {
    console.error('用法: node renyuan_sishi.js <Y> <M> <D>   # 查出生日的分日司令');
  }
}
