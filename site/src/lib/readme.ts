import readme from "../../../README.md?raw";
import { marked } from "marked";

marked.setOptions({ gfm: true });

const exampleAssets = import.meta.glob("../../../examples/*.{png,svg}", {
  eager: true,
  import: "default",
  query: "?url",
}) as Record<string, string>;

const renderedReadme = marked.parse(readme, { async: false }) as string;

export const readmeHtml = Object.entries(exampleAssets).reduce(
  (html, [path, url]) => {
    const filename = path.split("/").at(-1);
    return filename
      ? html.replaceAll(`src="examples/${filename}"`, `src="${url}"`)
      : html;
  },
  renderedReadme,
);
