# 재사용 도구와 한계

문서 해석·주제 구성은 에이전트가 맡고, 반복 가능한 HTML 배치·사진 압축·내장·검증만 스크립트로 고정했다. 일반 웹사이트 생성기나 Pandoc의 기본 문서 출력 대신 이번에 확인한 편집 스타일을 자산으로 재사용한다. Markdown 파서나 조판 알고리즘을 새로 구현하지 않는다.

| 도구 | 쓰임·허가·판단 |
|---|---|
| [marked](https://github.com/markedjs/marked) | MIT. Node에서 Markdown 파싱. HTML 살균기는 아니므로 raw HTML은 renderer에서 문자로 출력하고 링크 프로토콜을 제한한다. |
| [tex-linebreak](https://github.com/robertknight/tex-linebreak) | MIT. Knuth–Plass 줄바꿈. 범위가 좁은 조판 도구이므로 실패하면 CSS 본문으로 남기는 기존 경로를 유지한다. |
| [linebreak](https://github.com/foliojs/linebreak) | MIT. Unicode UAX #14 줄바꿈 후보. 자주 바뀌지 않는 알고리즘 구현이므로 고정 버전을 사용한다. |
| [Hypher](https://github.com/bramstein/hypher) · [영문 패턴](https://github.com/hyphenation/tex-hyphen/blob/master/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-en-us.tex) | Hypher는 BSD-3-Clause. 패턴은 Kuiken 저작권·허가문 보존 조건으로 재배포 가능하다. 허가문이 npm 패키지에서 빠진 hyphenation.en-us 대신 공식 TeX 원문과 허가문을 보존하고 빌드 시 데이터 형식만 변환한다. |
| [esbuild](https://github.com/evanw/esbuild) | MIT. 브라우저 조판 JS를 하나로 묶는 제작 도구. 결과는 런타임 CDN에 의존하지 않는다. |
| [Pillow](https://github.com/python-pillow/Pillow) · [libwebp](https://github.com/webmproject/libwebp) | Pillow HPND, libwebp BSD-3-Clause. EXIF 방향 반영·리사이즈·WebP 압축. 원본을 바꾸지 않는다. WebP는 Safari/iOS 14+ 지원이며 앱 미리보기의 지원은 별도로 확인해야 한다. |
| [fontTools](https://github.com/fonttools/fonttools) | MIT. 사용 문자만 WOFF로 추출. 제작 환경에서만 필요하다. |
| [Nanum Myeongjo](https://github.com/google/fonts/tree/main/ofl/nanummyeongjo) | SIL OFL 1.1. 공식 Google Fonts 원본 Regular/Bold와 OFL을 포함. 서브셋 내부 이름은 ReaderMyeongjo로 변경한다. Windows 설치 글꼴에 의존하지 않는다. |
| [Playwright](https://playwright.dev/docs/intro) | Apache-2.0. 사용자 포커스와 분리한 headless 검증. Chromium file/offline과 Windows WebKit HTTP 검증은 실제 iOS 카카오톡 검증을 대체하지 않는다. |

버전은 `package-lock.json`으로 고정한다. 설치된 JS 라이브러리의 허가문을 출력 HTML 주석에도 포함하고 글꼴 OFL을 동봉한다. 라이브러리 원본/설치 폴더를 Git에 복사하지 않는다. 폰트 원본은 `assets/fonts/`의 별도 허가문을 따른다.

base64 내장은 압축 이미지보다 약 1/3 커진다. 수 MB 사진이 여러 장이면 HTML이 커지는 한계가 있다. 독자 가독성을 본 뒤 크기·품질을 조절하며 ‘가장 작다’고 보고하지 않는다. 인터넷 출처 링크는 클릭 시 인터넷이 필요하지만 기본 본문·이미지·폰트 표시는 오프라인이어야 한다.
