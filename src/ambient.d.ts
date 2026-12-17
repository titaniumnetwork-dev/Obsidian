declare module "virtual:cipher-font" {
  export const fontFamily: string;
  export const className: string;
  export function encode(text: string | number | null | undefined): string;
}

declare module "virtual:cipher-font.css";

declare module "wawoff2" {
  const wawoff2: {
    compress(buffer: Uint8Array): Promise<Uint8Array>;
    decompress(buffer: Uint8Array): Promise<Uint8Array>;
  };
  export default wawoff2;
}

interface DisplayMediaStreamOptions {
  preferCurrentTab?: boolean;
}

interface MediaStreamTrack {
  restrictTo?(target: unknown): Promise<void>;
}

interface SaveFilePickerOptions {
  startIn?: string;
  suggestedName?: string;
  types?: { description?: string; accept: Record<string, string[]> }[];
}

interface Window {
  RestrictionTarget?: { fromElement(element: Element): Promise<unknown> };
  showSaveFilePicker?(
    options?: SaveFilePickerOptions,
  ): Promise<FileSystemFileHandle>;
}
