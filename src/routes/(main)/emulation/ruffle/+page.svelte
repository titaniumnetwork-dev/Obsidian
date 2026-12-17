<script lang="ts">
  import EmulatorPlayer from "#lib/components/EmulatorPlayer.svelte";
  import Head from "#lib/components/Head.svelte";
  import { emulators } from "#lib/emulators.ts";

  const ruffle = emulators.find((emu) => emu.id === "ruffle")!;
</script>

<Head title="Obsidian" />

<EmulatorPlayer
  emulator={ruffle}
  src="/launch-emu/ruffle"
  poweredBy="Emulation powered by Ruffle"
  uploadLabel="Upload SWF"
/>
