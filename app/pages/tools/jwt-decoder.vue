<script setup lang="ts">
import { decodeJwt, describeClaims } from '~/utils/tools/jwt';
import { copyToClipboard } from '~/utils/tools/clipboard';

const sampleToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';

const input = ref('');
const notice = ref('');

const hasInput = computed(() => input.value.trim() !== '');

const result = computed(() => {
  if (!hasInput.value) {
    return null;
  }
  try {
    const decoded = decodeJwt(input.value);
    return {
      ok: true as const,
      headerCode: JSON.stringify(decoded.header, null, 2) as string,
      payloadCode: JSON.stringify(decoded.payload, null, 2) as string,
      claims: describeClaims(decoded.payload),
      signaturePresent: decoded.signaturePresent
    };
  }
  catch (err) {
    return { ok: false as const, message: err instanceof Error ? err.message : 'Could not decode this token.' };
  }
});

const errorMessage = computed(() => (result.value && !result.value.ok ? result.value.message : ''));
const claims = computed(() => (result.value && result.value.ok ? result.value.claims : []));

function loadSample() {
  input.value = sampleToken;
  notice.value = 'Sample token loaded.';
}

function clearAll() {
  input.value = '';
  notice.value = 'Input cleared.';
}

async function pasteFromClipboard() {
  try {
    const text = await navigator.clipboard.readText();
    if (text.trim() === '') {
      notice.value = 'Clipboard is empty.';
      return;
    }
    input.value = text;
    notice.value = 'Pasted from clipboard.';
  }
  catch {
    notice.value = 'Clipboard access was denied. Paste with Ctrl+V instead.';
  }
}

async function copyOutput() {
  if (!result.value || !result.value.ok) {
    return;
  }
  await copyToClipboard(result.value.payloadCode, 'Payload');
}

const limits = [
  'This tool decodes only and never verifies the signature. A readable payload does not mean the token is genuine.',
  'Expiry and not-before are compared against your browser clock, which can differ by a minute from the server that issued the token.',
  'Encrypted tokens (the five-segment JWE form) are not supported. Only the three-segment signed form is read.'
];

const faqItems = [
  {
    label: 'Is my token uploaded anywhere?',
    content: 'No. Decoding runs in this page with JavaScript in your browser. Still, prefer test tokens here; production tokens can carry privileges you do not want in a clipboard.'
  },
  {
    label: 'Does this tool verify the signature?',
    content: 'No, it only decodes. A readable payload says nothing about trust; only the issuer holding the signing key can confirm a token is genuine.'
  },
  {
    label: 'Why base64url and not base64?',
    content: 'JWT uses a URL-safe alphabet with dash and underscore and no padding, so tokens survive in links and headers. Standard Base64 decoders choke on it, which is why this tool exists.'
  },
  {
    label: 'What does alg none mean?',
    content: 'It means the token claims no signature. Many libraries reject such tokens outright; treat one as untrusted unless you issued it yourself for local testing.'
  },
  {
    label: 'Whose clock decides expired?',
    content: 'This page uses your browser clock shown next to each timestamp. Servers check against their own clock, so a minute of skew can differ between here and there.'
  }
];
</script>

<template>
  <ToolPage
    title="JWT Decoder"
    intro="Paste a JSON Web Token to read its header and payload. This tool decodes only; it never verifies the signature. Everything runs in your browser."
    :notice="notice"
    :limits="limits"
    :faq="faqItems"
  >
    <div class="mt-2 flex flex-wrap gap-2">
      <UButton
        variant="outline"
        color="neutral"
        icon="ph:file-bold"
        label="Load example"
        @click="loadSample"
      />
      <UButton
        variant="outline"
        color="neutral"
        icon="ph:clipboard-bold"
        label="Paste"
        @click="pasteFromClipboard"
      />
      <UButton
        variant="outline"
        color="neutral"
        icon="ph:x-bold"
        label="Clear"
        @click="clearAll"
      />
      <UButton
        color="primary"
        icon="ph:copy-simple-bold"
        label="Copy payload"
        :disabled="!result || !result.ok"
        @click="copyOutput"
      />
    </div>

    <div class="mt-6">
      <UFormField label="Token input">
        <UTextarea
          id="jwt-input"
          v-model="input"
          :rows="5"
          :spellcheck="false"
          placeholder="Paste a JWT here, three dot-separated segments"
          class="w-full font-mono"
        />
      </UFormField>
      <UAlert
        v-if="errorMessage"
        color="error"
        variant="soft"
        icon="ph:x-circle-bold"
        title="Cannot decode"
        :description="errorMessage"
        class="mt-2 font-mono"
      />
    </div>

    <div v-if="result && result.ok">
      <div class="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section aria-label="Decoded header">
          <h2 class="mb-1.5 text-sm font-medium text-toned">
            Header
          </h2>
          <CodeBlock
            :code="result.headerCode"
            lang="json"
          />
        </section>
        <section aria-label="Decoded payload">
          <h2 class="mb-1.5 text-sm font-medium text-toned">
            Payload
          </h2>
          <CodeBlock
            :code="result.payloadCode"
            lang="json"
          />
        </section>
      </div>

      <section
        aria-label="Claim summary"
        class="mt-6"
      >
        <h2 class="text-sm font-medium text-toned">
          Claim summary
        </h2>
        <dl
          v-if="claims.length > 0"
          class="mt-2 divide-y divide-muted border-y border-muted"
        >
          <div
            v-for="claim in claims"
            :key="claim.name"
            class="grid grid-cols-1 gap-0.5 py-2.5 sm:grid-cols-3 sm:gap-4"
          >
            <dt class="font-mono text-sm text-muted">
              {{ claim.name }}
            </dt>
            <dd class="text-sm text-default sm:col-span-2">
              {{ claim.display }}
            </dd>
          </div>
        </dl>
        <p
          v-else
          class="mt-2 text-sm text-muted"
        >
          No standard claims present in this payload.
        </p>
        <p class="mt-2 text-sm text-muted">
          {{ result.signaturePresent ? 'A signature segment is present but was not verified.' : 'No signature segment present. Treat this token as untrusted.' }}
        </p>
      </section>
    </div>
    <div
      v-else-if="!hasInput"
      class="mt-6 flex min-h-48 items-center justify-center rounded-xl border border-dashed border-muted p-6 text-center text-sm text-muted"
    >
      <p>Paste a token above to decode it here.</p>
    </div>
  </ToolPage>
</template>
