"""Build reviewed static assets only. Run with python scripts/build-release.py [--sdk]."""
import argparse
import json
import re
from urllib.parse import urlsplit
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'output/release'
OUT.mkdir(parents=True, exist_ok=True)


def read(name):
    return (ROOT / name).read_text(encoding='utf-8')


def relay_files():
    files = re.findall(r"'\./([a-zA-Z0-9./_-]+)'", read('relay07/sw.js').split('];')[0])
    return files + ['THIRD_PARTY_NOTICES.txt', 'licenses/VT323.txt']


def relay_page(portal):
    """Relay 07 in English. The portal version has no manifest and no service worker."""
    html = read('relay07/index.html').replace('<html lang="vi">', '<html lang="en">')
    if portal:
        html = html.replace('<html lang="en">', '<html lang="en" data-edition="portal">')
        html = re.sub(r'    <link rel="manifest".*?\n', '', html)
    html = html.replace('Game chạy và bắn pixel cho 1 đến 2 người: 10 màn, 10 trùm, 3 đặc vụ.', 'Pixel run and gun for 1 to 2 players: 10 stages, 10 bosses, 3 agents.')
    return html.replace('<title>Relay 07: Mật Tuyến</title>', '<title>Relay 07 | BeeStudio</title>')


def relay(name, sdk=False):
    """Relay 07 alone for game portals: no way back to CASECLOSED, ads only in the SDK build."""
    files = relay_files()
    html = re.sub(r'.*<button type="button" id="home".*\n', '', relay_page(portal=True))
    if sdk:
        files.append('js/relay-platform.js')
        html = html.replace('</body>', '    <script src="./js/relay-platform.js"></script>\n</body>')
    pack(name, files, html, {}, ROOT / 'relay07')


def build(name, english=False, itch_url=None):
    shell = read('sw.js')
    files = re.findall(r"'\./([a-zA-Z0-9./_-]+)'", shell.split('];')[0])
    assert 'index.html' in files and 'js/locale.js' in files
    files += ['THIRD_PARTY_NOTICES.txt', 'licenses/Bootstrap.txt', 'licenses/NES.txt', 'licenses/VT323.txt']
    files += ['relay07/' + path for path in relay_files()]
    html = read('index.html')
    changes = {}
    if english:
        changes['relay07/index.html'] = relay_page(portal=bool(itch_url))
        html = html.replace('<html lang="vi">', '<html lang="en">')
        html = html.replace('Ai là gián điệp? Vào phòng chơi cùng bạn bè ngay trên trình duyệt.', 'Who is the spy? Join your friends in the browser.')
    if itch_url:
        url = urlsplit(itch_url)
        if url.scheme != 'https' or not re.fullmatch(r'[a-z0-9-]+\.itch\.io', url.netloc) or not re.fullmatch(r'/[a-z0-9-]+',url.path) or url.query or url.fragment:
            raise ValueError('Use the public itch.io project URL')
        html = html.replace('<body>', f'<body data-invite-page="{itch_url}">')
        html = re.sub(r'    <link rel="manifest".*?\n', '', html)
        files.remove('site.webmanifest')
        files.append('licenses/PeerJS.txt')
    else:
        files += ['sw.js', 'relay07/sw.js', 'licenses/PeerJS.txt']
        if english:
            meta = json.loads(read('site.webmanifest'))
            meta.update(name='CASECLOSED - Undercover', lang='en',
                        description='Play Who Is the Spy with friends on one phone or in an online room.')
            changes['site.webmanifest'] = json.dumps(meta, indent=2)
            changes['sw.js'] = shell.replace('caseclosed-shell-', 'caseclosed-en-shell-')
    pack(name, files, html, changes, ROOT)


def pack(name, files, html, changes, source):
    changes['index.html'] = html
    for link in re.findall(r'(?:src|href)="\./([^"?]+)', html):
        assert link in files, link
    target = OUT / (name + '.zip')
    with ZipFile(target, 'w', compression=ZIP_DEFLATED, compresslevel=9) as zipfile:
        for path in sorted(files):
            assert '..' not in path and not path.startswith(('.', '/'))
            assert Path(path).suffix in {'.css', '.js', '.html', '.webmanifest', '.svg', '.png', '.woff2', '.txt'}
            data = changes[path].encode() if path in changes else (source / path).read_bytes()
            zipfile.writestr(path, data)
    with ZipFile(target) as built:
        assert built.testzip() is None and len(files) == len(set(files))
    print(target.name, len(files), 'files', target.stat().st_size, 'bytes')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--sdk', action='store_true', help='Add a separate CrazyGames SDK integration for QA')
    parser.add_argument('--itch-url', help='Build the complete game for this itch.io project page')
    args = parser.parse_args()
    if args.itch_url:
        build('CASECLOSED-itch', english=True, itch_url=args.itch_url)
        raise SystemExit(0)
    build('CASECLOSED-VI')
    build('CASECLOSED-EN', english=True)
    relay('Relay-07-Basic')
    if args.sdk:
        relay('Relay-07-SDK-test', sdk=True)
