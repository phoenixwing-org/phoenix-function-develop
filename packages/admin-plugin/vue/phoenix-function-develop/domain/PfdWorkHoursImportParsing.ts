// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

export interface PfdWorkHoursExcelDateCell {
  numFmt?: string | null;
}

export interface PfdWorkHoursImportRow {
  values?: readonly unknown[] | null;
  cells?: readonly (PfdWorkHoursExcelDateCell | null | undefined)[] | null;
}

export interface PfdWorkHoursImportColumnIndexes {
  monthIndex: number;
  nameIndex: number;
  hoursIndex: number;
  functionIdIndex: number;
}

export interface PfdWorkHoursImportedRecord {
  workDate: string;
  userName: string;
  hours: number;
  functionId: number;
}

/**
 * Formats the date cell exactly as the existing work-hours Excel importer.
 */
export function pfdFormatWorkHoursExcelDate(
  cell: PfdWorkHoursExcelDateCell | null | undefined,
  value: unknown,
): string {
  if (value instanceof Date) {
    const pfdYear = value.getFullYear();
    const pfdMonth = value.getMonth() + 1;
    const pfdDay = value.getDate();
    return `${pfdYear}年${pfdMonth}月${pfdDay}日`;
  }

  if (typeof value === 'number') {
    const pfdIsDateFormat = cell && cell.numFmt && (
      cell.numFmt.includes('yyyy')
      || cell.numFmt.includes('mm')
      || cell.numFmt.includes('dd')
      || cell.numFmt.includes('m/d')
      || cell.numFmt.includes('y/m')
    );

    if (pfdIsDateFormat || (value >= 1 && value <= 1_000_000)) {
      const pfdExcelEpoch = new Date(1899, 11, 30);
      const pfdDate = new Date(
        pfdExcelEpoch.getTime() + (value - 1) * 24 * 60 * 60 * 1000,
      );
      const pfdYear = pfdDate.getFullYear();
      const pfdMonth = pfdDate.getMonth() + 1;
      const pfdDay = pfdDate.getDate();
      return `${pfdYear}年${pfdMonth}月${pfdDay}日`;
    }

    return String(value);
  }

  if (typeof value === 'string') {
    return value.trim();
  }

  if (typeof value === 'object' && value !== null) {
    if ('text' in value) {
      return String(value.text || '').trim();
    }
    if ('richText' in value) {
      return String(value.richText || '').trim();
    }
  }

  return String(value || '').trim();
}

/**
 * Parses one work-hours row while preserving the importer's existing coercion rules.
 */
export function pfdParseWorkHoursImportRow(
  row: PfdWorkHoursImportRow | null | undefined,
  columnIndexes: PfdWorkHoursImportColumnIndexes,
): PfdWorkHoursImportedRecord | null {
  if (!row?.values || row.values.length === 0) {
    return null;
  }

  const pfdGetCellValue = (index: number): unknown => {
    if (index === -1) {
      return null;
    }
    return row.values?.[index];
  };

  const pfdGetCell = (index: number): PfdWorkHoursExcelDateCell | null | undefined => {
    if (index === -1) {
      return null;
    }
    return row.cells?.[index];
  };

  const pfdDateCellValue = pfdGetCellValue(columnIndexes.monthIndex);
  const pfdWorkDate = pfdFormatWorkHoursExcelDate(
    pfdGetCell(columnIndexes.monthIndex),
    pfdDateCellValue,
  );

  const pfdNameCellValue = pfdGetCellValue(columnIndexes.nameIndex);
  const pfdUserName = typeof pfdNameCellValue === 'object'
    && pfdNameCellValue !== null
    && 'text' in pfdNameCellValue
    ? String(pfdNameCellValue.text || '').trim()
    : String(pfdNameCellValue || '').trim();

  const pfdHoursCellValue = pfdGetCellValue(columnIndexes.hoursIndex);
  const pfdHoursString = typeof pfdHoursCellValue === 'object'
    && pfdHoursCellValue !== null
    && 'text' in pfdHoursCellValue
    ? String(pfdHoursCellValue.text || '')
    : String(pfdHoursCellValue || '');
  const pfdHours = parseFloat(pfdHoursString) || 0;

  const pfdFunctionIdCellValue = columnIndexes.functionIdIndex !== -1
    ? pfdGetCellValue(columnIndexes.functionIdIndex)
    : null;
  const pfdFunctionIdString = typeof pfdFunctionIdCellValue === 'object'
    && pfdFunctionIdCellValue !== null
    && 'text' in pfdFunctionIdCellValue
    ? String(pfdFunctionIdCellValue.text || '')
    : String(pfdFunctionIdCellValue || '0');
  const pfdFunctionId = parseInt(pfdFunctionIdString) || 0;

  if (!pfdWorkDate || !pfdUserName || pfdHours <= 0) {
    return null;
  }

  return {
    workDate: pfdWorkDate,
    userName: pfdUserName,
    hours: pfdHours,
    functionId: pfdFunctionId,
  };
}
