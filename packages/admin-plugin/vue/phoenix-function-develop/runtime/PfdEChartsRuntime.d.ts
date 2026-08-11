export type PfdEChart = {
  dispose(): void;
  resize(): void;
  setOption(options: unknown): void;
};

declare const pfdECharts: {
  init(element: HTMLElement): PfdEChart;
  graphic: {
    LinearGradient: new (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      colorStops: Array<{ offset: number; color: string }>,
    ) => unknown;
  };
};

export default pfdECharts;
