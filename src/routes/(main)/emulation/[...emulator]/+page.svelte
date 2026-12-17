<script lang="ts">
  import EmulatorPlayer from "#lib/components/EmulatorPlayer.svelte";
  import Head from "#lib/components/Head.svelte";
  import { emulators } from "#lib/emulators.ts";

  let { data } = $props();

  const emulator = $derived(emulators.find((emu) => emu.id === data.emulator)!);
</script>

<Head title="Obsidian" />

{#key emulator.id}
  <EmulatorPlayer
    {emulator}
    src="/launch-emu"
    poweredBy="Emulation powered by EmulatorJS"
    uploadLabel={`Upload ${emulator.title} ROM`}
  />
{/key}
