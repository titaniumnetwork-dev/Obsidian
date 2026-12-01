<script>
  import Head from "#lib/components/Head.svelte";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import { links } from "#lib/links";

  let updated = new Date(1788130714213);
</script>

<Head title="Privacy Policy" />

<div class="p-4 flex flex-col gap-4 text-sm">
  <div class="flex flex-col gap-1">
    <h1 class="text-2xl font-semibold">Privacy Policy</h1>
    <p class="text-muted">
      Last updated on {updated.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      })}
    </p>
  </div>
  <p>
    Welcome to Obsidian. We respect your privacy and are committed to protecting
    it. This Privacy Policy explains how we handle information when you visit
    our website and use our services while playing <Obfuscate text="games"
    ></Obfuscate> locally in your browser.
  </p>
  <h2 class="text-base font-semibold pt-2">1. Information We Collect</h2>
  <p>
    We collect information to provide a better experience and to keep your
    preferences and local <Obfuscate text="game"></Obfuscate> data available when
    you use the site.
  </p>
  <ul class="list-disc pl-6 flex flex-col gap-2">
    <li>
      <p class="font-medium">
        Local Settings and <Obfuscate text="Game"></Obfuscate> Data:
      </p>
      We store browser-local preferences such as themes, favorites, keybinds, and
      <Obfuscate text="game"></Obfuscate> save metadata in your browser so the site
      can function smoothly without requiring an account.
    </li>
    <li>
      <p class="font-medium">Log Data:</p>
      Like most websites, our servers automatically record basic information that
      your browser sends. This may include your IP address, browser type, device type,
      and the pages you visit.
    </li>
    <li>
      <p class="font-medium">Third-Party Content:</p>
      Our website hosts various third-party <Obfuscate text="games"></Obfuscate> and
      emulators. These third parties may use their own cookies or tracking scripts.
      We do not control these third-party trackers.
    </li>
  </ul>
  <h2 class="text-base font-semibold pt-2">2. Cookies and Local Storage</h2>
  <p>
    We use browser storage and cookies to remember your preferences on this
    device.
  </p>
  <ul class="list-disc pl-6 flex flex-col gap-2">
    <li>
      <p class="font-medium">Local Storage:</p>
      We save your settings and <Obfuscate text="game"></Obfuscate>-related
      state in local browser storage so your customizations remain available
      without an account.
    </li>
    <li>
      <p class="font-medium">Third-Party Content:</p>
      Our website hosts various third-party <Obfuscate text="games"></Obfuscate> and
      emulators. These third parties may use their own cookies or tracking scripts.
      We do not control these third-party trackers.
    </li>
  </ul>
  <h2 class="text-base font-semibold pt-2">3. Children's Privacy</h2>
  <p>
    Obsidian is designed to be accessible to users of all ages. We do not
    knowingly collect personal information from children under the age of 13
    without parental consent. If you believe a child under 13 has provided us
    with personal information, please contact us immediately so we can take
    appropriate action.
  </p>
  <h2 class="text-base font-semibold pt-2">4. How to Manage Your Data</h2>
  <p>You have control over your information:</p>
  <ul class="list-disc pl-6 flex flex-col gap-2">
    <li>
      <p class="font-medium">Managing Local Data:</p>
      You can clear your browser storage to remove saved preferences and local <Obfuscate
        text="game"
      ></Obfuscate>
      data.
    </li>
    <li>
      <p class="font-medium">Contact:</p>
      If you have questions about local data or privacy, contact us using the address
      below.
    </li>
  </ul>
  <h2 class="text-base font-semibold pt-2">5. Changes to This Policy</h2>
  <p>
    We may update this Privacy Policy from time to time. Any changes will be
    reflected on this page with an updated date at the top.
  </p>

  <h2 class="text-base font-semibold pt-2">6. Contact Us</h2>
  <p>
    If you have any questions, concerns, or requests regarding this Privacy
    Policy, please contact us at <a
      class="hover:underline"
      href={"mailto:" + links.email}
    >
      {links.email}
    </a>.
  </p>
</div>
