<script lang="ts">
  import type { Snippet } from "svelte";
  import {
    setCommand,
    type CommandContext,
    type CommandItemHandle,
  } from "./context.ts";

  let { children }: { children?: Snippet } = $props();
  let dialogElement = $state<HTMLDialogElement | null>(null);
  let registeredItems: CommandItemHandle[] = [];
  let selectedIndex = $state(0);

  function updateHighlight() {
    registeredItems.forEach((item, i) => {
      if (i === selectedIndex) {
        item.element?.setAttribute("data-selected", "true");
        item.element?.scrollIntoView({ block: "nearest" });
      } else {
        item.element?.removeAttribute("data-selected");
      }
    });
  }

  function syncItems() {
    const selectedItem = registeredItems[selectedIndex];

    registeredItems.sort((a, b) => {
      if (!a.element || !b.element) return 0;
      return a.element.compareDocumentPosition(b.element) &
        Node.DOCUMENT_POSITION_FOLLOWING
        ? -1
        : 1;
    });

    const selectedItemIndex = registeredItems.indexOf(selectedItem);
    selectedIndex =
      selectedItemIndex === -1
        ? Math.min(selectedIndex, Math.max(registeredItems.length - 1, 0))
        : selectedItemIndex;
    updateHighlight();
  }

  const api: CommandContext = {
    get dialogElement() {
      return dialogElement;
    },
    set dialogElement(el) {
      dialogElement = el;
    },
    open() {
      selectedIndex = 0;
      dialogElement?.showModal();
      setTimeout(updateHighlight, 0);
    },
    close() {
      dialogElement?.close();
    },

    get selectedIndex() {
      return selectedIndex;
    },

    resetItems() {
      registeredItems = [];
    },

    registerItem(item) {
      registeredItems.push(item);
      syncItems();
      return () => {
        registeredItems = registeredItems.filter((i) => i !== item);
        syncItems();
      };
    },

    updateSelection(index) {
      if (registeredItems.length === 0) return;
      if (index < 0) index = registeredItems.length - 1;
      if (index >= registeredItems.length) index = 0;
      selectedIndex = index;
      updateHighlight();
    },

    triggerActive(e) {
      const active = registeredItems[selectedIndex];
      active?.onSelect(e);
    },

    getItemIndex(item) {
      return registeredItems.indexOf(item);
    },
  };

  setCommand(api);

  export function toggle() {
    if (dialogElement?.open) api.close();
    else api.open();
  }
</script>

{@render children?.()}
