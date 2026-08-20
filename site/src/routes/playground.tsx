import { createSignal, createEffect, onSettled, Show } from "solid-js";
import {
  generateSvg,
  type SvgOptions,
  type GradientOptions,
} from "fastqrjs";
import { DEMO_LOGO_DATA_URL } from "~/lib/demo-logo";

type DotType = NonNullable<NonNullable<SvgOptions["dots"]>["type"]>;
type CornerSquare = NonNullable<
  NonNullable<SvgOptions["cornersSquare"]>["type"]
>;
type CornerDot = NonNullable<NonNullable<SvgOptions["cornersDot"]>["type"]>;
type Ecl = NonNullable<SvgOptions["ecl"]>;
type ColorMode = "solid" | "linear" | "radial";
type BgMode = ColorMode | "transparent";
type PresetId = "brand-gradient" | "with-logo" | "radial-dots" | "transparent";
type Mask = NonNullable<SvgOptions["mask"]>;

function asColor(
  mode: ColorMode,
  solid: string,
  start: string,
  end: string,
  rotationDeg: number,
): string | GradientOptions {
  if (mode === "solid") return solid;
  return {
    type: mode,
    rotation: (rotationDeg * Math.PI) / 180,
    colorStops: [
      { offset: 0, color: start },
      { offset: 1, color: end },
    ],
  };
}

export default function Playground() {
  const [content, setContent] = createSignal("https://fastqrjs.com");
  const [width, setWidth] = createSignal(320);
  const [margin, setMargin] = createSignal(2);
  const [ecl, setEcl] = createSignal<Ecl>("H");
  const [version, setVersion] = createSignal<number | "">("");
  const [mask, setMask] = createSignal<Mask | "">("");

  const [dotsType, setDotsType] = createSignal<DotType>("rounded");
  const [dotsColorMode, setDotsColorMode] = createSignal<ColorMode>("solid");
  const [dotsSolid, setDotsSolid] = createSignal("#0c0e12");
  const [dotsStart, setDotsStart] = createSignal("#0c0e12");
  const [dotsEnd, setDotsEnd] = createSignal("#d4ff4a");
  const [dotsRotation, setDotsRotation] = createSignal(45);

  const [cornersSquare, setCornersSquare] =
    createSignal<CornerSquare>("rounded");
  const [csColorMode, setCsColorMode] = createSignal<ColorMode>("solid");
  const [csSolid, setCsSolid] = createSignal("#0c0e12");
  const [csStart, setCsStart] = createSignal("#0c0e12");
  const [csEnd, setCsEnd] = createSignal("#243041");
  const [csRotation, setCsRotation] = createSignal(0);

  const [cornersDot, setCornersDot] = createSignal<CornerDot>("dot");
  const [cdColorMode, setCdColorMode] = createSignal<ColorMode>("solid");
  const [cdSolid, setCdSolid] = createSignal("#d4ff4a");
  const [cdStart, setCdStart] = createSignal("#d4ff4a");
  const [cdEnd, setCdEnd] = createSignal("#0c0e12");
  const [cdRotation, setCdRotation] = createSignal(0);

  const [bgMode, setBgMode] = createSignal<BgMode>("solid");
  const [bgSolid, setBgSolid] = createSignal("#ffffff");
  const [bgStart, setBgStart] = createSignal("#ffffff");
  const [bgEnd, setBgEnd] = createSignal("#e8ecf1");
  const [bgRotation, setBgRotation] = createSignal(90);
  const [bgRound, setBgRound] = createSignal(0.08);

  const [useImage, setUseImage] = createSignal(true);
  const [imageSource, setImageSource] = createSignal(DEMO_LOGO_DATA_URL);
  const [imageSize, setImageSize] = createSignal(0.3);
  const [imageMargin, setImageMargin] = createSignal(0);

  const [svg, setSvg] = createSignal("");
  const [status, setStatus] = createSignal("Waiting for client...");
  const [error, setError] = createSignal<string | null>(null);
  const [ready, setReady] = createSignal(false);
  const [preset, setPreset] = createSignal<PresetId>("with-logo");

  onSettled(() => {
    setReady(true);
    setStatus("Ready (fastqrjs npm)");
  });

  function applyPreset(id: PresetId) {
    setPreset(id);
    setContent("https://fastqrjs.com");
    setWidth(320);
    setMargin(2);
    setVersion("");
    setMask("");
    setEcl("H");
    setDotsType("rounded");
    setCornersSquare("rounded");
    setCornersDot("dot");
    setBgRound(0.08);
    setCsColorMode("solid");
    setCsSolid("#0c0e12");
    setCdColorMode("solid");
    setCdSolid("#d4ff4a");

    if (id === "brand-gradient") {
      setDotsColorMode("linear");
      setDotsStart("#0c0e12");
      setDotsEnd("#d4ff4a");
      setDotsRotation(45);
      setBgMode("solid");
      setBgSolid("#ffffff");
      setUseImage(false);
    } else if (id === "with-logo") {
      setDotsColorMode("solid");
      setDotsSolid("#0c0e12");
      setBgMode("solid");
      setBgSolid("#ffffff");
      setUseImage(true);
      setImageSource(DEMO_LOGO_DATA_URL);
      setImageSize(0.3);
      setImageMargin(0);
    } else if (id === "radial-dots") {
      setDotsType("dots");
      setDotsColorMode("radial");
      setDotsStart("#d4ff4a");
      setDotsEnd("#0c0e12");
      setDotsRotation(0);
      setCornersSquare("dot");
      setCornersDot("dot");
      setBgMode("solid");
      setBgSolid("#ffffff");
      setBgRound(0.2);
      setUseImage(false);
    } else if (id === "transparent") {
      setDotsColorMode("solid");
      setDotsSolid("#e8ecf1");
      setCsSolid("#e8ecf1");
      setCdSolid("#d4ff4a");
      setBgMode("transparent");
      setUseImage(false);
    }
  }

  createEffect(
    () => ({
      ready: ready(),
      content: content() || " ",
      width: width(),
      margin: margin(),
      ecl: ecl(),
      version: version(),
      mask: mask(),
      dotsType: dotsType(),
      dotsColorMode: dotsColorMode(),
      dotsSolid: dotsSolid(),
      dotsStart: dotsStart(),
      dotsEnd: dotsEnd(),
      dotsRotation: dotsRotation(),
      cornersSquare: cornersSquare(),
      csColorMode: csColorMode(),
      csSolid: csSolid(),
      csStart: csStart(),
      csEnd: csEnd(),
      csRotation: csRotation(),
      cornersDot: cornersDot(),
      cdColorMode: cdColorMode(),
      cdSolid: cdSolid(),
      cdStart: cdStart(),
      cdEnd: cdEnd(),
      cdRotation: cdRotation(),
      bgMode: bgMode(),
      bgSolid: bgSolid(),
      bgStart: bgStart(),
      bgEnd: bgEnd(),
      bgRotation: bgRotation(),
      bgRound: bgRound(),
      useImage: useImage(),
      imageSource: imageSource(),
      imageSize: imageSize(),
      imageMargin: imageMargin(),
    }),
    (opts) => {
      if (!opts.ready) return;

      const options: SvgOptions = {
        width: opts.width,
        margin: opts.margin,
        ecl: opts.ecl,
        dots: {
          type: opts.dotsType,
          color: asColor(
            opts.dotsColorMode,
            opts.dotsSolid,
            opts.dotsStart,
            opts.dotsEnd,
            opts.dotsRotation,
          ),
        },
        cornersSquare: {
          type: opts.cornersSquare,
          color: asColor(
            opts.csColorMode,
            opts.csSolid,
            opts.csStart,
            opts.csEnd,
            opts.csRotation,
          ),
        },
        cornersDot: {
          type: opts.cornersDot,
          color: asColor(
            opts.cdColorMode,
            opts.cdSolid,
            opts.cdStart,
            opts.cdEnd,
            opts.cdRotation,
          ),
        },
      };

      if (opts.version !== "") options.version = Number(opts.version);
      if (opts.mask !== "") options.mask = opts.mask as Mask;

      // Omitting `background` yields a transparent SVG (no fill rect).
      if (opts.bgMode !== "transparent") {
        options.background = {
          color: asColor(
            opts.bgMode,
            opts.bgSolid,
            opts.bgStart,
            opts.bgEnd,
            opts.bgRotation,
          ),
          round: opts.bgRound,
        };
      }

      if (opts.useImage && opts.imageSource) {
        options.image = {
          source: opts.imageSource,
          size: opts.imageSize,
          margin: opts.imageMargin,
        };
      }

      generateSvg(opts.content, options)
        .then((markup) => {
          setSvg(markup);
          setError(null);
          setStatus("Generated via fastqrjs@npm");
        })
        .catch((err) => {
          setError(err instanceof Error ? err.message : String(err));
          setStatus("Generation failed");
          setSvg("");
        });
    },
  );

  function downloadSvg() {
    const blob = new Blob([svg()], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "fastqrjs.svg";
    a.click();
    URL.revokeObjectURL(url);
  }

  function onImageFile(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImageSource(reader.result);
        setUseImage(true);
        setPreset("with-logo");
      }
    };
    reader.readAsDataURL(file);
  }

  return (
    <section>
      <h1 class="page-title">Generate styled QR codes</h1>
      <p class="page-lead">
        Design branded QR codes in the browser — dots, corners, gradients,
        logos, and transparent backgrounds. Copy the options into{" "}
        <code>fastqrjs</code> for native Node or WASM.
      </p>

      <div class="playground">
        <div class="panel options-panel">
          <h2>Options</h2>

          <div class="field">
            <label for="preset">Preset</label>
            <select
              id="preset"
              value={preset()}
              onChange={(e) => applyPreset(e.currentTarget.value as PresetId)}
            >
              <option value="with-logo">With center logo</option>
              <option value="brand-gradient">Brand gradient</option>
              <option value="radial-dots">Radial dots</option>
              <option value="transparent">Transparent background</option>
            </select>
          </div>

          <div class="field">
            <label for="content">Content</label>
            <textarea
              id="content"
              value={content()}
              onInput={(e) => setContent(e.currentTarget.value)}
            />
          </div>

          <div class="field">
            <label for="width">Width (px)</label>
            <input
              id="width"
              type="number"
              min="64"
              max="1024"
              step="8"
              value={width()}
              onInput={(e) => setWidth(Number(e.currentTarget.value) || 320)}
            />
          </div>

          <OptionSection title="Dots">
            <div class="field-row">
              <div class="field">
                <label for="dots">Type</label>
                <select
                  id="dots"
                  value={dotsType()}
                  onChange={(e) =>
                    setDotsType(e.currentTarget.value as DotType)
                  }
                >
                  <option value="square">Square</option>
                  <option value="square-rounded">Square rounded</option>
                  <option value="rounded">Rounded</option>
                  <option value="dots">Dots</option>
                </select>
              </div>
              <div class="field">
                <label for="dots-mode">Color</label>
                <select
                  id="dots-mode"
                  value={dotsColorMode()}
                  onChange={(e) =>
                    setDotsColorMode(e.currentTarget.value as ColorMode)
                  }
                >
                  <option value="solid">Solid</option>
                  <option value="linear">Linear gradient</option>
                  <option value="radial">Radial gradient</option>
                </select>
              </div>
            </div>
            <ColorFields
              mode={dotsColorMode()}
              solid={dotsSolid()}
              start={dotsStart()}
              end={dotsEnd()}
              rotation={dotsRotation()}
              onSolid={setDotsSolid}
              onStart={setDotsStart}
              onEnd={setDotsEnd}
              onRotation={setDotsRotation}
              idPrefix="dots"
            />
          </OptionSection>

          <OptionSection title="Corner square">
            <div class="field-row">
              <div class="field">
                <label for="cs">Type</label>
                <select
                  id="cs"
                  value={cornersSquare()}
                  onChange={(e) =>
                    setCornersSquare(e.currentTarget.value as CornerSquare)
                  }
                >
                  <option value="square">Square</option>
                  <option value="rounded">Rounded</option>
                  <option value="dot">Dot</option>
                </select>
              </div>
              <div class="field">
                <label for="cs-mode">Color</label>
                <select
                  id="cs-mode"
                  value={csColorMode()}
                  onChange={(e) =>
                    setCsColorMode(e.currentTarget.value as ColorMode)
                  }
                >
                  <option value="solid">Solid</option>
                  <option value="linear">Linear gradient</option>
                  <option value="radial">Radial gradient</option>
                </select>
              </div>
            </div>
            <ColorFields
              mode={csColorMode()}
              solid={csSolid()}
              start={csStart()}
              end={csEnd()}
              rotation={csRotation()}
              onSolid={setCsSolid}
              onStart={setCsStart}
              onEnd={setCsEnd}
              onRotation={setCsRotation}
              idPrefix="cs"
            />
          </OptionSection>

          <OptionSection title="Corner dot">
            <div class="field-row">
              <div class="field">
                <label for="cd">Type</label>
                <select
                  id="cd"
                  value={cornersDot()}
                  onChange={(e) =>
                    setCornersDot(e.currentTarget.value as CornerDot)
                  }
                >
                  <option value="square">Square</option>
                  <option value="dot">Dot</option>
                </select>
              </div>
              <div class="field">
                <label for="cd-mode">Color</label>
                <select
                  id="cd-mode"
                  value={cdColorMode()}
                  onChange={(e) =>
                    setCdColorMode(e.currentTarget.value as ColorMode)
                  }
                >
                  <option value="solid">Solid</option>
                  <option value="linear">Linear gradient</option>
                  <option value="radial">Radial gradient</option>
                </select>
              </div>
            </div>
            <ColorFields
              mode={cdColorMode()}
              solid={cdSolid()}
              start={cdStart()}
              end={cdEnd()}
              rotation={cdRotation()}
              onSolid={setCdSolid}
              onStart={setCdStart}
              onEnd={setCdEnd}
              onRotation={setCdRotation}
              idPrefix="cd"
            />
          </OptionSection>

          <OptionSection title="Background">
            <div class="field-row">
              <div class="field">
                <label for="bg-mode">Fill</label>
                <select
                  id="bg-mode"
                  value={bgMode()}
                  onChange={(e) => setBgMode(e.currentTarget.value as BgMode)}
                >
                  <option value="solid">Solid</option>
                  <option value="linear">Linear gradient</option>
                  <option value="radial">Radial gradient</option>
                  <option value="transparent">Transparent</option>
                </select>
              </div>
              <Show when={bgMode() !== "transparent"}>
                <div class="field">
                  <label for="bg-round">Round ({bgRound().toFixed(2)})</label>
                  <input
                    id="bg-round"
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={bgRound()}
                    onInput={(e) =>
                      setBgRound(Number(e.currentTarget.value) || 0)
                    }
                  />
                </div>
              </Show>
            </div>
            <Show when={bgMode() !== "transparent"}>
              <ColorFields
                mode={bgMode() as ColorMode}
                solid={bgSolid()}
                start={bgStart()}
                end={bgEnd()}
                rotation={bgRotation()}
                onSolid={setBgSolid}
                onStart={setBgStart}
                onEnd={setBgEnd}
                onRotation={setBgRotation}
                idPrefix="bg"
              />
            </Show>
            <Show when={bgMode() === "transparent"}>
              <p class="field-note muted">
                No background rect is drawn — modules sit on a transparent SVG.
              </p>
            </Show>
          </OptionSection>

          <OptionSection title="Center image" open>
            <label class="check-row">
              <input
                type="checkbox"
                checked={useImage()}
                onChange={(e) => setUseImage(e.currentTarget.checked)}
              />
              Embed image overlay
            </label>
            <Show when={useImage()}>
              <div class="field">
                <label for="img-url">Image URL or data URL</label>
                <textarea
                  id="img-url"
                  class="mono-input"
                  value={imageSource()}
                  onInput={(e) => setImageSource(e.currentTarget.value)}
                />
              </div>
              <div class="field-row">
                <div class="field">
                  <label for="img-file">Upload</label>
                  <input
                    id="img-file"
                    type="file"
                    accept="image/*"
                    onChange={(e) => onImageFile(e.currentTarget.files?.[0])}
                  />
                </div>
                <div class="field">
                  <label>&nbsp;</label>
                  <button
                    class="btn btn-ghost"
                    type="button"
                    onClick={() => setImageSource(DEMO_LOGO_DATA_URL)}
                  >
                    Use demo logo
                  </button>
                </div>
              </div>
              <div class="field-row">
                <div class="field">
                  <label for="img-size">
                    Size ({imageSize().toFixed(2)})
                  </label>
                  <input
                    id="img-size"
                    type="range"
                    min="0.1"
                    max="0.5"
                    step="0.01"
                    value={imageSize()}
                    onInput={(e) =>
                      setImageSize(Number(e.currentTarget.value) || 0.2)
                    }
                  />
                </div>
                <div class="field">
                  <label for="img-margin">Image margin</label>
                  <input
                    id="img-margin"
                    type="number"
                    min="0"
                    max="20"
                    value={imageMargin()}
                    onInput={(e) =>
                      setImageMargin(Number(e.currentTarget.value) || 0)
                    }
                  />
                </div>
              </div>
            </Show>
          </OptionSection>

          <OptionSection title="QR params">
            <div class="field-row">
              <div class="field">
                <label for="ecl">Error correction</label>
                <select
                  id="ecl"
                  value={ecl()}
                  onChange={(e) => setEcl(e.currentTarget.value as Ecl)}
                >
                  <option value="L">L (~7%)</option>
                  <option value="M">M (~15%)</option>
                  <option value="Q">Q (~25%)</option>
                  <option value="H">H (~30%)</option>
                </select>
              </div>
              <div class="field">
                <label for="version">Version (auto)</label>
                <input
                  id="version"
                  type="number"
                  min="1"
                  max="40"
                  placeholder="auto"
                  value={version()}
                  onInput={(e) => {
                    const v = e.currentTarget.value;
                    setVersion(v === "" ? "" : Number(v));
                  }}
                />
              </div>
            </div>
            <div class="field">
              <label for="mask">Mask pattern (auto)</label>
              <select
                id="mask"
                value={mask() === "" ? "" : String(mask())}
                onChange={(e) => {
                  const v = e.currentTarget.value;
                  setMask(v === "" ? "" : (Number(v) as Mask));
                }}
              >
                <option value="">auto</option>
                <option value="0">0</option>
                <option value="1">1</option>
                <option value="2">2</option>
                <option value="3">3</option>
                <option value="4">4</option>
                <option value="5">5</option>
                <option value="6">6</option>
                <option value="7">7</option>
              </select>
            </div>
          </OptionSection>
        </div>

        <div class="panel preview-panel">
          <h2>Preview</h2>
          <div class="preview">
            <Show
              when={svg()}
              fallback={
                <p
                  class={`preview-status ${error() ? "preview-error" : ""}`}
                >
                  {error() ?? status()}
                </p>
              }
            >
              <div
                class={`preview-frame ${bgMode() === "transparent" ? "preview-frame-clear" : ""}`}
                innerHTML={svg()}
              />
            </Show>
          </div>
          <div class="meta-row">
            <span>{status()}</span>
            <span>{content().length} chars</span>
          </div>
          <Show when={error()}>
            <p class="preview-error field-note">{error()}</p>
          </Show>
          <div class="btn-row">
            <button
              class="btn"
              type="button"
              disabled={!svg()}
              onClick={downloadSvg}
            >
              Download SVG
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function OptionSection(props: {
  title: string;
  open?: boolean;
  children: any;
}) {
  return (
    <details class="option-group" open={props.open ?? false}>
      <summary class="option-summary">{props.title}</summary>
      <div class="option-body">{props.children}</div>
    </details>
  );
}

function ColorFields(props: {
  mode: ColorMode;
  solid: string;
  start: string;
  end: string;
  rotation: number;
  onSolid: (v: string) => void;
  onStart: (v: string) => void;
  onEnd: (v: string) => void;
  onRotation: (v: number) => void;
  idPrefix: string;
}) {
  return (
    <Show
      when={props.mode !== "solid"}
      fallback={
        <div class="field">
          <label for={`${props.idPrefix}-solid`}>Solid color</label>
          <input
            id={`${props.idPrefix}-solid`}
            type="color"
            value={props.solid}
            onInput={(e) => props.onSolid(e.currentTarget.value)}
          />
        </div>
      }
    >
      <div class="field-row">
        <div class="field">
          <label for={`${props.idPrefix}-start`}>Start</label>
          <input
            id={`${props.idPrefix}-start`}
            type="color"
            value={props.start}
            onInput={(e) => props.onStart(e.currentTarget.value)}
          />
        </div>
        <div class="field">
          <label for={`${props.idPrefix}-end`}>End</label>
          <input
            id={`${props.idPrefix}-end`}
            type="color"
            value={props.end}
            onInput={(e) => props.onEnd(e.currentTarget.value)}
          />
        </div>
      </div>
      <Show when={props.mode === "linear"}>
        <div class="field">
          <label for={`${props.idPrefix}-rot`}>
            Rotation ({props.rotation}°)
          </label>
          <input
            id={`${props.idPrefix}-rot`}
            type="range"
            min="0"
            max="360"
            step="1"
            value={props.rotation}
            onInput={(e) =>
              props.onRotation(Number(e.currentTarget.value) || 0)
            }
          />
        </div>
      </Show>
    </Show>
  );
}
