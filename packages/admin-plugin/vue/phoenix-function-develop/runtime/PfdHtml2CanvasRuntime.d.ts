type PfdHtml2CanvasOptions = {
  backgroundColor?: string | null;
  height?: number;
  logging?: boolean;
  onclone?: (documentClone: Document) => void;
  scale?: number;
  scrollX?: number;
  scrollY?: number;
  useCORS?: boolean;
  width?: number;
  windowHeight?: number;
  windowWidth?: number;
};

declare const pfdHtml2Canvas: (
  element: HTMLElement,
  options?: PfdHtml2CanvasOptions,
) => Promise<HTMLCanvasElement>;

export default pfdHtml2Canvas;
