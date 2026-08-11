export type PfdExcelCell = {
  alignment: unknown;
  fill: unknown;
  font: unknown;
};

declare const pfdExcel: {
  Workbook: new () => any;
};

export default pfdExcel;
