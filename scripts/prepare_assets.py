"""Read build-only settings from stdin; return embedded fonts and compressed pictures."""
from pathlib import Path
from io import BytesIO
import base64
import json
import sys
from PIL import Image, ImageOps
from fontTools import subset
from fontTools.ttLib import TTFont


def data_url(mime, data):
    return f'data:{mime};base64,' + base64.b64encode(data).decode('ascii')


def main():
    config = json.loads(sys.stdin.buffer.read().decode('utf-8'))
    base = Path(config['base'])
    assets = Path(__file__).resolve().parent.parent / 'assets'
    pictures = []
    for item in config.get('images', []):
        source = (base / item['path']).resolve()
        with Image.open(source) as opened:
            image = ImageOps.exif_transpose(opened)
            image.thumbnail((config.get('imageMaxEdge', 1800),) * 2, Image.Resampling.LANCZOS)
            if image.mode not in ('RGB', 'RGBA'):
                image = image.convert('RGBA' if 'transparency' in image.info else 'RGB')
            stream = BytesIO()
            image.save(stream, 'WEBP', quality=config.get('imageQuality', 84),
                       method=6, lossless=item.get('lossless', False))
            encoded = stream.getvalue()
            pictures.append({**item, 'src': data_url('image/webp', encoded),
                             'width': image.width, 'height': image.height,
                             'sourceBytes': source.stat().st_size, 'encodedBytes': len(encoded)})
    fonts = []
    for filename, weight, style in [('NanumMyeongjo-Regular.ttf', 400, 'Regular'),
                                    ('NanumMyeongjo-Bold.ttf', 700, 'Bold')]:
        font = TTFont(assets / 'fonts' / filename, recalcTimestamp=False)
        options = subset.Options()
        options.drop_tables.append('FFTM')
        worker = subset.Subsetter(options=options)
        worker.populate(text=config['text'] + '목차 다크 모드 닫기 확대 × ＋ −' + ''.join(chr(i) for i in range(32, 127)))
        worker.subset(font)
        # Subsets use a new internal family name to respect the OFL reserved name.
        for name in font['name'].names:
            replacement = {1: 'ReaderMyeongjo', 2: style, 3: f'ReaderMyeongjo-{style}',
                           4: f'ReaderMyeongjo {style}', 6: f'ReaderMyeongjo-{style}',
                           16: 'ReaderMyeongjo', 17: style}.get(name.nameID)
            if replacement:
                name.string = replacement.encode(name.getEncoding())
        font.flavor = 'woff'
        stream = BytesIO()
        font.save(stream)
        fonts.append(f'@font-face{{font-family:ReaderMyeongjo;src:url({data_url("font/woff", stream.getvalue())}) format("woff");font-style:normal;font-weight:{weight};font-display:swap}}')
    print(json.dumps({'images': pictures, 'fontStyles': '\n'.join(fonts)}, ensure_ascii=True))


if __name__ == '__main__':
    main()
