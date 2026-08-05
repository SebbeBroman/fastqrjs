/** Ensure the document head has our generated QR favicon (dev + client nav). */
export function ensureFavicon() {
  if (typeof document === "undefined") return;

  const href = "/favicon.svg";
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  link.type = "image/svg+xml";
  link.href = href;
}
