"""Read build-only settings from stdin; return embedded fonts and compressed pictures."""
from pathlib import Path
from io import BytesIO
import base64
import json
import sys
from PIL import Image, ImageOps
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont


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
    fonts, font_info = [], []
    custom = config.get('fonts')
    if custom is not None:
        if not isinstance(custom, dict) or not all(isinstance(custom.get(k), str) and custom[k] for k in ('regular', 'bold', 'license')):
            raise ValueError('fonts requires regular, bold, and license file paths.')
        font_paths = [base / custom['regular'], base / custom['bold']]
        font_license = (base / custom['license']).read_text(encoding='utf-8')
        if not font_license.strip():
            raise ValueError('Font license file is empty.')
    else:
        font_paths = [assets / 'fonts' / 'NanumMyeongjo-Regular.ttf', assets / 'fonts' / 'NanumMyeongjo-Bold.ttf']
        font_license = (assets / 'fonts' / 'OFL.txt').read_text(encoding='utf-8')
    characters = config['text'] + ''.join(chr(i) for i in range(32, 127))
    for filename, weight, style in zip(font_paths, [400, 700], ['Regular', 'Bold']):
        font = TTFont(filename, recalcTimestamp=False)
        if 'OS/2' in font and font['OS/2'].fsType & 0x0002:
            raise ValueError(f'Font disallows embedding: {filename.name}')
        if 'OS/2' in font and font['OS/2'].fsType & 0x0300:
            raise ValueError(f'Font disallows outline subsetting/embedding: {filename.name}')
        family = font['name'].getDebugName(1)
        if 'fvar' in font:
            axes = {a.axisTag: a.defaultValue for a in font['fvar'].axes}
            for axis in font['fvar'].axes:
                if axis.axisTag == 'wght':
                    if not axis.minValue <= weight <= axis.maxValue:
                        raise ValueError(f'{filename.name} does not support weight {weight}.')
                    axes['wght'] = weight
            instantiateVariableFont(font, axes, inplace=True)
        missing = sorted(set(characters) - {chr(cp) for cp in font.getBestCmap()} - set('\n\r\t'))
        font_info.append({'family': family, 'weight': weight, 'file': filename.name,
                          'missingCharacterCount': len(missing), 'missingCharacters': missing[:16]})
        options = subset.Options()
        options.drop_tables.append('FFTM')
        worker = subset.Subsetter(options=options)
        worker.populate(text=characters)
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
    print(json.dumps({'images': pictures, 'fontStyles': '\n'.join(fonts),
                      'fontInfo': font_info, 'fontLicense': font_license}, ensure_ascii=True))


if __name__ == '__main__':
    main()
