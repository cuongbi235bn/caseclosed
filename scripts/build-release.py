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


def segment(text, start, end):
    i = text.index(start)
    return text[i:text.index(end, i + len(start))]


def portal(html, sdk):
    # Use the very same controls and game screens as the offline client.
    head = html[:html.index('<body>')]
    head = re.sub(r'    <(?:meta property="og:|meta name="twitter:|link rel="manifest"|script defer|link [^>]*href="./css/intro.css")[^\n]*\n', '', head)
    head = head.replace('CASECLOSED - Điệp Vụ Tối Mật', 'Relay 07 | BeeStudio').replace('CASECLOSED', 'Relay 07')
    head = re.sub(r'<meta name="description".*?>', '<meta name="description" content="Run, jump and break the spy network in four pixel-art stages. Play solo or with a friend.">', head)
    buttons = segment(html, '<button id="case-music"', '</button>') + '</button>\n'
    buttons += segment(html, '<button type="button" id="lang-switch"', '</button>') + '</button>\n'
    screens = segment(html, '<div id="contra-title-screen"', '<!-- ONLINE: MENU')
    screens = re.sub(r' *<button onclick="switchScreen\(\'mode-screen\'\)">.*?</button>', '', screens)
    dialog = segment(html, '<dialog id="custom-modal-overlay"', '</dialog>') + '</dialog>\n'
    scripts = ['locale', 'core', 'music', 'arcade', 'arcade-art', 'progress']
    if sdk:
        scripts.append('relay-platform')
    tags = ''.join(f'<script src="./js/{name}.js"></script>\n' for name in scripts)
    return head + '<body data-relay>\n' + buttons + screens + dialog + tags + '</body>\n</html>\n'


def build(name, english=False, arcade=False, sdk=False, itch_url=None):
    shell = read('sw.js')
    files = re.findall(r"'\./([a-zA-Z0-9./_-]+)'", shell.split('];')[0])
    assert 'index.html' in files and 'js/locale.js' in files
    files += ['THIRD_PARTY_NOTICES.txt', 'licenses/Bootstrap.txt', 'licenses/NES.txt', 'licenses/VT323.txt']
    html = read('index.html')
    changes = {}
    if english:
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
    elif arcade:
        html = portal(html, sdk)
        assert 'og:' not in html
        files = [f for f in files if f not in {
            'vendor/peerjs.min.js', 'js/reconnect.js', 'js/online.js', 'js/offline.js',
            'js/words.js', 'js/english-words.js', 'skyline.js', 'title.svg', 'site.webmanifest', 'css/intro.css'}]
        changes['THIRD_PARTY_NOTICES.txt'] = read('THIRD_PARTY_NOTICES.txt').split('PeerJS')[0]
        if sdk:
            files.append('js/relay-platform.js')
    else:
        files += ['sw.js', 'licenses/PeerJS.txt']
        if english:
            meta = json.loads(read('site.webmanifest'))
            meta.update(name='CASECLOSED - Undercover', lang='en',
                        description='Play Who Is the Spy with friends or take on Relay 07 solo or in local co-op.')
            changes['site.webmanifest'] = json.dumps(meta, indent=2)
            changes['sw.js'] = shell.replace('caseclosed-shell-', 'caseclosed-en-shell-')
    changes['index.html'] = html
    for link in re.findall(r'(?:src|href)="\./([^"?]+)', html):
        assert link in files, link
    target = OUT / (name + '.zip')
    with ZipFile(target, 'w', compression=ZIP_DEFLATED, compresslevel=9) as zipfile:
        for path in sorted(files):
            assert '..' not in path and not path.startswith(('.', '/'))
            assert Path(path).suffix in {'.css', '.js', '.html', '.webmanifest', '.svg', '.png', '.woff2', '.txt'}
            data = changes[path].encode() if path in changes else (ROOT / path).read_bytes()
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
    build('Relay-07-Basic', english=True, arcade=True)
    if args.sdk:
        build('Relay-07-SDK-test', english=True, arcade=True, sdk=True)
