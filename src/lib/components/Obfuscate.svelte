<script>
  import { className as cipherClass, encode } from "virtual:cipher-font";

  let { class: userClass = "", text = "", ...rest } = $props();
</script>

<span class={userClass ? `${cipherClass} ${userClass}` : cipherClass} {...rest}>
  {encode(text)}
</span>
