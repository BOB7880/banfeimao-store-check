#!/usr/bin/env node
/* 命令行版体检：node cli.cjs "文案内容" 或 node cli.cjs < 文案.txt */
const { check } = require('./engine.js');
const arg = process.argv.slice(2).join(' ');
const text = arg || require('fs').readFileSync(0, 'utf8');
const r = check(text);
console.log('判定：' + r.verdict + '（' + r.score + ' / 100）');
r.items.forEach(i => console.log((i.ok ? '  ✓ ' : '  ✗ ') + i.name + ' — ' + i.detail));
if (r.reasons.length) { console.log('理由：'); r.reasons.forEach(x => console.log('  - ' + x)); }
if (r.fixes.length) { console.log('改法：'); r.fixes.forEach(x => console.log('  - ' + x)); }
