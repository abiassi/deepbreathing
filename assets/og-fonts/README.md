# OG image fonts

The build draws `/og/t/*.png` with these files (`src/lib/og-fonts-static.ts`).
They reproduce the fonts `/og` fetched from Google Fonts at request time, so
the static images match the old ones.

| File | Source |
|---|---|
| `Inter-Regular.ttf`, `Inter-Bold.ttf` | Google Fonts `Inter` v20, weights 400 and 700, unmodified |
| `NotoSansJP-Regular-NoInter.ttf` | Google Fonts `Noto Sans JP` v57, weight 400, subset (below) |

## Why Noto Sans JP is subset

For a Japanese title, `@vercel/og` fetched Noto Sans JP with `text=` set to
the characters Inter lacks. Satori picks one font per word from its first
character, so in a word like `：60秒` the digits came from Inter only because
that subset had no digits. The vendored font therefore keeps only the code
points Inter does not cover, plus the space Google always adds, and the
layout features Google's subsets carry:

```sh
pyftsubset NotoSansJP-Regular.ttf \
  --unicodes-file=<code points in Noto Sans JP's cmap and in neither Inter file, plus U+0020> \
  --layout-features='halt,palt,vert,vhal,vpal,vrt2' \
  --name-IDs='*' --name-languages='*' --notdef-outline \
  --output-file=NotoSansJP-Regular-NoInter.ttf
```

Google subsets per request, and its kerning data depends on which glyphs are
in the subset, so some Japanese titles can still land about 1 px apart from
the old images.

Both families are licensed under the SIL Open Font License 1.1; see
`Inter-OFL.txt` and `NotoSansJP-OFL.txt`.

## Wave 2 font selection

Pass the full text to draw and the locale to the font loader. At build time,
call `loadStaticOgFonts(text, locale)`. At request time, call
`loadOgFonts({ text, locale })`. The legacy `{ jpSubset }` option still
requests Noto Sans JP at weight 700.

| Text | Noto fallback |
|---|---|
| Hangul, or Han with `ko` or `ko-KR` | Noto Sans KR |
| Han with `zh-TW`, or Bopomofo without a Korean locale | Noto Sans TC |
| Kana or Han without a Wave 2 locale | Noto Sans JP |
| Text without CJK characters | Inter only |

Use `zh-TW` for Traditional Chinese titles with Han characters such as
`箱式呼吸`. The same characters can appear in Japanese, so without the
locale the loader selects Noto Sans JP.

The runtime loader requests a weight 700 TrueType subset from Google Fonts
using `text=`. Static rendering uses weight 400. It reads
`NotoSansKR-Regular-NoInter.ttf` or `NotoSansTC-Regular-NoInter.ttf` from this
directory when available. If the selected file is absent, the build requests
a weight 400 subset using the title. Builds that render Wave 2 titles need
access to `fonts.googleapis.com` and `fonts.gstatic.com` for that fallback.

For an offline Wave 2 build, instantiate the selected Noto Sans variable font
at weight 400. Apply the Japanese subsetting recipe above to the instance,
save it with the corresponding filename, and include the upstream SIL Open
Font License 1.1. The regular subsets from the current upstream font files
are about 5.5 MiB for KR and 6.6 MiB for TC. The repository uses on-demand
subsets for Wave 2.

Run the live Google Fonts and ImageResponse check with
`CHECK_OG_FONTS_LIVE=1 node --test scripts/tests/og-fonts.test.mjs`.
