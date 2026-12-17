import { createContext } from "svelte";

export interface AlertDialogContext {
  dialogElement: HTMLDialogElement | null;
  open(): void;
  close(): void;
}

export interface ContextMenuContext {
  readonly isOpen: boolean;
  readonly x: number;
  readonly y: number;
  open(event: MouseEvent): void;
  close(): void;
  updatePosition(x: number, y: number): void;
}

export interface CommandItemHandle {
  readonly element: HTMLElement | null;
  onSelect(event: Event): void;
}

export interface CommandContext {
  dialogElement: HTMLDialogElement | null;
  readonly selectedIndex: number;
  open(): void;
  close(): void;
  resetItems(): void;
  registerItem(item: CommandItemHandle): () => void;
  updateSelection(index: number): void;
  triggerActive(event: Event): void;
  getItemIndex(item: CommandItemHandle): number;
}

export const [getAlertDialog, setAlertDialog] =
  createContext<AlertDialogContext>();
export const [getContextMenu, setContextMenu] =
  createContext<ContextMenuContext>();
export const [getCommand, setCommand] = createContext<CommandContext>();
