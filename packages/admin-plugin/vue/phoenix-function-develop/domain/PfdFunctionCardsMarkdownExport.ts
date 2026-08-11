// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import type { PfdFunctionQueryItem } from './PfdFunctionQuery';

export type PfdFunctionCardsMarkdownItem = PfdFunctionQueryItem & {
  remark?: string;
};

/** Legacy 导出把需求内标题整体下移，避免与功能标题混级。 */
export function pfdAdjustFunctionRequirementHeadingLevels(markdown: string): string {
  if (!markdown || !markdown.trim()) return markdown;
  const headingRegex = /^(#{1,6})\s+(.+)$/;
  const levels = markdown.split('\n')
    .map(line => line.match(headingRegex)?.[1]?.length)
    .filter((level): level is number => level !== undefined);
  if (!levels.length) return markdown;
  const offset = 4 - Math.min(...levels);
  if (offset <= 0) return markdown;
  return markdown.split('\n').map((line) => {
    const match = line.match(headingRegex);
    return match ? `${'#'.repeat(match[1].length + offset)} ${match[2]}` : line;
  }).join('\n');
}

/**
 * 保持 Legacy FunctionCards 的 Markdown 文档结构；调用者只负责下载字节，
 * 筛选/排序结果必须在调用前由 PfdFunctionQuery 生成。
 */
export function pfdBuildFunctionCardsMarkdown(items: readonly PfdFunctionCardsMarkdownItem[]): string {
  let markdown = '# 需求文档\n\n';
  items.forEach((item, index) => {
    markdown += `## ${item.id}. ${item.function || `功能${item.id}`}\n\n`;
    markdown += '### 基本信息\n\n';
    const rows = [
      ['ID', item.id ? String(item.id) : '-', '目标年份', item.targetYear ? `${item.targetYear}年` : '-'],
      ['开发分组', item.developGroup || '-', '类型', item.tag || '-'],
      ['对标软件', item.competitor || '-', '自定义分组', item.clientGroup || '-'],
      ['阶段', item.phase || '-', '评估人', item.adoptedEvaluator || (item.adoptedEvaluationId && item.adoptedEvaluationId > 0 ? `评估ID: ${item.adoptedEvaluationId}` : '-')],
      ['人月数', item.personMonths ? `${item.personMonths}人月` : '-', '外包费用', item.outsourceCost && item.outsourceCost > 0 ? `${(item.outsourceCost / 10000).toFixed(1)}万元` : '-'],
    ];
    markdown += '| 字段 | 值 | 字段 | 值 |\n|------|-----|------|-----|\n';
    rows.forEach(row => { markdown += `| ${row.join(' | ')} |\n`; });
    markdown += '\n';
    if (item.remark?.trim()) markdown += `### 备注\n\n${item.remark}\n\n`;
    if (item.requirementDetail?.trim()) markdown += `### 需求详情\n\n${pfdAdjustFunctionRequirementHeadingLevels(item.requirementDetail)}\n\n`;
    if (index < items.length - 1) markdown += '---\n\n';
  });
  return markdown;
}
