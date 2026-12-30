#!/usr/bin/env node
/**
 * 八字流年逐年断（命令行 JSON 输出）—— 核心逻辑见 bazi_core.js
 *
 * 用法:
 *   node bazi_liunian.js <Y> <M> <D> <H> <MIN> <男|女> [起年] [止年]
 *   无参数: 演示(通用示例) 2000-08-16 14:30 男，流年 2012-2035
 *
 * 生成 HTML 报告请用 gen_liunian_html.js（共用 bazi_core.js）
 */
const { analyze } = require('./bazi_core');

// ===== 运效力评估 [古诀]·滴天髓·岁运章 =====
// 「一运看十年切勿上下截看」「宁使天干生地支，弗使地支生天干；
//   天干生地支而荫厚，地支生天干而气泄」盖头(干克支)/截脚(支克干)减力。
const _GAN_WX = {甲:'木',乙:'木',丙:'火',丁:'火',戊:'土',己:'土',庚:'金',辛:'金',壬:'水',癸:'水'};
const _ZHI_WX = {子:'水',丑:'土',寅:'木',卯:'木',辰:'土',巳:'火',午:'火',未:'土',申:'金',酉:'金',戌:'土',亥:'水'};
const _SHENG = {木:'火',火:'土',土:'金',金:'水',水:'木'};
const _KE = {木:'土',土:'水',水:'火',火:'金',金:'木'};
function yunQuality(gz) {
  if (!gz || gz.length < 2) return null;
  const gw = _GAN_WX[gz[0]], zw = _ZHI_WX[gz[1]];
  // rank 为工程序标(1最优→4最差)仅示顺序; 原文只作定性(荫厚/气泄/减力),无数值——断命以 level 定性为准
  if (gw === zw) return { level: '同气', quality: '干支同气(如甲寅丙午)——效力最全，喜行首选', rank: 1 };
  if (_SHENG[gw] === zw) return { level: '干生支', quality: '天干生地支而荫厚——力落实地，次选', rank: 2 };
  if (_SHENG[zw] === gw) return { level: '支生干', quality: '地支生天干而气泄——力浮于上', rank: 3 };
  if (_KE[gw] === zw) return { level: '盖头', quality: '天干克地支(盖头,方向为通行子平定义,任氏原文仅言其名)——运力被削', rank: 4 };
  if (_KE[zw] === gw) return { level: '截脚', quality: '地支克天干(截脚,通行定义)——运力被削', rank: 4 };
  return { level: '未知', quality: '', rank: 0 };
}

const argv = process.argv.slice(2);
let Y, Mo, D, H, MIN, gender, startYear, endYear;
if (argv.length >= 6) {
  [Y, Mo, D, H, MIN] = argv.slice(0, 5).map(Number);
  gender = argv[5];
  startYear = argv[6] ? Number(argv[6]) : 1994;
  endYear = argv[7] ? Number(argv[7]) : 2075;
} else {
  Y=2000; Mo=8; D=16; H=14; MIN=30; gender='男'; startYear=2012; endYear=2035;
  console.error(`[demo] 未提供参数，使用演示(通用示例) 2000-08-16 14:30 男，流年 ${startYear}-${endYear}。用法见文件头。`);
}

const r = analyze(Y, Mo, D, H, MIN, gender, startYear, endYear);
r.engine = 'tyme4ts+liunian';
r.input = { solar: `${Y}-${Mo}-${D} ${H}:${MIN}`, gender, range: [startYear, endYear] };
r._model_note = '旺衰用简化三得模型；从格/调候/特殊格局须人工复核。verdict: 喜用年倾向吉、忌神年倾向凶(概率性)。yunQuality: 大运干支组合效力(滴天髓岁运章:同气>干生支荫厚>支生干气泄>盖头/截脚减力;rank为工程序标非原文数值,断命以level定性为准)。';
// 注入运效力：对每条流年的大运干支评估(同一大运重复计算幂等)
const _arr = Array.isArray(r) ? r : (r.liunian || r.years || null);
if (Array.isArray(_arr)) _arr.forEach(y => { if (y && y.dayun) y.yunQuality = yunQuality(y.dayun); });
console.log(JSON.stringify(r, null, 2));
