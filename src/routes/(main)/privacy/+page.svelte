<script lang="ts">
  import Head from "#lib/components/Head.svelte";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import { getLink, openLink } from "#lib/links.ts";

  let updated = new Date(1788130714213);
</script>

<Head title="Obsidian" />

<div class="p-4 flex flex-col gap-4 text-sm">
  <div class="flex flex-col gap-1">
    <h1 class="text-2xl font-semibold"><Obfuscate text="Privacy Policy" /></h1>
    <p class="text-muted">
      <Obfuscate
        text={`Last updated on ${updated.toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        })}`}
      />
    </p>
  </div>
  <p>
    <Obfuscate
      text="Welcome to Obsidian. We respect your privacy and are committed to protecting it. This Privacy Policy explains how we handle information when you visit our website and use our services while playing games locally in your browser."
    />
  </p>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text="1. Information We Collect" />
  </h2>
  <p>
    <Obfuscate
      text="We collect information to provide a better experience and to keep your preferences and local game data available when you use the site."
    />
  </p>
  <ul class="list-disc pl-6 flex flex-col gap-2">
    <li>
      <p class="font-medium">
        <Obfuscate text="Local Settings and Game Data:" />
      </p>
      <Obfuscate
        text="We store browser-local preferences such as themes, favorites, keybinds, and game save metadata in your browser so the site can function smoothly without requiring an account."
      />
    </li>
    <li>
      <p class="font-medium"><Obfuscate text="Log Data:" /></p>
      <Obfuscate
        text="Like most websites, our servers automatically record basic information that your browser sends. This may include your IP address, browser type, device type, and the pages you visit."
      />
    </li>
    <li>
      <p class="font-medium"><Obfuscate text="Third-Party Content:" /></p>
      <Obfuscate
        text="Our website hosts various third-party games and emulators. These third parties may use their own cookies or tracking scripts. We do not control these third-party trackers."
      />
    </li>
  </ul>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text="2. Cookies and Local Storage" />
  </h2>
  <p>
    <Obfuscate
      text="We use browser storage and cookies to remember your preferences on this device."
    />
  </p>
  <ul class="list-disc pl-6 flex flex-col gap-2">
    <li>
      <p class="font-medium"><Obfuscate text="Local Storage:" /></p>
      <Obfuscate
        text="We save your settings and game-related state in local browser storage so your customizations remain available without an account."
      />
    </li>
    <li>
      <p class="font-medium"><Obfuscate text="Third-Party Content:" /></p>
      <Obfuscate
        text="Our website hosts various third-party games and emulators. These third parties may use their own cookies or tracking scripts. We do not control these third-party trackers."
      />
    </li>
  </ul>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text="3. Children's Privacy" />
  </h2>
  <p>
    <Obfuscate
      text="Obsidian is designed to be accessible to users of all ages. We do not knowingly collect personal information from children under the age of 13 without parental consent. If you believe a child under 13 has provided us with personal information, please contact us immediately so we can take appropriate action."
    />
  </p>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text="4. How to Manage Your Data" />
  </h2>
  <p><Obfuscate text="You have control over your information:" /></p>
  <ul class="list-disc pl-6 flex flex-col gap-2">
    <li>
      <p class="font-medium"><Obfuscate text="Managing Local Data:" /></p>
      <Obfuscate
        text="You can clear your browser storage to remove saved preferences and local game data."
      />
    </li>
    <li>
      <p class="font-medium"><Obfuscate text="Contact:" /></p>
      <Obfuscate
        text="If you have questions about local data or privacy, contact us using the address below."
      />
    </li>
  </ul>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text="5. Changes to This Policy" />
  </h2>
  <p>
    <Obfuscate
      text="We may update this Privacy Policy from time to time. Any changes will be reflected on this page with an updated date at the top."
    />
  </p>

  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text="6. Contact Us" />
  </h2>
  <p>
    <Obfuscate
      text="If you have any questions, concerns, or requests regarding this Privacy Policy, please contact us at "
    /><button
      type="button"
      class="hover:underline cursor-pointer"
      onclick={() => openLink("email")}
    >
      <Obfuscate text={getLink("email")} />
    </button><Obfuscate text="." />
  </p>
</div>
