// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  pfdAdjustFunctionRequirementHeadingLevels,
  pfdBuildFunctionCardsMarkdown,
} from '../vue/phoenix-function-develop/domain/PfdFunctionCardsMarkdownExport.ts';

test('Pfd 功能卡片 Markdown：保留 Legacy 四列表格、评估回退与需求标题层级', () => {
  const output = pfdBuildFunctionCardsMarkdown([{
    id: 7,
    function: '参数化约束求解器',
    targetYear: 2026,
    developGroup: 'CAE',
    tag: '核心',
    competitor: 'CATIA',
    clientGroup: '参数化建模',
    phase: '2期',
    adoptedEvaluationId: 9,
    personMonths: 8,
    outsourceCost: 120000,
    remark: '保持 Legacy 文本',
    requirementDetail: '# 一级需求\n\n## 二级需求',
  }]);
  assert.match(output, /^# 需求文档\n\n## 7\. 参数化约束求解器/m);
  assert.match(output, /\| 阶段 \| 2期 \| 评估人 \| 评估ID: 9 \|/);
  assert.match(output, /\| 人月数 \| 8人月 \| 外包费用 \| 12\.0万元 \|/);
  assert.match(output, /#### 一级需求\n\n##### 二级需求/);
});

test('Pfd 功能卡片 Markdown：无标题需求原样保留，空集只生成文档标题', () => {
  assert.equal(pfdAdjustFunctionRequirementHeadingLevels('普通正文'), '普通正文');
  assert.equal(pfdBuildFunctionCardsMarkdown([]), '# 需求文档\n\n');
});
