import { getRequestEvent, useHead } from "@solidjs/web";
import { metaForPath, socialUrls } from "../../scripts/social-meta.js";

/** Keep social tags in sync on client navigations. Crawlers read Document. */
export function useSocialHead(pathname: () => string) {
  useHead(() => {
    const path = pathname();
    const meta = metaForPath(path);
    const { image } = socialUrls(path, getRequestEvent()?.request.url);
    return [
      { tag: "title" as const, props: { children: meta.title } },
      {
        tag: "meta" as const,
        props: { name: "description", content: meta.description },
      },
      {
        tag: "meta" as const,
        props: { property: "og:title", content: meta.title },
      },
      {
        tag: "meta" as const,
        props: { property: "og:description", content: meta.description },
      },
      { tag: "meta" as const, props: { property: "og:image", content: image } },
      {
        tag: "meta" as const,
        props: { property: "og:image:alt", content: meta.imageAlt },
      },
      { tag: "meta" as const, props: { name: "twitter:image", content: image } },
      {
        tag: "meta" as const,
        props: { name: "twitter:image:alt", content: meta.imageAlt },
      },
    ];
  });
}
