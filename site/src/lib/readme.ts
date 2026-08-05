import readme from "../../../README.md?raw";
import { marked } from "marked";

marked.setOptions({ gfm: true });

export const readmeHtml = marked.parse(readme, { async: false }) as string;
