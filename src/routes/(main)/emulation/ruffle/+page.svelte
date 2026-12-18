<script lang="ts">
  import { t } from "#lib/i18n.svelte.ts";
  import EmulatorPlayer from "#lib/components/EmulatorPlayer.svelte";
  import Head from "#lib/components/Head.svelte";
  import { emulators } from "#lib/emulators.ts";

  const ruffle = emulators.find((emu) => emu.id === "ruffle")!;
</script>

<Head title={ruffle.title} />

<EmulatorPlayer
  emulator={ruffle}
  src="/launch-emu/ruffle"
  poweredBy={t("emulation.poweredBy", { name: "Ruffle" })}
  uploadLabel={t("emulation.uploadSwf")}
/>
