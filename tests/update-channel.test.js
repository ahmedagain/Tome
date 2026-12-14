'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { compare, eligibleReleases } = require('../main/updates');

const releases = [
  { tag_name: 'v1.1.0' },
  { tag_name: 'v1.2.0-beta.1', prerelease: true },
  { tag_name: 'v1.3.0', prerelease: true },
  { tag_name: 'v9.0.0garbage' },
  { tag_name: 'v2.0.0', draft: true },
  { tag_name: 'v1.4.0-01' },
  { tag_name: 'v1.5.0-beta..1' },
];

test('stable Tome excludes draft, malformed and prerelease tags', () => {
  assert.deepEqual(eligibleReleases(releases, '1.0.0').map(r => r.tag_name), ['v1.1.0']);
});
test('existing preview builds can still find prereleases', () => {
  assert.deepEqual(eligibleReleases(releases, '0.1.2').map(r => r.tag_name),
    ['v1.1.0', 'v1.2.0-beta.1', 'v1.3.0']);
});
test('numeric prerelease ordering', () => {
  assert.ok(compare('1.0.0-beta.10', '1.0.0-beta.2') > 0);
});
test('stable wins over release candidate', () => {
  assert.ok(compare('1.0.0', '1.0.0-rc.1') > 0);
});
test('build metadata does not affect precedence', () => {
  assert.equal(compare('1.0.0+ci.1', '1.0.0'), 0);
});
test('unrecognised installed version does not select an update', () => {
  assert.deepEqual(eligibleReleases(releases, 'garbage'), []);
});

test('alpha builds accept subsequent alpha/beta and genuine stable releases', () => {
  const tags = [
    { tag_name: 'v1.0.0', prerelease: true },
    { tag_name: 'v1.0.0-alpha.2', prerelease: true },
    { tag_name: 'v1.0.0-beta.1', prerelease: true },
    { tag_name: 'v1.0.0', prerelease: false },
  ];
  assert.deepEqual(eligibleReleases(tags, '1.0.0-alpha.1'), tags.slice(1));
  assert.ok(compare('1.0.0-alpha.2', '1.0.0-alpha.1') > 0);
  assert.ok(compare('1.0.0-beta.1', '1.0.0-alpha.2') > 0);
  assert.ok(compare('1.0.0', '1.0.0-beta.1') > 0);
});

test('explicit alpha skips ambiguous preview tags but accepts newer alphas and stable',()=> {
  const list=[{tag_name:'v1.0.0',prerelease:true},{tag_name:'v1.1.0-alpha.2',prerelease:true},{tag_name:'v1.1.0',prerelease:false}];
  assert.deepEqual(eligibleReleases(list,'1.1.0-alpha.1'),list.slice(1));
  assert.ok(compare('1.1.0-alpha.2','1.1.0-alpha.1')>0);
});

test('numeric 1.1.1 preview is explicit without exposing previews to stable builds',()=>{
  const a=[{tag_name:'v1.1.1',prerelease:true},{tag_name:'v1.2.0-beta.1',prerelease:true},{tag_name:'v1.2.0',prerelease:false}];
  assert.deepEqual(eligibleReleases(a,'1.1.0-alpha.1'),a);
  assert.deepEqual(eligibleReleases(a,'1.1.1'),a);
  assert.deepEqual(eligibleReleases(a,'1.0.0'),a.slice(2));
});

test('v1.1.1 previews can see the v1.1.2 controller patch while stable excludes it',()=>{
  const list=[{tag_name:'v1.1.2',prerelease:true},{tag_name:'v1.2.0',prerelease:false}];
  assert.deepEqual(eligibleReleases(list,'1.1.1'),list);
  assert.deepEqual(eligibleReleases(list,'1.1.0-alpha.1'),list);
  assert.deepEqual(eligibleReleases(list,'1.0.0'),list.slice(1));
});
