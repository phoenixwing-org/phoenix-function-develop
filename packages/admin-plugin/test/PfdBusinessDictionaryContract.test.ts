import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import {
  PFD_BUSINESS_DICTIONARY_CATALOG,
  PFD_BUSINESS_DICTIONARY_TYPE_KEYS,
  pfdFormatBusinessDictionaryValue,
} from '../vue/phoenix-function-develop/domain/PfdBusinessDictionaryCatalog.ts';

type ManifestContribution = {
  id: string;
  typeKey: string;
  retainOnUninstall: boolean;
  items: Array<{ value: string; name: string; tags?: string[] }>;
};

const manifestUrl = new URL('../manifest.json', import.meta.url);

test('Pfd 业务字典：manifest 与前端 fallback 使用同一组 Legacy 稳定值', async () => {
  const manifest = JSON.parse(await readFile(manifestUrl, 'utf8')) as {
    hostReuse: string[];
    dictionaryContributions: ManifestContribution[];
  };
  assert.ok(manifest.hostReuse.includes('dictionary'));
  assert.deepEqual(
    PFD_BUSINESS_DICTIONARY_TYPE_KEYS,
    [
      'phoenix-function-develop.tag',
      'phoenix-function-develop.competitor',
      'phoenix-function-develop.client-group',
      'phoenix-function-develop.develop-group',
      'phoenix-function-develop.phase',
    ],
  );
  assert.equal(manifest.dictionaryContributions.length, PFD_BUSINESS_DICTIONARY_TYPE_KEYS.length);

  for (const definition of Object.values(PFD_BUSINESS_DICTIONARY_CATALOG)) {
    const contribution = manifest.dictionaryContributions.find(item => item.typeKey === definition.typeKey);
    assert.ok(contribution, `缺少 ${definition.typeKey}`);
    assert.equal(contribution.id, `phoenix-function-develop-${definition.typeKey.split('.').at(-1)}`);
    assert.equal(contribution.retainOnUninstall, true);
    assert.deepEqual(
      contribution.items.map(item => item.value),
      definition.items.map(item => item.value),
      `${definition.typeKey} stable values`,
    );
    assert.deepEqual(
      contribution.items.map(item => item.name),
      definition.items.map(item => item.label),
      `${definition.typeKey} labels`,
    );
  }
  assert.deepEqual(
    manifest.dictionaryContributions[0].items.map(item => item.tags),
    PFD_BUSINESS_DICTIONARY_CATALOG.tag.items.map(item => item.tags),
  );
});

test('Pfd 业务字典：界面显示 Host label，未知历史值保留稳定 value', () => {
  const items = [
    { value: 'core', label: '核心', source: 'host' as const },
    { value: 'legacy-custom', label: 'legacy-custom', source: 'observed-history' as const },
  ];
  assert.equal(pfdFormatBusinessDictionaryValue(items, 'core'), '核心');
  assert.equal(pfdFormatBusinessDictionaryValue(items, 'unknown-history'), 'unknown-history');
  assert.equal(pfdFormatBusinessDictionaryValue(items, ''), '-');
});
