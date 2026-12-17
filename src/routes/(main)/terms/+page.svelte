<script lang="ts">
  import Head from "#lib/components/Head.svelte";
  import Obfuscate from "#lib/components/Obfuscate.svelte";
  import { getLink, openLink } from "#lib/links.ts";

  let updated = new Date(1788130714213);
</script>

<Head title="Obsidian" />

<div class="p-4 flex flex-col gap-4 text-sm">
  <div class="flex flex-col gap-1">
    <h1 class="text-2xl font-semibold">
      <Obfuscate text="Terms of Service" />
    </h1>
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
      text="Welcome to Obsidian. By accessing or using our website and playing games, you agree to be bound by these Terms of Service. If you do not agree with any part of these terms, please do not use our site."
    />
  </p>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text="1. Local Use" />
  </h2>
  <p>
    <Obfuscate
      text="Obsidian is designed to run primarily in your browser with local device storage for preferences and saved game data."
    />
  </p>
  <ul class="list-disc pl-6 flex flex-col gap-2">
    <li>
      <p class="font-medium"><Obfuscate text="Data Responsibility:" /></p>
      <Obfuscate
        text="You are responsible for the browser data stored on your device, including local settings and save data."
      />
    </li>
    <li>
      <p class="font-medium"><Obfuscate text="Prohibited Actions:" /></p>
      <Obfuscate
        text="You may not use the site to violate laws, abuse platform security, or interfere with other users' experience."
      />
    </li>
  </ul>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text="2. Use of the Site and Conduct" />
  </h2>
  <p>
    <Obfuscate
      text="You agree to use the site only for lawful purposes. Prohibited behavior includes, but is not limited to:"
    />
  </p>
  <ul class="list-disc pl-6 flex flex-col gap-2">
    <li>
      <Obfuscate
        text="Attempting to bypass site security or access unauthorized areas."
      />
    </li>
    <li>
      <Obfuscate
        text="Using automated systems (bots, scrapers) to access the site."
      />
    </li>
    <li>
      <Obfuscate
        text="Harassing or interfering with other users' enjoyment of the site."
      />
    </li>
    <li>
      <Obfuscate
        text="Exploiting bugs or vulnerabilities to gain an unfair advantage in games."
      />
    </li>
  </ul>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text="3. Intellectual Property" />
  </h2>
  <p>
    <Obfuscate
      text="The games, software, and assets on this site are the property of their respective owners. Obsidian does not claim ownership over third-party games or characters. Your use of the site does not grant you any ownership rights."
    />
  </p>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text="4. Access and Availability" />
  </h2>
  <p>
    <Obfuscate
      text="We reserve the right to restrict or terminate access to the site at our sole discretion, without notice, for any reason, including breach of these Terms of Service."
    />
  </p>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text="5. Disclaimer of Warranties" />
  </h2>
  <p>
    <Obfuscate
      text={`Obsidian is provided "as is". We make no warranties regarding the availability of the site, the accuracy of game data, or the safety of synced storage. We are not responsible for any loss of data, including game saves or progress.`}
    />
  </p>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text="6. Limitation of Liability" />
  </h2>
  <p>
    <Obfuscate
      text="In no event shall Obsidian or its operators be liable for any damages arising out of your use or inability to use the site."
    />
  </p>
  <h2 class="text-base font-semibold pt-2">
    <Obfuscate text="7. Contact Us" />
  </h2>
  <p>
    <Obfuscate
      text="If you have any questions, concerns, or requests regarding these Terms of Service, please contact us at "
    /><button
      type="button"
      class="hover:underline cursor-pointer"
      onclick={() => openLink("email")}
    >
      <Obfuscate text={getLink("email")} />
    </button>.
  </p>
</div>
