import { bench, run } from "mitata";
import { generateQrStyledSvg } from "../napi/index";

const testContent = "https://fastqrjs.com";

  generateQrStyledSvg("https://fastqrjs.com/some/path?query=value", {
    dotsType: "square-rounded",
  });
});

bench("styled - long content", () => {
  generateQrStyledSvg(
    "https://fastqrjs.com/very/long/path/with/many/segments?param1=value1&param2=value2&param3=value3#hash",
    { dotsType: "square-rounded" }
  );
});

await run();