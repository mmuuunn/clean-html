<p align="center">
  <img src="assets/clean-html-drawing-v3.png" alt="A friendly binder-clip editor brushing repetitive flourishes off a document, drawn with lightly imperfect black pen lines" width="780">
</p>

<p align="center"><em>Brush away the AI slop. Keep the ideas.</em><br>
A little binder-clip editor sweeps away repetitive filler and decorative noise, keeping the ideas and images that matter.</p>

# Clean HTML

[한국어](README.md) · [English](README.en.md)

An MIT-licensed, open-source Codex skill and standalone builder that turns notes, documents, and photos into clean, self-contained HTML. It supports text-only, photo-only, and mixed material, with fonts, images, styles, and scripts embedded in a single file. Text-only documents use a comfortable reading column; mixed documents place photos beside the relevant text and stack them on mobile.

The binder clip holds the ideas together while a small brush removes the excess. The output uses Korean serif typography, generous margins, thin rules, a numbered table of contents, and a simple light/dark switch.

## What it does

- Accepts material supplied in chat, notes, transcripts, TXT, Markdown, documents, and photos through an agent workflow.
- Supports text-only, photo-only, and mixed documents without empty image placeholders.
- Embeds images, subsetted regular/bold fonts, CSS, and JavaScript in **one HTML file**.
- Keeps consecutive introductory paragraphs at a shared width, with a natural final line.
- Compresses images to WebP while preserving source files, and provides click-to-enlarge images.

The agent reads and organizes the source material; the builder does not independently extract every document format or interpret photos. Reading PDFs, office documents, URLs, or audio requires the relevant tools in the agent's environment. Direct builder input is JSON, Markdown, or plain text.

## Preview

![Example reader document](examples/preview.png)

## Install

Requirements: **Node.js 22+, Python 3.10+, Git**. Codex is needed for the skill workflow; the builder can run independently.

```sh
git clone https://github.com/mmuuunn/clean-html.git
cd clean-html
npm ci
python -m pip install -r requirements.txt
```

For a personal Codex skill installation, clone into `~/.codex/skills/clean-html` instead, then run the dependency commands there. In Windows PowerShell, use `"$HOME/.codex/skills/clean-html"`. Check an existing directory before replacing it, and discover the installed skill in a new Codex chat.

## Use

Give Codex your material and ask:

```text
$clean-html Turn these notes into a clean, self-contained HTML document.
$clean-html Arrange this text and the attached photos into a readable document.
```

Or build prepared source directly:

```sh
node scripts/build.mjs examples/document.json output/example.html
node scripts/build.mjs /path/to/source.txt /path/to/result.html
node scripts/build.mjs /path/to/source.md /path/to/result.html
```

See [the input schema](references/input-format.md) for image placement and options, and [SKILL.md](SKILL.md) for the agent workflow (both in Korean). To customize the template, copy it and pass `--template /path/to/template.html`.

## Verify and share

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node scripts/verify.mjs output/example.html output/verification
```

The verifier copies **only the HTML** into an empty temporary directory, then checks desktop, mobile, and JavaScript-disabled rendering, image decoding, external resources, overflow, and available interactions. Add `--webkit` after installing that engine with `npx playwright install webkit`. Set `PLAYWRIGHT_MODULE` to reuse an existing installation.

Send the reader the final HTML file. The `.build.json` and verification images are production records. Fonts and images display offline; following external source links may require internet access.

Default images use a maximum edge of 1800px and WebP quality 84, adjustable per document. Base64 embedding increases the compressed image size by roughly one third. WebP targets Safari/iOS 14+. If a file preview blocks JavaScript, basic text and images remain available while zoom and theme controls cannot run. Browser verification does not establish compatibility with the actual iOS KakaoTalk attachment preview.

## License and contributions

Original code, skill instructions, and templates are released under the [MIT License](LICENSE). Fonts, language data, and dependencies retain their [respective licenses](THIRD_PARTY_NOTICES.md). This license does not change the rights of user-supplied documents or photos.

Issues and pull requests are welcome. For layout problems, share a minimal reproducible example, viewport size, and browser details rather than private source material.
