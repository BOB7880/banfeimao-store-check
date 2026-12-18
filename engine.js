/* 门店活动文案体检器 · 规则引擎（浏览器与命令行共用同一份） */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.StoreCheck = api;
})(typeof self !== 'undefined' ? self : globalThis, function () {
  'use strict';

  // 三秒能不能看懂：四个必答
  const MUST = [
    { key: 'place', name: '店在哪', re: /(路|街|巷|大道|广场|大厦|园区|门口|地铁|号|楼)/ },
    { key: 'when',  name: '什么时候', re: /(月|日|号|周|星期|今晚|明天|周末|点|时|即日起|起|至|止)/ },
    { key: 'what',  name: '到店能拿什么', re: /(免费|送|赠|立减|折扣|优惠|买一送一|体验价|特价|满减|半价|尝|礼|现烤|品鉴)/ },
    { key: 'act',   name: '凭什么现在去', re: /(到店|扫码|报名|预约|私信|来电|电话|点击|关注|进群|领取|限时|限量|限|前\d+)/ },
  ];

  // 红线词：医疗、绝对化
  const RED = [
    { re: /(最[好佳优强低高]|第一名|绝对|唯一|国家级|顶级|100%|百分百|永久|永不)/, why: '绝对化用语' },
    { re: /(根治|治愈|无副作用|药到病除|疗效|治疗|包治|神效)/, why: '医疗疗效承诺' },
    { re: /(永久免费|终身|包过|保过|稳赚|躺赚|保证)/, why: '承诺性用语' },
  ];

  // 优惠有没有写清条件
  const OFFER = /(免费|送|赠|立减|折扣|优惠|买一送一|体验价|特价|满减|半价|领|礼)/;
  const COND  = /(限时|限量|限人|每人|每单|每桌|前\s*\d+|每日\s*\d+|活动期间|截止|售完|仅限|凭)/;

  // 替客户做决定的风险：未说清按人还是按组
  const GIFT = /(赠|送|礼|随身镜|小样|体验装|到店送|到店领)/;
  const RULE  = /(每人|每组|每个|全家|按人|按组|不限|限领|一次|前\s*\d+\s*(位|名)|先到先得)/;

  // 形容词堆砌
  const ADJ = /(非常|超级|极致|完美|高端|优质|专业|正宗|顶级|绝佳|惊艳|独特|顶级|超值|重磅)/g;

  function has(t, re) { return re.test(t); }

  function check(text) {
    const t = (text || '').trim();
    const items = [];
    let score = 100;

    // 1) 三秒看懂
    const miss = MUST.filter(m => !has(t, m.re));
    if (miss.length === 0) {
      items.push({ name: '三秒能看懂', ok: true, detail: '地点、时间、到店能拿什么、凭什么现在去，四样都在' });
    } else {
      score -= miss.length * 12;
      items.push({
        name: '三秒能看懂', ok: false,
        detail: '缺：' + miss.map(m => m.name).join('、'),
      });
    }

    // 2) 红线
    const redHits = RED.filter(r => has(t, r.re));
    if (redHits.length === 0) {
      items.push({ name: '没有踩红线', ok: true, detail: '没发现绝对化或医疗疗效类用语' });
    } else {
      score -= 40;
      items.push({ name: '没有踩红线', ok: false, detail: '命中：' + redHits.map(r => r.why).join('、') });
    }

    // 3) 优惠条件
    if (has(t, OFFER)) {
      if (has(t, COND)) {
        items.push({ name: '优惠条件写清了', ok: true, detail: '有限时、限量或限人的条件' });
      } else {
        score -= 15;
        items.push({ name: '优惠条件写清了', ok: false, detail: '写了优惠，但没写限时、限量还是限人' });
      }
    } else {
      items.push({ name: '优惠条件写清了', ok: true, detail: '这条没有优惠，跳过' });
    }

    // 4) 赠品规则有没有说清按人还是按组
    if (has(t, GIFT) && !has(t, RULE)) {
      score -= 10;
      items.push({ name: '赠品规则写清了', ok: false, detail: '提到了送或赠，但没写清每人、每组还是限领一次' });
    } else {
      items.push({ name: '赠品规则写清了', ok: true, detail: '没有赠品，或已经写清按人还是按组' });
    }

    // 5) 形容词
    const adjs = t.match(ADJ) || [];
    if (adjs.length >= 3) {
      score -= 10;
      items.push({ name: '没有堆形容词', ok: false, detail: '出现了 ' + adjs.length + ' 个夸张形容词：' + [...new Set(adjs)].join('、') });
    } else {
      items.push({ name: '没有堆形容词', ok: true, detail: '形容词没有堆' });
    }

    // 判定
    let verdict;
    if (redHits.length) verdict = '不可发';
    else if (miss.length || items.some(i => !i.ok)) verdict = '必须改';
    else verdict = '可发';

    // 理由（最多三条，指到具体那一句）
    const reasons = [];
    if (redHits.length) reasons.push('出现' + redHits.map(r => r.why).join('、') + '，这条不能发。');
    if (miss.length) reasons.push('缺' + miss.map(m => m.name).join('、') + '，读者三秒内不知道该不该去。');
    if (has(t, OFFER) && !has(t, COND)) reasons.push('写了优惠但没写条件，容易被理解成随时都有。');
    if (has(t, GIFT) && !has(t, RULE)) reasons.push('没说清赠品按人还是按组，这是我们替客户做的决定。');
    if (adjs.length >= 3) reasons.push('形容词太多，删掉一半，留具体的东西。');

    // 改法
    const fixes = [];
    if (redHits.length) fixes.push('把绝对化和疗效的话删掉，只写能核对的事实。');
    if (miss.some(m => m.key === 'place')) fixes.push('补一句：店在哪（路名或地标）。');
    if (miss.some(m => m.key === 'when')) fixes.push('补一句：哪几天、几点到几点。');
    if (miss.some(m => m.key === 'what')) fixes.push('补一句：到店能拿到什么，写具体的。');
    if (miss.some(m => m.key === 'act')) fixes.push('补一句：现在怎么来（到店报一句、扫码、私信）。');
    if (has(t, OFFER) && !has(t, COND)) fixes.push('给优惠加个条件：限时、限量或限人。');
    if (has(t, GIFT) && !has(t, RULE)) fixes.push('写清赠品规则（每人 / 每组 / 限领一次），写不清就标待确认。');
    if (adjs.length >= 3) fixes.push('形容词删到三个以内，用数字和具体的物替代。');

    return { verdict, score: Math.max(0, score), items, reasons, fixes };
  }

  return { check, MUST, RED };
});
