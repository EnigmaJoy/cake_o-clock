<template>
  <div class="cake-scene-root">
    <div ref="host" class="cake-scene-host" aria-hidden="true" />
    <slot v-if="webglFailed" name="fallback" />
  </div>
</template>

<script setup lang="ts">
import { ref, watchEffect, onMounted, onUnmounted } from 'vue'

interface Props {
  sponge?: string
  glaze?: string
  deco?: string
  to?: string
  message?: string
  from?: string
  extraTitle?: string
  extraText?: string
}

const props = defineProps<Props>()

const host = ref<HTMLDivElement | null>(null)
const webglFailed = ref(false)

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let cake: any = null

onMounted(async () => {
  try {
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore — no declaration file; plain JS module, typed as any
    const { createCakeScene } = await import('../cake-scene/cake-scene.js')
    cake = createCakeScene(host.value!, {
      sponge: props.sponge,
      glaze: props.glaze,
      deco: props.deco,
      to: props.to,
      message: props.message,
      from: props.from,
      extraTitle: props.extraTitle,
      extraText: props.extraText,
      table: false,
      confetti: 'party',
      deep: true,
      balloonColor: '#c67139',
    })
  } catch {
    webglFailed.value = true
  }
})

onUnmounted(() => {
  if (cake) {
    cake.dispose()
    cake = null
  }
})

watchEffect(() => {
  if (!cake) return
  cake.set({
    sponge: props.sponge,
    glaze: props.glaze,
    deco: props.deco,
    to: props.to,
    message: props.message,
    from: props.from,
    extraTitle: props.extraTitle,
    extraText: props.extraText,
  })
})

defineExpose({
  webglFailed,
  cut: () => cake?.cut(),
  open: () => cake?.open(),
  look: (v: boolean) => cake?.look(v),
  show: (n: number) => cake?.show(n),
  offer: () => cake?.offer(),
  regrow: () => cake?.regrow(),
  set: (opts: Record<string, unknown>) => cake?.set(opts),
  reset: () => cake?.reset(),
})
</script>

<style scoped>
.cake-scene-root {
  position: relative;
  width: 100%;
  height: 100%;
}
.cake-scene-host {
  position: absolute;
  inset: 0;
}
</style>
