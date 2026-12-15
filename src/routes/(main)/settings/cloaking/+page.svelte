<script>
  import { X } from "#lib/components/icons";
  import KenneyKeyboardIcon from "#lib/components/KenneyKeyboardIcon.svelte";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import Card from "#lib/components/ui/Card.svelte";
  import Input from "#lib/components/ui/Input.svelte";
  import Switch from "#lib/components/ui/Switch.svelte";
  import { storage } from "#lib/storage.svelte";

  function setMask(title, icon) {
    storage.updateSetting("maskTitle", title);
    storage.updateSetting("maskIcon", icon);
  }

  const maskTemplates = [
    {
      title: "Google",
      icon: "https://www.google.com/favicon.ico",
      preview: "/assets/masks/google.ico",
    },
    {
      title: "Wikipedia",
      icon: "https://www.wikipedia.org/static/favicon/wikipedia.ico",
      preview: "/assets/masks/wikipedia.ico",
    },
    {
      title: "Canvas",
      icon: "https://du11hjcvx0uqb.cloudfront.net/dist/images/favicon-e10d657a73.ico",
      preview: "/assets/masks/canvas.ico",
    },
    {
      title: "Google Classroom",
      icon: "https://ssl.gstatic.com/classroom/ic_product_classroom_144.png",
      preview: "/assets/masks/classroom.png",
    },
    {
      title: "Khan Academy",
      icon: "https://www.khanacademy.org/favicon.ico",
      preview: "/assets/masks/khan-academy.ico",
    },
  ];

  let binding = $state(false);

  function handleKeydown(e) {
    if (!binding) return;

    e.preventDefault();
    e.stopPropagation();

    if (e.key === "Escape") {
      storage.updateSetting("panicKey", "");
      binding = false;
      return;
    }

    storage.updateSetting("panicKey", e.code);
    binding = false;
  }

  function aboutBlankCloak() {
    const currentURL = window.location.href;
    const win = window.open("about:blank", "_blank");

    if (win) {
      win.document.write(
        `<body style="margin:0"><iframe src="${currentURL}" style="width:100vw;height:100vh;border:none;display:block"></iframe></body>`,
      );
      win.document.close();
    }

    window.location.replace("about:blank");
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
  <Card size="sm">
    <div>
      <p class="font-medium"><Obfuscate text="Tab Mask" /></p>
      <p class="text-sm text-muted"><Obfuscate text="Disguise your tab" /></p>
    </div>
    <div class="flex flex-wrap gap-2">
      <Button
        variant="ghost"
        size="icon"
        aria-label="No Mask"
        onclick={() => setMask("", "")}
        data-active={storage.settings.maskTitle === "" &&
          storage.settings.maskIcon === ""}
        class="rounded-full data-[active=true]:bg-secondary border border-border"
      >
        <X size="16" />
      </Button>
      {#each maskTemplates as mask}
        <Button
          variant="ghost"
          size="icon"
          aria-label="Preset"
          onclick={() => setMask(mask.title, mask.icon)}
          data-active={storage.settings.maskTitle === mask.title &&
            storage.settings.maskIcon === mask.icon}
          class="rounded-full data-[active=true]:bg-secondary border border-border"
        >
          <img
            draggable="false"
            alt=""
            src={mask.preview}
            class="size-4 object-contain"
          />
        </Button>
      {/each}
    </div>
    <div class="flex flex-col sm:flex-row gap-2">
      <Input
        value={storage.settings.maskTitle}
        oninput={(e) => storage.updateSetting("maskTitle", e.target.value)}
        placeholder="Title"
      />
      <Input
        value={storage.settings.maskIcon}
        oninput={(e) => storage.updateSetting("maskIcon", e.target.value)}
        placeholder="Icon"
      />
    </div>
  </Card>
  <Card
    size="sm"
    class="flex-row items-center md:items-start justify-between gap-4"
  >
    <div class="min-w-0">
      <p class="font-medium"><Obfuscate text="Auto Mask" /></p>
      <p class="text-sm text-muted">
        <Obfuscate text="Apply tab masking on another website" />
      </p>
    </div>
    <Switch
      aria-label="Auto Mask"
      checked={storage.settings.autoMask}
      onchange={(e) => storage.updateSetting("autoMask", e.target.checked)}
      disabled={!storage.settings.maskTitle && !storage.settings.maskIcon}
    />
  </Card>
  <Card size="sm">
    <div>
      <p class="font-medium"><Obfuscate text="Panic Key" /></p>
      <p class="text-sm text-muted">
        <Obfuscate text="Quickly redirect to another website" />
      </p>
    </div>
    <div class="flex items-center gap-2">
      <Button
        size={binding || storage.settings.panicKey.length === 0
          ? "default"
          : "icon"}
        variant="outline"
        onclick={() => (binding = true)}
        class="outline-none shrink-0"
      >
        {#if binding}
          <span><Obfuscate text="Waiting for key..." /></span>
        {:else if storage.settings.panicKey.length > 0}
          <KenneyKeyboardIcon key={storage.settings.panicKey} />
        {:else}
          <Obfuscate text="Choose Key" />
        {/if}
      </Button>
      <Input
        class="min-w-0 flex-1"
        value={storage.settings.panicURL}
        oninput={(e) => storage.updateSetting("panicURL", e.target.value)}
        placeholder="URL"
      />
    </div>
  </Card>
  <Card
    size="sm"
    class="flex-row items-center md:items-start justify-between gap-4"
  >
    <div class="min-w-0">
      <p class="font-medium"><Obfuscate text="Close Prevention" /></p>
      <p class="text-sm text-muted">
        <Obfuscate text="Prevent the tab from being closed" />
      </p>
    </div>
    <Switch
      aria-label="Close Prevention"
      checked={storage.settings.closePrevention}
      onchange={(e) =>
        storage.updateSetting("closePrevention", e.target.checked)}
    />
  </Card>
  <Card size="sm" class="flex-row items-center justify-between gap-4">
    <div class="min-w-0">
      <p class="font-medium"><Obfuscate text="about:blank Cloak" /></p>
      <p class="text-sm text-muted">
        <Obfuscate text="Open Obsidian in an about:blank window" />
      </p>
    </div>
    <Button variant="outline" class="shrink-0" onclick={aboutBlankCloak}>
      <Obfuscate text="Open" />
    </Button>
  </Card>
</div>
