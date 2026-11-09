/**
 * Store-owner snippet, bundled to /embed.js:
 *
 *   <script src="https://configurator.example.com/embed.js" data-product="aurora-chair" async></script>
 *
 * Exposes window.FacetConfigurator for programmatic control. No dependencies, ~3 KB.
 */
import type { ConfigurationPayload, EmbedMessage, HostMessage } from "@/lib/embed/protocol";
import type { Selection, SelectionValue } from "@/lib/config/selection";
import { MESSAGE_SOURCE } from "@/lib/embed/constants";

type EventName = "ready" | "change" | "addToCart";
type Listener = (configuration: ConfigurationPayload) => void;
type Command = HostMessage extends infer M ? (M extends HostMessage ? Omit<M, "source" | "requestId"> : never) : never;

export interface MountOptions {
  product: string;
  /** Configurator origin; defaults to the origin embed.js was loaded from. */
  origin?: string;
  ui?: "full" | "minimal";
  cart?: boolean;
  accent?: string;
  /** Initial share code (the `c` parameter). */
  configuration?: string;
  height?: string;
  title?: string;
}

const REQUEST_TIMEOUT_MS = 20000;
const scriptElement = document.currentScript as HTMLScriptElement | null;
const scriptOrigin = scriptElement?.src ? new URL(scriptElement.src).origin : window.location.origin;
let requestCounter = 0;

class ConfiguratorInstance {
  readonly iframe: HTMLIFrameElement;
  readonly ready: Promise<ConfigurationPayload>;
  private readonly origin: string;
  private readonly container: HTMLElement;
  private readonly listeners: Record<EventName, Set<Listener>> = { ready: new Set(), change: new Set(), addToCart: new Set() };
  private readonly pending = new Map<string, { resolve: (v: unknown) => void; reject: (e: Error) => void; timer: number }>();
  private resolveReady!: (c: ConfigurationPayload) => void;

  constructor(container: HTMLElement, options: MountOptions) {
    this.container = container;
    this.origin = (options.origin ?? scriptOrigin).replace(/\/$/, "");
    this.ready = new Promise((resolve) => (this.resolveReady = resolve));

    const url = new URL(`${this.origin}/embed/${encodeURIComponent(options.product)}`);
    if (options.ui) url.searchParams.set("ui", options.ui);
    if (options.cart === false) url.searchParams.set("cart", "0");
    if (options.accent) url.searchParams.set("accent", options.accent.replace("#", ""));
    if (options.configuration) url.searchParams.set("c", options.configuration);

    const iframe = document.createElement("iframe");
    iframe.src = url.toString();
    iframe.title = options.title ?? "3D product configurator";
    iframe.loading = "lazy";
    iframe.allow = "xr-spatial-tracking; fullscreen; clipboard-write";
    iframe.style.cssText = `display:block;width:100%;border:0;height:${options.height ?? "clamp(560px, 80vh, 760px)"}`;
    this.iframe = iframe;

    window.addEventListener("message", this.onMessage);
    container.appendChild(iframe);
  }

  on(event: EventName, listener: Listener) {
    this.listeners[event].add(listener);
    return () => this.listeners[event].delete(listener);
  }

  setOption(optionId: string, value: SelectionValue) {
    return this.request<Selection>({ type: "setOption", optionId, value });
  }

  setConfiguration(selection: Selection) {
    return this.request<Selection>({ type: "setConfiguration", selection });
  }

  getConfiguration() {
    return this.request<ConfigurationPayload>({ type: "getConfiguration" });
  }

  setCameraPreset(presetId: string) {
    return this.request<void>({ type: "setCameraPreset", presetId });
  }

  /** Resolves with a PNG data URL of the current view. */
  captureScreenshot() {
    return this.request<string>({ type: "captureScreenshot" });
  }

  destroy() {
    window.removeEventListener("message", this.onMessage);
    this.pending.forEach((p) => p.reject(new Error("Configurator destroyed")));
    this.pending.clear();
    this.iframe.remove();
  }

  private async request<T>(command: Command): Promise<T> {
    await this.ready;
    const requestId = `r${++requestCounter}`;
    return new Promise<T>((resolve, reject) => {
      const timer = window.setTimeout(() => {
        this.pending.delete(requestId);
        reject(new Error(`Configurator did not answer "${command.type}"`));
      }, REQUEST_TIMEOUT_MS);
      this.pending.set(requestId, { resolve: resolve as (v: unknown) => void, reject, timer });
      this.iframe.contentWindow?.postMessage({ source: MESSAGE_SOURCE, requestId, ...command }, this.origin);
    });
  }

  private onMessage = (event: MessageEvent) => {
    if (event.origin !== this.origin || event.source !== this.iframe.contentWindow) return;
    const message = event.data as EmbedMessage;
    if (!message || message.source !== MESSAGE_SOURCE) return;

    if (message.type === "response") {
      const pending = this.pending.get(message.requestId);
      if (!pending) return;
      this.pending.delete(message.requestId);
      window.clearTimeout(pending.timer);
      if (message.ok) pending.resolve(message.data);
      else pending.reject(new Error(message.error ?? "Request failed"));
      return;
    }

    if (message.type === "ready") this.resolveReady(message.configuration);
    this.listeners[message.type].forEach((listener) => listener(message.configuration));
    // DOM events let theme code listen without touching the JS API: document.addEventListener("facet:addtocart", ...)
    this.container.dispatchEvent(
      new CustomEvent(`facet:${message.type.toLowerCase()}`, { detail: message.configuration, bubbles: true }),
    );
  };
}

const instances: ConfiguratorInstance[] = [];

function mount(target: string | HTMLElement, options: MountOptions) {
  const container = typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
  if (!container) throw new Error(`FacetConfigurator: target ${String(target)} not found`);
  const instance = new ConfiguratorInstance(container, options);
  instances.push(instance);
  return instance;
}

function autoMount(script: HTMLScriptElement) {
  const { product, target, ui, cart, accent, configuration, height } = script.dataset;
  if (!product) return;
  let container = target ? document.querySelector<HTMLElement>(target) : null;
  if (!container) {
    container = document.createElement("div");
    container.className = "facet-configurator";
    script.after(container);
  }
  mount(container, {
    product,
    ui: ui === "minimal" ? "minimal" : "full",
    cart: cart !== "false" && cart !== "0",
    accent,
    configuration,
    height,
  });
}

const api = { mount, instances, version: 1 };
declare global {
  interface Window {
    FacetConfigurator?: typeof api;
  }
}
window.FacetConfigurator ??= api;
if (scriptElement?.dataset.product) autoMount(scriptElement);
