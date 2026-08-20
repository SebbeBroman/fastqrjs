import readme from "../../../README.md?raw";
import { marked } from "marked";
import { markedHighlight } from "marked-highlight";
import hljs from "highlight.js/lib/core";
import typescript from "highlight.js/lib/languages/typescript";
import bash from "highlight.js/lib/languages/bash";
import plaintext from "highlight.js/lib/languages/plaintext";

hljs.registerLanguage("typescript", typescript);
hljs.registerLanguage("ts", typescript);
hljs.registerLanguage("javascript", typescript);
hljs.registerLanguage("js", typescript);
hljs.registerLanguage("bash", bash);
hljs.registerLanguage("shell", bash);
hljs.registerLanguage("sh", bash);
hljs.registerLanguage("text", plaintext);
hljs.registerLanguage("plaintext", plaintext);

const languageLabels: Record<string, string> = {
  typescript: "TypeScript",
  ts: "TypeScript",
  javascript: "JavaScript",
  js: "JavaScript",
  bash: "Shell",
  shell: "Shell",
  sh: "Shell",
  text: "Output",
};

marked.use(
  markedHighlight({
    langPrefix: "hljs language-",
    emptyLangClass: "hljs",
    highlight(code, lang) {
      const language = hljs.getLanguage(lang) ? lang : "plaintext";
      return hljs.highlight(code, { language }).value;
    },
  }),
);
marked.setOptions({ gfm: true });

const renderedReadme = marked.parse(readme, { async: false }) as string;

function labelCodeBlocks(html: string) {
  return html.replace(
    /<pre><code class="hljs language-([^"]+)">/g,
    (match, lang: string) => {
      const label = languageLabels[lang];
      if (!label) return match.replace("<pre>", '<pre class="docs-code">');
      return `<pre class="docs-code" data-lang="${label}"><code class="hljs language-${lang}">`;
    },
  );
}

const exampleAssets = import.meta.glob("../../../examples/*.{png,svg}", {
  eager: true,
  import: "default",
  query: "?url",
}) as Record<string, string>;

export const readmeHtml = Object.entries(exampleAssets).reduce(
  (html, [path, url]) => {
    const filename = path.split("/").at(-1);
    return filename
      ? html.replaceAll(`src="examples/${filename}"`, `src="${url}"`)
      : html;
  },
  labelCodeBlocks(renderedReadme),
);
