# Third-party notices

The root MIT license covers this project's original skill instructions, scripts, and templates. It does not replace the licenses of bundled fonts, language data, dependencies, or user-provided material.

- **Nanum Myeongjo Regular/Bold**: Copyright NHN Corporation. SIL Open Font License 1.1, with reserved font names. Original fonts and the full license are included in [assets/fonts/](assets/fonts/). Font subsets use the internal family name `ReaderMyeongjo`.
- **American English hyphenation patterns**: Copyright (C) 1990, 2004, 2005 Gerard D.C. Kuiken. Redistribution with or without modification is permitted when the copyright and permission notices are preserved. Original [TeX source](assets/hyph-en-us.tex) and [notice](assets/licenses/hyphenation.txt) are included. The data is converted to Hypher's representation at build time.
- **tex-linebreak**: Robert Knight, MIT as declared in the distributed package metadata. [Attribution and license](assets/licenses/tex-linebreak.txt) are included.
- **Hypher**: Bram Stein, BSD-3-Clause. The installed package's `BSD.txt` is included in generated HTML notices.
- **linebreak, unicode-trie, fflate**: MIT. Their installed license files are included in generated HTML notices.
- **marked, esbuild, fontTools**: MIT, used during production. See their respective installed distributions for full notices.
- **Pillow/libwebp**: Pillow HPND and libwebp BSD-3-Clause, used during image preparation. See their respective distributions.
- **Playwright**: Apache-2.0, optional browser verification tooling. It is not embedded in reader documents.

Upstream repositories and operational limits are listed in [references/tools.md](references/tools.md). Reader documents preserve bundled runtime/font notices in HTML comments. Input texts, photos, and other third-party media remain subject to their original rights.
