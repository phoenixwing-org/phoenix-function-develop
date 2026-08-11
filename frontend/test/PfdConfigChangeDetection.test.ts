// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  pfdBuildConfigChanges,
  pfdHasImportedConfigModifications,
  pfdHasNonDefaultConfig,
  pfdPrepareImportedConfig,
  type PfdConfigChangeDetectionInput,
} from '../src/domain/PfdConfigChangeDetection.ts';

function pfdCreateEmptyConfig(): PfdConfigChangeDetectionInput {
  return {
    company: { name: '', author: '', owner: '' },
    panorama: { title: '', subtitle: '' },
    clientGroups: [],
    competitors: [],
    tags: [],
    developGroups: [],
    phases: [],
    tagIcons: [],
    yearColors: [],
    functionListColumns: undefined,
  };
}

test('PfdConfigChangeDetection：完全空配置保留 undefined 返回语义', () => {
  assert.equal(pfdHasNonDefaultConfig(pfdCreateEmptyConfig()), undefined);
});

test('PfdConfigChangeDetection：空列数组返回 false，null 列配置兼容为空', () => {
  assert.equal(
    pfdHasNonDefaultConfig({
      ...pfdCreateEmptyConfig(),
      functionListColumns: [],
    }),
    false,
  );
  assert.equal(
    pfdHasNonDefaultConfig({
      ...pfdCreateEmptyConfig(),
      functionListColumns: null,
    }),
    undefined,
  );
});

test('PfdConfigChangeDetection：五个文本字段逐项触发且不裁剪空格', () => {
  const pfdTextCases: Array<{
    pfdCompany?: PfdConfigChangeDetectionInput['company'];
    pfdPanorama?: PfdConfigChangeDetectionInput['panorama'];
  }> = [
    { pfdCompany: { name: '宇宙科技', author: '', owner: '' } },
    { pfdCompany: { name: '', author: '作者', owner: '' } },
    { pfdCompany: { name: '', author: '', owner: '所有者' } },
    { pfdPanorama: { title: '全景图', subtitle: '' } },
    { pfdPanorama: { title: '', subtitle: ' ' } },
  ];

  for (const pfdTextCase of pfdTextCases) {
    const pfdConfig = pfdCreateEmptyConfig();
    if (pfdTextCase.pfdCompany) {
      pfdConfig.company = pfdTextCase.pfdCompany;
    }
    if (pfdTextCase.pfdPanorama) {
      pfdConfig.panorama = pfdTextCase.pfdPanorama;
    }
    assert.equal(pfdHasNonDefaultConfig(pfdConfig), true);
  }
});

test('PfdConfigChangeDetection：缺失公司子字段沿用非空判断', () => {
  assert.equal(
    pfdHasNonDefaultConfig({
      ...pfdCreateEmptyConfig(),
      company: {},
    }),
    true,
  );
});

test('PfdConfigChangeDetection：七个业务数组和列配置只按长度触发', () => {
  const pfdArrayKeys = [
    'clientGroups',
    'competitors',
    'tags',
    'developGroups',
    'phases',
    'tagIcons',
    'yearColors',
    'functionListColumns',
  ] as const;

  for (const pfdArrayKey of pfdArrayKeys) {
    const pfdConfig = pfdCreateEmptyConfig();
    pfdConfig[pfdArrayKey] = [{ nested: { ignored: true } }];
    assert.equal(pfdHasNonDefaultConfig(pfdConfig), true, pfdArrayKey);
  }
});

test('PfdConfigChangeDetection：宽度、对比度和未知字段不参与判断', () => {
  const pfdConfig = {
    ...pfdCreateEmptyConfig(),
    panorama: {
      title: '',
      subtitle: '',
      width: 3200,
      contrastThreshold: 0.99,
      unknown: 'ignored',
    },
    unknownRoot: ['ignored'],
  };

  assert.equal(pfdHasNonDefaultConfig(pfdConfig), undefined);
});

test('PfdConfigChangeDetection：判断过程不修改输入', () => {
  const pfdConfig = {
    ...pfdCreateEmptyConfig(),
    tags: ['CAD'],
  };
  const pfdSnapshot = structuredClone(pfdConfig);

  pfdHasNonDefaultConfig(pfdConfig);

  assert.deepEqual(pfdConfig, pfdSnapshot);
});

test('PfdConfigChangeDetection：空配置配合任意 falsy 基线均无差异', () => {
  for (const pfdBaseline of [null, undefined, false, 0, Number.NaN, 0n, '']) {
    assert.deepEqual(pfdBuildConfigChanges(pfdCreateEmptyConfig(), pfdBaseline), []);
  }
});

test('PfdConfigChangeDetection：无基线且存在非默认值时只返回固定提示', () => {
  assert.deepEqual(
    pfdBuildConfigChanges({
      ...pfdCreateEmptyConfig(),
      tags: ['CAD'],
    }, null),
    [{
      key: 'hint',
      label: '提示',
      oldValue: '数据库状态未知',
      newValue: '请先点击"拉取配置"获取数据库状态',
    }],
  );
});

test('PfdConfigChangeDetection：有基线时固定十项顺序和标签保持不变', () => {
  const pfdBaseline = {
    company: { name: '旧公司' },
    panorama: { title: '旧标题' },
    clientGroups: ['旧客户组'],
    competitors: ['旧竞品'],
    tags: ['旧标签'],
    developGroups: ['旧开发组'],
    phases: ['旧阶段'],
    tagIcons: [{ tag: '旧', icon: 'old' }],
    yearColors: [{ year: 2025, color: '#000000' }],
    functionListColumns: [{ prop: 'old' }],
  };
  const pfdCurrent = {
    company: { name: '新公司', author: '', owner: '' },
    panorama: { title: '新标题', subtitle: '' },
    clientGroups: ['新客户组'],
    competitors: ['新竞品'],
    tags: ['新标签'],
    developGroups: ['新开发组'],
    phases: ['新阶段'],
    tagIcons: [{ tag: '新', icon: 'new' }],
    yearColors: [{ year: 2026, color: '#ffffff' }],
    functionListColumns: [{ prop: 'new' }],
  };

  const pfdChanges = pfdBuildConfigChanges(pfdCurrent, pfdBaseline);

  assert.deepEqual(
    pfdChanges.map(({ key, label }) => ({ key, label })),
    [
      { key: 'company', label: '公司信息' },
      { key: 'panorama', label: '全景图配置' },
      { key: 'clientGroups', label: '自定义分组' },
      { key: 'competitors', label: '对标软件' },
      { key: 'tags', label: '标签' },
      { key: 'developGroups', label: '开发分组' },
      { key: 'phases', label: '阶段' },
      { key: 'tagIcons', label: '标签图标' },
      { key: 'yearColors', label: '年份颜色' },
      { key: 'functionListColumns', label: '列显示配置' },
    ],
  );
  assert.deepEqual(pfdChanges[0], {
    key: 'company',
    label: '公司信息',
    oldValue: 'name: 旧公司',
    newValue: 'name: 新公司',
  });
  assert.deepEqual(pfdChanges[7], {
    key: 'tagIcons',
    label: '标签图标',
    oldValue: '1 项',
    newValue: '1 项',
  });
});

test('PfdConfigChangeDetection：对象键序和数组顺序继续按 JSON 严格比较', () => {
  const pfdCurrent = pfdCreateEmptyConfig();
  const pfdBaseline = structuredClone(pfdCurrent);
  pfdBaseline.company = { author: '', name: '', owner: '' };
  pfdBaseline.tags = ['B', 'A'];
  pfdCurrent.tags = ['A', 'B'];

  assert.deepEqual(
    pfdBuildConfigChanges(pfdCurrent, pfdBaseline).map((pfdChange) => pfdChange.key),
    ['company', 'tags'],
  );
});

test('PfdConfigChangeDetection：只比较固定十项并忽略未知顶层字段', () => {
  const pfdCurrent = {
    ...pfdCreateEmptyConfig(),
    pfdUnknown: 'current',
  };
  const pfdBaseline = {
    ...structuredClone(pfdCreateEmptyConfig()),
    pfdUnknown: 'baseline',
  };

  assert.deepEqual(pfdBuildConfigChanges(pfdCurrent, pfdBaseline), []);
});

test('PfdConfigChangeDetection：JSON 序列化异常不被吞掉', () => {
  const pfdCurrent = pfdCreateEmptyConfig();
  const pfdBaseline = structuredClone(pfdCurrent);
  const pfdCyclicCompany: Record<string, unknown> = {};
  pfdCyclicCompany.self = pfdCyclicCompany;
  pfdBaseline.company = pfdCyclicCompany;

  assert.throws(() => pfdBuildConfigChanges(pfdCurrent, pfdBaseline), TypeError);
});

test('PfdConfigChangeDetection：差异构建不修改当前值或基线', () => {
  const pfdCurrent = {
    ...pfdCreateEmptyConfig(),
    tags: ['当前'],
  };
  const pfdBaseline = {
    ...pfdCreateEmptyConfig(),
    tags: ['基线'],
  };
  const pfdCurrentSnapshot = structuredClone(pfdCurrent);
  const pfdBaselineSnapshot = structuredClone(pfdBaseline);

  pfdBuildConfigChanges(pfdCurrent, pfdBaseline);

  assert.deepEqual(pfdCurrent, pfdCurrentSnapshot);
  assert.deepEqual(pfdBaseline, pfdBaselineSnapshot);
});

test('PfdConfigChangeDetection：导入归一化固定十项顺序且每次新建默认对象和数组', () => {
  const pfdFirst = pfdPrepareImportedConfig({});
  const pfdSecond = pfdPrepareImportedConfig({});

  assert.deepEqual(Object.keys(pfdFirst), [
    'company',
    'panorama',
    'clientGroups',
    'competitors',
    'tags',
    'developGroups',
    'phases',
    'tagIcons',
    'yearColors',
    'functionListColumns',
  ]);
  assert.deepEqual(pfdFirst, {
    company: { name: '', author: '', owner: '' },
    panorama: { title: '', subtitle: '', width: 1400, contrastThreshold: 0.4 },
    clientGroups: [],
    competitors: [],
    tags: [],
    developGroups: [],
    phases: [],
    tagIcons: [],
    yearColors: [],
    functionListColumns: undefined,
  });
  assert.notEqual(pfdFirst.company, pfdSecond.company);
  assert.notEqual(pfdFirst.panorama, pfdSecond.panorama);
  for (const pfdKey of [
    'clientGroups',
    'competitors',
    'tags',
    'developGroups',
    'phases',
    'tagIcons',
    'yearColors',
  ] as const) {
    assert.notEqual(pfdFirst[pfdKey], pfdSecond[pfdKey], pfdKey);
  }
});

test('PfdConfigChangeDetection：导入十项继续使用逻辑或回退且空列转为 undefined', () => {
  const pfdPrepared = pfdPrepareImportedConfig({
    company: false,
    panorama: 0,
    clientGroups: '',
    competitors: null,
    tags: undefined,
    developGroups: Number.NaN,
    phases: false,
    tagIcons: 0,
    yearColors: '',
    functionListColumns: null,
  });

  assert.deepEqual(pfdPrepared, pfdPrepareImportedConfig({}));
});

test('PfdConfigChangeDetection：导入保留 truthy 弱类型和引用并忽略未知字段', () => {
  const pfdCompany = { name: '公司' };
  const pfdTags = ['CAD'];
  const pfdColumns = { pfdWeak: true };
  const pfdPrepared = pfdPrepareImportedConfig({
    company: pfdCompany,
    panorama: '弱类型全景图',
    clientGroups: 1,
    competitors: true,
    tags: pfdTags,
    developGroups: { pfdWeak: true },
    phases: '阶段',
    tagIcons: 2,
    yearColors: true,
    functionListColumns: pfdColumns,
    pfdUnknown: '忽略',
  });
  const pfdPreparedRecord = pfdPrepared as unknown as Record<string, unknown>;

  assert.equal(pfdPrepared.company, pfdCompany);
  assert.equal(pfdPrepared.tags, pfdTags);
  assert.equal(pfdPreparedRecord.functionListColumns, pfdColumns);
  assert.equal(pfdPreparedRecord.panorama, '弱类型全景图');
  assert.equal(pfdPreparedRecord.clientGroups, 1);
  assert.equal('pfdUnknown' in pfdPreparedRecord, false);
});

test('PfdConfigChangeDetection：任意 falsy 基线只检查补列前导入配置', () => {
  const pfdImported = pfdPrepareImportedConfig({});
  const pfdCurrentAfterColumnCompletion: Record<string, unknown> = {
    ...pfdImported,
    functionListColumns: [{ prop: 'function' }],
  };
  pfdCurrentAfterColumnCompletion.pfdSelf = pfdCurrentAfterColumnCompletion;

  for (const pfdBaseline of [null, undefined, false, 0, Number.NaN, 0n, '']) {
    assert.equal(
      pfdHasImportedConfigModifications(
        pfdImported,
        pfdCurrentAfterColumnCompletion,
        pfdBaseline,
      ),
      undefined,
    );
  }
  assert.equal(
    pfdHasImportedConfigModifications(
      pfdPrepareImportedConfig({ tags: ['CAD'] }),
      {},
      null,
    ),
    true,
  );
});

test('PfdConfigChangeDetection：有基线时只比较补列后的当前配置', () => {
  const pfdImported = pfdPrepareImportedConfig({ tags: ['导入值'] });
  const pfdCurrent = {
    ...pfdPrepareImportedConfig({}),
    functionListColumns: [{ prop: 'function' }],
  };
  const pfdBaseline = structuredClone(pfdCurrent);

  assert.equal(
    pfdHasImportedConfigModifications(pfdImported, pfdCurrent, pfdBaseline),
    false,
  );
  pfdCurrent.functionListColumns.push({ prop: 'outsourceCost' });
  assert.equal(
    pfdHasImportedConfigModifications(pfdImported, pfdCurrent, pfdBaseline),
    true,
  );
});

test('PfdConfigChangeDetection：有基线比较保留 JSON 的 NaN 和 undefined 语义', () => {
  const pfdImported = pfdPrepareImportedConfig({});

  assert.equal(
    pfdHasImportedConfigModifications(
      pfdImported,
      { value: Number.NaN, omitted: undefined },
      { value: null },
    ),
    false,
  );
  assert.equal(
    pfdHasImportedConfigModifications(
      pfdImported,
      [undefined, Number.NaN],
      [null, null],
    ),
    false,
  );
});

test('PfdConfigChangeDetection：有基线比较原样传播循环和 BigInt 序列化异常', () => {
  const pfdImported = pfdPrepareImportedConfig({});
  const pfdCyclic: Record<string, unknown> = {};
  pfdCyclic.self = pfdCyclic;

  assert.throws(
    () => pfdHasImportedConfigModifications(pfdImported, pfdCyclic, {}),
    TypeError,
  );
  assert.throws(
    () => pfdHasImportedConfigModifications(pfdImported, { value: 1n }, {}),
    TypeError,
  );
});

test('PfdConfigChangeDetection：导入准备和修改判定不修改输入或基线', () => {
  const pfdSource = {
    company: { name: '宇宙科技' },
    tags: ['CAD'],
  };
  const pfdSourceSnapshot = structuredClone(pfdSource);
  const pfdPrepared = pfdPrepareImportedConfig(pfdSource);
  const pfdBaseline = structuredClone(pfdPrepared);
  const pfdPreparedSnapshot = structuredClone(pfdPrepared);
  const pfdBaselineSnapshot = structuredClone(pfdBaseline);

  pfdHasImportedConfigModifications(pfdPrepared, pfdPrepared, pfdBaseline);

  assert.deepEqual(pfdSource, pfdSourceSnapshot);
  assert.deepEqual(pfdPrepared, pfdPreparedSnapshot);
  assert.deepEqual(pfdBaseline, pfdBaselineSnapshot);
});
