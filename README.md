<p align="center">
  <img src="assets/clean-html-drawing-v3.png" alt="종이집게 편집자가 작은 솔로 문서의 반복무늬와 과한 장식을 털어내는 손그림" width="780">
</p>

<p align="center"><em>Brush away the AI slop. Keep the ideas.</em><br>
A little binder-clip editor sweeps away repetitive filler and decorative noise, keeping the ideas and images that matter.</p>

# Clean HTML

[한국어](README.md) · [English](README.en.md)

**글·메모·문서·사진을 단정한 독자용 HTML 한 파일로 만드는 Codex 스킬입니다.**

An MIT-licensed, open-source Codex skill for turning notes, documents, and photos into clean, self-contained HTML. It supports text-only, photo-only, and mixed material, with fonts, images, styles, and scripts embedded in a single file.

## 무엇을 만드나요?

- 명조체 보통·굵게, 넉넉한 여백, 흰검정 토글, 번호 목차
- 사진이 없으면 본문 중심, 사진이 있으면 PC 두 열·모바일 한 열
- 이어지는 도입 문단은 같은 폭을 공유하고 마지막 줄은 자연스럽게 정렬
- 사진 확대와 반응형 배치, 원본을 보존하는 WebP 압축
- 사진·글꼴까지 내장한 오프라인 단일 HTML

## 결과 예시

<details>
<summary>한국어 · 문턱에서 시작되는 건축</summary>

![한국어 문서 예시](examples/preview-ko.png)

[예시 원고](examples/document.json)

</details>

<details>
<summary>English · A Place to Pause</summary>

![English document example](examples/preview-en.png)

[Example source](examples/document.en.json)

</details>

채팅의 글, 메모, TXT, Markdown, 녹취, 문서, 사진 등이 입력이 될 수 있습니다. 에이전트가 자료를 읽고 원고를 구성하며, 빌더 자체가 모든 문서 형식을 추출하거나 사진을 해석하는 것은 아닙니다. PDF·문서·URL·녹취를 읽는 데에는 해당 환경의 도구가 필요합니다.

## 설치

필요 환경: **Node.js 22 이상, Python 3.10 이상, Git**. 스킬로 쓰려면 Codex가 필요하며, 빌더는 독립 실행할 수 있습니다.

원하는 폴더에 복제하고 의존성을 설치합니다.

```sh
git clone https://github.com/mmuuunn/clean-html.git
cd clean-html
npm ci
python -m pip install -r requirements.txt
```

Codex 개인 스킬로 설치하려면 Codex 스킬 디렉터리 안의 `clean-html` 폴더로 복제합니다. 기본 위치의 예시는 아래와 같습니다. 이미 같은 폴더가 있으면 덮어쓰지 말고 기존 설치를 확인하세요.

```sh
git clone https://github.com/mmuuunn/clean-html.git ~/.codex/skills/clean-html
```

Windows PowerShell에서는 `~/.codex/skills/clean-html` 대신 `"$HOME/.codex/skills/clean-html"`을 사용할 수 있습니다. 의존성 설치 명령은 복제한 폴더에서 실행합니다. 설치된 스킬은 새 Codex 채팅에서 확인하세요.

## 사용

Codex에서 자료를 제공하고 요청합니다.

```text
$clean-html 이 메모를 단정한 HTML 한 파일로 정리해줘.
$clean-html 이 문서와 첨부 사진을 함께 읽을 수 있게 만들어줘.
$clean-html 사진 없이 본문만 구성해줘.
```

완성된 원고는 직접 빌드할 수도 있습니다.

```sh
node scripts/build.mjs examples/document.json output/example.html
node scripts/build.mjs /path/to/source.txt /path/to/result.html
node scripts/build.mjs /path/to/source.md /path/to/result.html
```

사진을 포함하는 제작용 JSON과 Markdown 형식은 [입력 형식 안내](references/input-format.md)를 참고하세요. 파일을 읽고 정리하는 에이전트 작업은 [SKILL.md](SKILL.md)에 정의되어 있습니다. 표준 템플릿을 바꾸려면 복사본을 만들고 `--template /path/to/template.html`을 지정합니다.

## 언어와 글꼴 바꾸기

한국어와 영어에 같은 스타일을 적용합니다. 기본 나눔명조는 한글·영문을 모두 포함하며, 한국어·영어 UI는 원고에서 자동 선택됩니다. 혼합 문서에서는 JSON의 `"lang": "ko"` 또는 `"lang": "en"`으로 목차·버튼의 언어를 고를 수 있습니다.

다른 글꼴은 JSON에 아래 설정을 추가하면 됩니다. 생성기 코드를 고치거나 받는 사람이 글꼴을 설치할 필요가 없습니다.

```json
"fonts": {
  "regular": "fonts/MyFont-Regular.ttf",
  "bold": "fonts/MyFont-Bold.ttf",
  "license": "fonts/OFL.txt"
}
```

파일 경로는 원고 JSON 기준입니다. HTML 내장·서브셋을 허용하는 글꼴과 허가문을 사용하세요. 가변 글꼴은 보통·굵게에 같은 파일을 지정하면 400/700 굵기로 추출합니다. 실제 글꼴 이름과 문자 누락 여부는 `.build.json`에 기록합니다. 영문 전용 글꼴은 한글이 포함되지 않을 수 있습니다. 자세한 내용은 [글꼴 교체 안내](references/input-format.md#글꼴-교체)에 있습니다.

<details>
<summary>글꼴 교체 예시 · Source Serif 4로 바꾼 영문</summary>

![Custom font example with Source Serif 4](examples/preview-font.png)

같은 영문 원고에 글꼴만 바꾼 결과입니다. Source Serif 4는 이 저장소에 포함되지 않으며 [Google Fonts의 OFL 배포본](https://github.com/google/fonts/tree/main/ofl/sourceserif4)으로 확인했습니다.

</details>

## 검증과 공유

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node scripts/verify.mjs output/example.html output/verification
```

검증기는 HTML만 빈 임시 폴더에 복사하고 PC·모바일·JavaScript 비활성 상태에서 이미지 표시, 외부 리소스, 가로 넘침, 목차·토글·확대를 확인합니다. `--webkit`을 추가하려면 먼저 `npx playwright install webkit`으로 해당 엔진을 준비합니다. 기존 Playwright 설치는 `PLAYWRIGHT_MODULE` 환경변수로 지정할 수 있습니다.

수신자에게는 **결과 HTML 한 개만** 보내면 됩니다. `.build.json`과 검증 화면은 제작 기록입니다. 기본 화면에 인터넷이 필요하지 않지만, 출처 링크를 클릭하면 인터넷이 필요할 수 있습니다.

사진 기본값은 긴 변 1800px, WebP quality 84이며 자료에 맞춰 조절할 수 있습니다. base64 내장 때문에 HTML은 압축 사진 합계보다 커집니다. JavaScript를 막는 미리보기에서는 본문과 사진을 읽을 수 있도록 만들지만 확대·토글은 실행되지 않습니다. 브라우저 검증은 실제 아이폰 카카오톡 파일 미리보기 검증을 대신하지 않습니다. WebP는 Safari/iOS 14 이상을 대상으로 합니다.

## 라이선스와 기여

직접 작성한 코드·스킬·템플릿은 [MIT License](LICENSE)로 공개합니다. 사용·수정·재배포·상업적 사용이 가능하며 저작권과 허가문을 보존해야 합니다. 글꼴·영문 조판 데이터·외부 라이브러리는 [별도 허가문](THIRD_PARTY_NOTICES.md)을 따릅니다. 사용자가 넣은 문서와 사진의 권리는 이 저장소의 라이선스로 바뀌지 않습니다.

버그 제보와 개선 제안은 Issues 또는 Pull Request로 남겨 주세요. 화면 문제는 개인 자료 대신 재현 가능한 최소 원고와 화면 크기, 브라우저 정보를 함께 알려 주시면 좋습니다.
