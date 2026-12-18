<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import EmulatorPlayer from "#lib/components/EmulatorPlayer.svelte";
  import Head from "#lib/components/Head.svelte";
  import { emulators } from "#lib/emulators.ts";

  let { data } = $props();

  const emulator = $derived(emulators.find((emu) => emu.id === data.emulator)!);
</script>

<Head title={emulator.title} />

{#key emulator.id}
  <EmulatorPlayer
    {emulator}
    src="/launch-emu"
    poweredBy={t("emulation.poweredBy", { name: "EmulatorJS" })}
    uploadLabel={t("emulation.uploadRom", { name: emulator.title })}
  />
{/key}
