import { FONTS } from "@/branding";
import { hash } from "./hash";
import { delay } from "./wait";
import type { Collector, Outcome } from "./types";

const measurer = document.createElement("canvas").getContext("2d");

const measure = (font: string, sample: string) => {
  if (!measurer) return null;

  measurer.font = font;
  return measurer.measureText(sample);
};

const glyph = (sample: string) => {
  const result = measure("32px sans-serif", sample);
  if (!result) return null;

  return [
    result.width,
    result.actualBoundingBoxAscent,
    result.actualBoundingBoxDescent,
  ].join(",");
};

export const text: Record<string, Collector> = {
  fonts: async (context) => {
    const sample = "mmMwWLliI0fiflO&1";
    const bases = ["monospace", "sans-serif", "serif"];
    const baselines = bases.map(
      (base) => measure(`72px ${base}`, sample)?.width,
    );

    if (baselines.some((width) => width === undefined)) return { value: null };

    const webFonts = new Set(FONTS.map((font) => font.name));
    const candidates = [
      "Arial",
      "Arial Black",
      "Arial Narrow",
      "Arial Rounded MT Bold",
      "Bahnschrift",
      "Calibri",
      "Calibri Light",
      "Cambria",
      "Cambria Math",
      "Candara",
      "Cascadia Code",
      "Cascadia Mono",
      "Comic Sans MS",
      "Consolas",
      "Constantia",
      "Corbel",
      "Courier New",
      "Ebrima",
      "Franklin Gothic Medium",
      "Gabriola",
      "Gadugi",
      "Georgia",
      "HoloLens MDL2 Assets",
      "Impact",
      "Ink Free",
      "Javanese Text",
      "Leelawadee UI",
      "Lucida Console",
      "Lucida Sans Unicode",
      "Malgun Gothic",
      "Marlett",
      "Microsoft Himalaya",
      "Microsoft JhengHei",
      "Microsoft New Tai Lue",
      "Microsoft PhagsPa",
      "Microsoft Sans Serif",
      "Microsoft Tai Le",
      "Microsoft YaHei",
      "Microsoft Yi Baiti",
      "MingLiU-ExtB",
      "Mongolian Baiti",
      "MS Gothic",
      "MV Boli",
      "Myanmar Text",
      "Nirmala UI",
      "Palatino Linotype",
      "Segoe Fluent Icons",
      "Segoe MDL2 Assets",
      "Segoe Print",
      "Segoe Script",
      "Segoe UI",
      "Segoe UI Emoji",
      "Segoe UI Historic",
      "Segoe UI Symbol",
      "Segoe UI Variable",
      "SimSun",
      "Sitka Text",
      "Sylfaen",
      "Symbol",
      "Tahoma",
      "Times New Roman",
      "Trebuchet MS",
      "Verdana",
      "Webdings",
      "Wingdings",
      "Yu Gothic",
      "Aptos",
      "Aptos Display",
      "Aptos Narrow",
      "Grandview",
      "Seaford",
      "Skeena",
      "Tenorite",
      "Bierstadt",
      "Agency FB",
      "Algerian",
      "Baskerville Old Face",
      "Bauhaus 93",
      "Bell MT",
      "Berlin Sans FB",
      "Bernard MT Condensed",
      "Blackadder ITC",
      "Bodoni MT",
      "Book Antiqua",
      "Bookman Old Style",
      "Bradley Hand ITC",
      "Britannic Bold",
      "Broadway",
      "Brush Script MT",
      "Californian FB",
      "Calisto MT",
      "Castellar",
      "Centaur",
      "Century",
      "Century Gothic",
      "Century Schoolbook",
      "Chiller",
      "Colonna MT",
      "Cooper Black",
      "Copperplate Gothic Bold",
      "Curlz MT",
      "Edwardian Script ITC",
      "Elephant",
      "Engravers MT",
      "Eras Bold ITC",
      "Felix Titling",
      "Footlight MT Light",
      "Forte",
      "Freestyle Script",
      "French Script MT",
      "Garamond",
      "Gigi",
      "Gill Sans MT",
      "Gloucester MT Extra Condensed",
      "Goudy Old Style",
      "Goudy Stout",
      "Haettenschweiler",
      "Harlow Solid Italic",
      "Harrington",
      "High Tower Text",
      "Imprint MT Shadow",
      "Informal Roman",
      "Jokerman",
      "Juice ITC",
      "Kristen ITC",
      "Kunstler Script",
      "Lucida Bright",
      "Lucida Calligraphy",
      "Lucida Fax",
      "Lucida Handwriting",
      "Lucida Sans",
      "Lucida Sans Typewriter",
      "Magneto",
      "Maiandra GD",
      "Matura MT Script Capitals",
      "Mistral",
      "Modern No. 20",
      "Monotype Corsiva",
      "MS Outlook",
      "MS Reference Sans Serif",
      "MS Reference Specialty",
      "MT Extra",
      "Niagara Engraved",
      "Old English Text MT",
      "Onyx",
      "Palace Script MT",
      "Papyrus",
      "Parchment",
      "Perpetua",
      "Playbill",
      "Poor Richard",
      "Pristina",
      "Rage Italic",
      "Ravie",
      "Rockwell",
      "Rockwell Condensed",
      "Script MT Bold",
      "Showcard Gothic",
      "Snap ITC",
      "Stencil",
      "Tempus Sans ITC",
      "Tw Cen MT",
      "Viner Hand ITC",
      "Vivaldi",
      "Vladimir Script",
      "Wide Latin",
      "Wingdings 2",
      "Wingdings 3",
      "American Typewriter",
      "Andale Mono",
      "Apple Braille",
      "Apple Chancery",
      "Apple Color Emoji",
      "Apple SD Gothic Neo",
      "Apple Symbols",
      "AppleGothic",
      "AppleMyungjo",
      "Arial Hebrew",
      "Avenir",
      "Avenir Next",
      "Avenir Next Condensed",
      "Ayuthaya",
      "Baskerville",
      "Big Caslon",
      "Bodoni 72",
      "Bradley Hand",
      "Chalkboard",
      "Chalkboard SE",
      "Chalkduster",
      "Charter",
      "Cochin",
      "Copperplate",
      "Courier",
      "Didot",
      "DIN Alternate",
      "DIN Condensed",
      "Futura",
      "Geneva",
      "Gill Sans",
      "Heiti SC",
      "Helvetica",
      "Helvetica Neue",
      "Herculanum",
      "Hiragino Mincho ProN",
      "Hiragino Sans",
      "Hoefler Text",
      "Iowan Old Style",
      "Kailasa",
      "Kefa",
      "Kohinoor Devanagari",
      "Krungthep",
      "Lucida Grande",
      "Luminari",
      "Marker Felt",
      "Menlo",
      "Monaco",
      "Mshtakan",
      "New York",
      "Noteworthy",
      "Optima",
      "Osaka",
      "Palatino",
      "Party LET",
      "Phosphate",
      "PingFang SC",
      "PingFang TC",
      "Savoye LET",
      "SF Compact",
      "SF Mono",
      "SF Pro",
      "SF Pro Display",
      "Silom",
      "Skia",
      "Snell Roundhand",
      "Songti SC",
      "STHeiti",
      "STIX Two Text",
      "Superclarendon",
      "Thonburi",
      "Times",
      "Trattatello",
      "Zapf Dingbats",
      "Zapfino",
      "Adwaita Mono",
      "Adwaita Sans",
      "Arimo",
      "Bitstream Charter",
      "Bitstream Vera Sans",
      "C059",
      "Caladea",
      "Cantarell",
      "Carlito",
      "Comfortaa",
      "Courier 10 Pitch",
      "Cousine",
      "DejaVu Sans",
      "DejaVu Sans Mono",
      "DejaVu Serif",
      "Droid Sans",
      "Droid Sans Mono",
      "Droid Serif",
      "FreeMono",
      "FreeSans",
      "FreeSerif",
      "Gelasio",
      "Latin Modern Roman",
      "Liberation Mono",
      "Liberation Sans",
      "Liberation Serif",
      "Linux Biolinum O",
      "Linux Libertine O",
      "Nimbus Mono PS",
      "Nimbus Roman",
      "Nimbus Sans",
      "Noto Color Emoji",
      "Noto Emoji",
      "Noto Sans",
      "Noto Sans Arabic",
      "Noto Sans CJK JP",
      "Noto Sans CJK SC",
      "Noto Sans Devanagari",
      "Noto Sans Hebrew",
      "Noto Sans Mono",
      "Noto Serif",
      "Oxygen",
      "P052",
      "Symbola",
      "Terminus",
      "TeX Gyre Heros",
      "TeX Gyre Termes",
      "Tinos",
      "Ubuntu",
      "Ubuntu Condensed",
      "Ubuntu Mono",
      "Unifont",
      "URW Bookman",
      "URW Gothic",
      "Z003",
      "Fira Code",
      "Fira Mono",
      "Fira Sans",
      "FiraCode Nerd Font",
      "Geist",
      "Geist Mono",
      "Hack",
      "Hack Nerd Font",
      "Inter",
      "Iosevka",
      "JetBrains Mono",
      "JetBrainsMono Nerd Font",
      "Meslo LG S",
      "MesloLGS NF",
      "Monaspace Neon",
      "Recursive",
      "Roboto",
      "Roboto Condensed",
      "Roboto Mono",
      "Roboto Slab",
      "Source Code Pro",
      "Source Han Sans",
      "Source Han Serif",
      "Source Sans 3",
      "Source Sans Pro",
      "Source Serif Pro",
      "Victor Mono",
      "Font Awesome 6 Free",
      "Material Icons",
      "Acumin Pro",
      "Adobe Caslon Pro",
      "Adobe Garamond Pro",
      "Adobe Jenson Pro",
      "Bickham Script Pro",
      "Birch Std",
      "Blackoak Std",
      "Brush Script Std",
      "Chaparral Pro",
      "Charlemagne Std",
      "Cooper Std",
      "Giddyup Std",
      "Hobo Std",
      "Kozuka Gothic Pr6N",
      "Letter Gothic Std",
      "Lithos Pro",
      "Mesquite Std",
      "Minion Pro",
      "Myriad Pro",
      "Nueva Std",
      "OCR A Std",
      "Orator Std",
      "Poplar Std",
      "Prestige Elite Std",
      "Rosewood Std",
      "Stencil Std",
      "Tekton Pro",
      "Trajan Pro",
      "Anton",
      "Arvo",
      "Barlow",
      "Bebas Neue",
      "Bitter",
      "Cabin",
      "Comic Neue",
      "Cormorant Garamond",
      "Crimson Text",
      "Dancing Script",
      "DM Sans",
      "EB Garamond",
      "Josefin Sans",
      "Karla",
      "Lato",
      "Libre Baskerville",
      "Lobster",
      "Merriweather",
      "Montserrat",
      "Mukta",
      "Noto Sans JP",
      "Nunito",
      "Open Sans",
      "Oswald",
      "Pacifico",
      "Poppins",
      "Press Start 2P",
      "PT Sans",
      "PT Serif",
      "Quicksand",
      "Raleway",
      "Rubik",
      "Space Mono",
      "VT323",
      "Minecraft",
      "Minecraftia",
    ].filter((font) => !webFonts.has(font));

    const installed: string[] = [];
    for (let index = 0; index < candidates.length; index += 40) {
      const batch = candidates.slice(index, index + 40);

      installed.push(
        ...batch.filter((font) =>
          bases.some(
            (base, position) =>
              measure(`72px "${font}", ${base}`, sample)?.width !==
              baselines[position],
          ),
        ),
      );

      await delay(0);
    }

    return context.brave
      ? { value: installed, status: "noised" }
      : { value: installed };
  },

  glyphs: async (context) => {
    const scripts = [
      "ẞ",
      "Ω",
      "Ж",
      "Ա",
      "א",
      "ب",
      "ܐ",
      "ހ",
      "ߊ",
      "क",
      "ক",
      "ਕ",
      "ક",
      "କ",
      "க",
      "క",
      "ಕ",
      "ക",
      "ක",
      "ก",
      "ກ",
      "ཀ",
      "က",
      "ა",
      "한",
      "አ",
      "Ꭰ",
      "ᐁ",
      "ᚁ",
      "ᚠ",
      "ក",
      "ᠠ",
      "あ",
      "ア",
      "中",
      "ㄅ",
      "ꀀ",
      "ꔀ",
      "ꦄ",
      "ᬅ",
      "ⴰ",
      "ᱚ",
      "⠿",
      "⌘",
      "⏏",
      "☃",
      "⚧",
      "♚",
      "\u{1D504}",
      "\u{1D11E}",
      "\u{13000}",
      "\u{12000}",
      "\u{10000}",
      "\u{10330}",
      "\u{10300}",
      "\u{10450}",
      "\u{10400}",
      "\u{1E900}",
      "\u{11103}",
      "\u{1F701}",
      "\u{1F004}",
    ];

    const read = () => {
      const missing = [glyph("\u0378"), glyph("\u{10FFFD}")];
      const metrics = scripts.map(glyph);

      if (missing.includes(null) || metrics.includes(null)) return null;

      const coverage = scripts
        .map((sample, index) => {
          const astral = (sample.codePointAt(0) ?? 0) > 0xffff;
          return metrics[index] === missing[astral ? 1 : 0] ? "0" : "1";
        })
        .join("");

      const emoji = [
        "\u{1F600}",
        "\u{1F923}",
        "\u{1F970}",
        "\u{1F971}",
        "\u{1F972}",
        "\u{1FAE0}",
        "\u{1FAE8}",
        "\u{1F426}‍\u{1F525}",
        "\u{1FAE9}",
        "\u{1F1E8}\u{1F1E6}",
        "\u{1F44B}\u{1F3FD}",
        "\u{1F469}‍\u{1F4BB}",
      ].map(glyph);

      return {
        coverage,
        scripts: hash(metrics.join("|")),
        emoji: hash(emoji.join("|")),
      };
    };

    let value = read();
    for (let attempt = 0; attempt < 5; attempt++) {
      await delay(150);

      const next = read();
      if (JSON.stringify(next) === JSON.stringify(value)) break;

      value = next;
    }

    if (!value) return { value: null };

    return context.brave ? { value, status: "noised" } : { value };
  },

  font_metrics: () => {
    const families = [
      "sans-serif",
      "serif",
      "monospace",
      "system-ui",
      "cursive",
      "fantasy",
      "math",
      "emoji",
    ];

    const metrics = families.map((family) => {
      const result = measure(`16px ${family}`, "Hamburgefonstiv \u{1F600}☃");
      if (!result) return null;

      return [
        family,
        result.width,
        result.actualBoundingBoxAscent,
        result.actualBoundingBoxDescent,
        result.actualBoundingBoxLeft,
        result.actualBoundingBoxRight,
      ];
    });

    return { value: metrics.includes(null) ? null : metrics };
  },

  system: () => {
    const host = document.createElement("div");
    host.style.cssText =
      "position: fixed; left: 0; top: 0; visibility: hidden; pointer-events: none";

    const elements = [
      "caption",
      "icon",
      "menu",
      "message-box",
      "small-caption",
      "status-bar",
    ].map((keyword) => {
      const element = document.createElement("span");
      element.style.font = keyword;
      element.textContent = "a";
      return element;
    });

    const scroller = document.createElement("div");
    scroller.style.cssText = "width: 100px; height: 100px; overflow: scroll";

    host.append(...elements, scroller);
    document.body.append(host);

    const fonts = elements.map((element) => {
      const style = getComputedStyle(element);
      return [
        style.fontFamily,
        style.fontSize,
        style.fontWeight,
        style.fontStyle,
      ].join(" ");
    });

    const scrollbar = [
      scroller.offsetWidth - scroller.clientWidth,
      scroller.offsetHeight - scroller.clientHeight,
    ];

    host.remove();
    return { value: { fonts, scrollbar } };
  },

  dom_rect: () => {
    const host = document.createElement("div");
    host.style.cssText =
      "position: fixed; left: 0; top: 0; visibility: hidden; pointer-events: none; width: 400px; font: 16px/20px monospace";

    const specimens = [
      "transform: rotate(33.3deg) skewX(12.7deg); font: 13.37px serif",
      "transform: scale(1.137) rotate(-17deg); font: italic 15.5px sans-serif",
      "transform: perspective(100px) rotateY(23deg); font: 11.1px monospace",
      "width: 33.333%; font: 17.7px system-ui; letter-spacing: 0.37px",
    ];

    for (const style of specimens) {
      const element = document.createElement("span");
      element.style.cssText = `display: inline-block; ${style}`;
      element.textContent = "Cwm fjordbank gly 0123 ÿ";
      host.append(element);
    }

    document.body.append(host);

    const origin = host.getBoundingClientRect();
    const rects = [...host.children].map((child) => {
      const rect = child.getBoundingClientRect();
      return [rect.x - origin.x, rect.y - origin.y, rect.width, rect.height];
    });

    host.remove();
    return { value: hash(JSON.stringify(rects)) };
  },
};
