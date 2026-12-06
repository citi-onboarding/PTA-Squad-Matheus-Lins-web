// jsdom has no AnimationEvent, so React DOM would listen for a vendor-prefixed
// name and never see `animationend`. React DOM picks the name when it loads,
// so this runs before anything imports it. Node-environment tests skip it.
if (typeof window !== "undefined" && !("AnimationEvent" in window)) {
  class AnimationEventPolyfill extends Event {
    readonly animationName: string;
    readonly elapsedTime: number;
    readonly pseudoElement: string;

    constructor(type: string, init: AnimationEventInit = {}) {
      super(type, init);
      this.animationName = init.animationName ?? "";
      this.elapsedTime = init.elapsedTime ?? 0;
      this.pseudoElement = init.pseudoElement ?? "";
    }
  }
  Object.defineProperty(window, "AnimationEvent", {
    value: AnimationEventPolyfill,
    configurable: true,
  });
}
