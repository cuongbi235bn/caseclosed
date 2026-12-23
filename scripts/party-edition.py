"""Standalone pitch build for local pass-and-play. No chat, networking, ads or arcade."""
from pathlib import Path
import re
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'output/release'
OUT.mkdir(parents=True,exist_ok=True)
shell = (ROOT/'sw.js').read_text(encoding='utf8')
files = re.findall(r"'\./([a-zA-Z0-9./_-]+)'", shell.split('];')[0])
excluded = {'js/arcade.js','js/arcade-art.js','js/reconnect.js','js/online.js',
            'css/arcade.css','vendor/peerjs.min.js','site.webmanifest'}
files = [path for path in files if path not in excluded]
files += ['THIRD_PARTY_NOTICES.txt','licenses/NES.txt','licenses/Bootstrap.txt','licenses/VT323.txt']
assert not any('peerjs' in f or f.endswith(('.mp3','.env')) or '..' in f for f in files)

def read(name):
    return (ROOT/name).read_text(encoding='utf8')

def splice(src,start,end,inside=''):
    i = src.index(start)
    return src[:i] + inside + src[src.index(end,i+len(start)):]

html = read('index.html').replace('<html lang="vi">','<html lang="en">')
html = html.replace('CASECLOSED - Điệp Vụ Tối Mật','CASECLOSED | Who Is the Spy?')
html = re.sub(r'<meta name="description".*?>','<meta name="description" content="Find the spy. A pass-and-play word game for four or more friends.">',html)
html = '\n'.join(line for line in html.splitlines() if 'property="og:' not in line and 'name="twitter:' not in line and not any('./'+f in line for f in excluded))
html = splice(html, '<!-- RELAY 07: TUA DE ARCADE', '<dialog id="score-editor-overlay"')
html = splice(html, '<aside id="reconnect-notice"', '<dialog id="custom-modal-overlay"')
html = splice(html,'<div class="mode-cards"','<div class="start-links">','''<div class="party-start">
            <div class="lineup" aria-hidden="true">
                <canvas id="mode-dan"></canvas><canvas id="mode-spy"></canvas><canvas id="mode-contra"></canvas>
            </div>
            <button type="button" class="action offline" onclick="startNewSession()">Tạo chuyên án mới</button>
            <p>4+ người</p>
            <p>Ngồi thành vòng tròn và chuyền máy cho nhau để nhận mật lệnh.</p>
            <button class="action secondary" onclick="showLoadScreen()">Mở đội hình đã lưu</button>
        </div>
        ''')
html = html.replace('<button id="records" onclick="showRecords()">★ Thành tích</button>', '')
html = html.replace('← Đổi chế độ','← Menu')
css = read('menu.css') + '''
.party-start { width:min(100%,490px); text-align:center; padding:0 24px 18px;
 background:#06151cf2; box-shadow:0 4px #31565a,0 8px #020b11; }
.party-start .lineup { margin:-26px 0 12px; display:flex;justify-content:center;gap:22px }
.party-start .lineup canvas { width:auto;height:clamp(58px,10vh,92px);image-rendering:pixelated }
.party-start .action {width:100%;font-size:clamp(21px,3vw,28px);padding:10px;line-height:1.05}
.party-start p {color:#deede2;line-height:1.05;font-size:22px;margin:6px auto 15px}
.party-start p:first-of-type {color:#ffdc65;margin:12px 0 4px;text-transform:uppercase;letter-spacing:.1em}
#mode-screen.active .game-title {margin-bottom:20px}
@media (max-height:650px){.party-start p{font-size:18px}.party-start{padding:0 12px 10px}}
'''
core = read('js/core.js')
core = splice(core,'const modeChoices =','function enterOffline()',"""function backToModes() { switchScreen('mode-screen'); }
document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.repeat && e.target === document.body && chaseDone &&
        document.querySelector('#mode-screen.active') && !document.querySelector('dialog[open]')) startNewSession();
});
""")
core = splice(core, 'function enterOnline()', 'let modalConfirmCallback')
core = splice(core, "    drawPixelArt('om-dan'", "document.addEventListener('visibilitychange'", """    if (location.hash === '#menu' || readProgress('sessionStorage', CASE_SLOT)) switchScreen('mode-screen');
});

""")
core = splice(core,'function requestFullScreen()', 'let wakeLockSentinel', 'function requestFullScreen() {}\n')
offline = re.sub(r'^    if \(ONLINE\.c4 .*$','',read('js/offline.js'),flags=re.M)
assert 'ONLINE.' not in offline
locale = splice(read('js/locale.js'),'function showPrivacy()', 'const languageButton', """function showPrivacy() {
    showModal(isEnglish ? '<h3>Privacy</h3><p>Use nicknames. Teams, scores and preferences stay in this browser. Your current game is stored in this tab. Clear site data to remove saved games.</p>' :
    '<h3>Quyền riêng tư</h3><p>Hãy dùng biệt danh. Đội hình, điểm và tùy chọn được lưu trong trình duyệt. Ván dở nằm trong phiên của tab này. Xóa dữ liệu trang web để xóa bản lưu.</p>');
}
""")
changes = {'index.html':html, 'menu.css':css, 'js/core.js':core,'js/offline.js':offline,
           'js/locale.js':locale, 'THIRD_PARTY_NOTICES.txt':read('THIRD_PARTY_NOTICES.txt').split('PeerJS')[0]}
for ref in re.findall(r'(?:src|href)="\./([^"?]+)',html):
    assert ref in files, ref
dest=OUT/'CASECLOSED-Poki.zip'
with ZipFile(dest,'w',compression=ZIP_DEFLATED,compresslevel=9) as z:
    for name in sorted(files):
        z.writestr(name,changes[name].encode() if name in changes else (ROOT/name).read_bytes())
with ZipFile(dest) as z:
    assert z.testzip() is None
print(dest, dest.stat().st_size)
