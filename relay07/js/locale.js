// Vietnamese is the source text. tx() returns the English copy when the page runs in English.
const EN_COPY = {
    "MẮT RỪNG": "FOREST EYE",
    "Phá hai ụ súng, rồi bắn vào lõi đỏ": "Break both turrets, then hit the red core",
    "SÓNG NGẦM": "UNDERTOW",
    "Bắn vào đài chỉ huy khi tàu nổi lên": "Hit the tower when the sub surfaces",
    "TÂM BÃO": "STORM EYE",
    "Bắn khi cửa giáp mở ra": "Fire while the shutters are open",
    "NHỆN THÉP": "STEEL SPIDER",
    "Tránh cú giáng, bắn khi nó kẹt chân": "Dodge the slam, then fire while it is stuck",
    "ƯNG ĐEN": "BLACK HAWK",
    "Ngắm chéo lên và bắn rơi tên lửa": "Aim diagonally and shoot down its missiles",
    "GẤU BẮC": "POLAR BEAR",
    "Nhảy lên bắn tháp pháo, thân xe không thủng": "Jump and hit the turret. The hull is bulletproof",
    "MÁY NGHIỀN": "THE CRUSHER",
    "Lõi ngực mở ra sau mỗi đòn đánh": "Its chest core opens after every attack",
    "SONG SÁT": "THE PAIR",
    "Một kẻ giữ xa, một kẻ áp sát. Hạ từng tên": "One keeps away, one closes in. Take them one at a time",
    "TRÍ NÃO": "MASTERMIND",
    "Tránh làn sáng, né tia theo độ cao": "Leave the lit lanes and dodge beams by height",
    "NHẬT THỰC": "ECLIPSE",
    "Lách đạn qua khe giữa ba tấm khiên": "Shoot through the gaps between the three shields",
    "Đồng ý": "Yes",
    "Tắt nhạc": "Music off",
    "Bật nhạc": "Music on",
    "THÁM TỬ": "DETECTIVE",
    "KHIÊN": "SHIELD",
    "ÁO ĐEN PHẢN BỘI": "ROGUE SPY",
    "BÙNG NỔ": "SURGE",
    "SIÊU TRỘM": "THIEF",
    "BIẾN ẢNH": "BLINK",
    "MÀN": "STAGE",
    "HOÀN THÀNH!": "CLEAR!",
    "TIẾN LÊN:": "NEXT:",
    "HÀNH TRÌNH KHÉP LẠI": "END OF THE LINE",
    "PHÁ ĐẢO": "CLEARED",
    "Tiếp tục · Màn": "Resume · Stage",
    "2 NGƯỜI": "2 PLAYERS",
    "1 NGƯỜI": "1 PLAYER",
    "CHỌN ĐẶC VỤ": "SELECT AGENT",
    "ĐÃ CHỌN P1. CHỌN ĐẶC VỤ P2": "P1 READY. SELECT P2",
    "CHỌN ĐẶC VỤ P1": "SELECT P1",
    "Chơi mới sẽ thay thế lượt đang lưu. Bắt đầu lại?": "This replaces your saved run. Start again?",
    "SỨ MỆNH HOÀN THÀNH!": "MISSION COMPLETE!",
    "ĐIỂM": "SCORE",
    "KỶ LỤC MỚI": "NEW RECORD",
    "KỶ LỤC": "BEST",
    "CHƠI LẠI": "RETRY",
    "CHƠI TIẾP TỪ MÀN": "CONTINUE FROM STAGE",
    "Máy đang chặn lưu dữ liệu hoặc đã hết chỗ. Thoát và bỏ tiến độ vừa chơi?": "Storage is full or blocked. Quit without saving your progress?",
    "HI SINH": "LOSSES",
    "Cách chơi": "How to play",
    "RỪNG SƯƠNG ĐỎ": "RED MIST FOREST",
    "Theo đường mòn đến tháp tín hiệu": "Follow the trail to the relay tower",
    "CẦU GÃY": "BROKEN BRIDGE",
    "Ván cầu sập khi giẫm lên. Rơi xuống nước vẫn bơi được": "Planks fall when you step on them. You can swim",
    "CĂN CỨ BÍ MẬT": "HIDDEN BASE",
    "Phá hết ổ điện trên tường để mở cửa": "Destroy everything on the wall to open the door",
    "THÁC ĐÁ": "STONE FALLS",
    "Leo lên đỉnh. Đừng để rơi khỏi khung hình": "Climb to the top. Do not drop off the screen",
    "TÀU ĐÊM": "NIGHT TRAIN",
    "Chạy trên nóc toa. Coi chừng khe nối": "Run along the roof. Mind the gaps",
    "ĐÈO TUYẾT": "SNOW PASS",
    "Mặt băng trơn, hãy hãm đà sớm": "The ice is slippery, so slow down early",
    "NHÀ MÁY THÉP": "STEEL WORKS",
    "Đèn nháy báo trước lửa và máy dập": "Blinking lights warn of fire and presses",
    "GIẾNG THANG MÁY": "ELEVATOR SHAFT",
    "Giữ thang tới tầng trên cùng": "Hold the lift until the top floor",
    "PHÒNG THÍ NGHIỆM": "THE LAB",
    "Nằm né tia cao, nhảy qua tia thấp": "Lie under high beams, jump over low ones",
    "PHÁO ĐÀI TỐI MẬT": "FINAL CITADEL",
    "Đánh sập đầu não của mạng lưới gián điệp": "Bring down the head of the spy network",
    "HẠ GỤC": "DEFEATED",
    "THỜI GIAN": "TIME",
    "CHUỖI": "COMBO",
    "×": "×",
    "TRÚNG ĐÒN": "HITS TAKEN",
    "Đi và ngắm": "Move and aim",
    "Nhảy (2 lần)": "Jump (twice)",
    "Bắn": "Fire",
    "Kỹ năng": "Skill",
    "Đứng yên để ngắm": "Stand still to aim",
    "Ngắm được 8 hướng. Giữ nút đứng yên để bắn chéo mà không bước đi.": "Aim in 8 directions. Hold the stand key to fire diagonally without walking.",
    "Giữ xuống để nằm né đạn cao. Giữ xuống rồi nhảy để rơi qua bục. Thả nút nhảy sớm để nhảy thấp.": "Hold down to lie under high shots. Hold down and jump to drop through a ledge. Let go of jump early for a short hop.",
    "Dưới nước, giữ xuống để lặn. Khi lặn, bạn không trúng đạn nhưng cũng không bắn được.": "In water, hold down to dive. Shots miss you while you dive, but you cannot fire.",
    "M bắn nhanh · S tỏa rộng, tầm ngắn · L xuyên mục tiêu và khiên · R nổ lan. Nhặt lại súng đang cầm để hồi kỹ năng ngay.": "M fires fast · S spreads at short range · L goes through targets and shields · R explodes. Pick up the gun you already hold to recharge your skill at once.",
    "Khiên của Thám Tử bật ngược đạn. Bùng Nổ bắn nhanh gấp đôi. Biến Ảnh lướt qua đạn và để lại bóng giả đánh lạc hướng địch.": "The Detective's shield sends bullets back. Surge doubles the fire rate. Blink dashes through bullets and leaves a decoy that draws fire.",
    "Địch luôn báo trước khi bắn: dấu chấm than, tia ngắm hoặc vùng đỏ. Lính khiên chỉ đỡ đạn phía trước, hãy vòng ra sau hoặc dùng L và R.": "Enemies always warn before they fire: an exclamation mark, an aim line or a red area. Shield soldiers only block the front, so get behind them or use L and R.",
    "Hạ liên tiếp trong 2,6 giây để nhân điểm tới ×5. Bấm P để tạm dừng.": "Chain kills within 2.6 seconds for up to ×5 points. Press P to pause.",
    "MÁU": "HEALTH",
    "TỐC ĐỘ": "SPEED",
    "HỎA LỰC": "POWER",
    "Relay 07: Mật Tuyến": "Relay 07: Signal Run",
    "MẬT TUYẾN 07": "SIGNAL RUN",
    "Chơi mới": "New game",
    "Thử thách": "Challenge",
    "Tân binh": "Rookie",
    "Đấu trùm": "Boss rush",
    "Khiên bật ngược đạn trong 2,5 giây. Hồi sinh được bảo vệ lâu hơn.": "Shield sends bullets back for 2.5 seconds. Longer protection after respawning.",
    "Luôn bắn nhanh hơn. Bùng Nổ gấp đôi nhịp bắn trong 3 giây.": "Always fires faster. Surge doubles the fire rate for 3 seconds.",
    "Biến Ảnh lướt qua đạn và để lại bóng giả. Mất mạng vẫn giữ súng.": "Blink dashes through bullets and leaves a decoy. Keeps the gun after losing a life.",
    "← Quay lại": "← Back",
    "ĐỨNG": "STAND",
    "NHẢY": "JUMP",
    "BẮN": "FIRE",
    "TẠM DỪNG": "PAUSED",
    "Tiếp tục": "Resume",
    "Lưu và thoát": "Save and quit",
    "CHỌN TIẾP TẾ": "CHOOSE SUPPLIES",
    "1　Hồi 3 máu": "1　Heal 3 HP",
    "2　Tăng tốc bắn": "2　Fire faster",
    "3　Hồi kỹ năng nhanh": "3　Faster skill recharge",
    "ĐỔI NHÂN VẬT": "SWITCH AGENT",
    "THOÁT": "EXIT",
    "Đóng": "Close",
    "Game chạy và bắn pixel cho 1 đến 2 người: 10 màn, 10 trùm, 3 đặc vụ.": "Pixel run and gun for 1 to 2 players: 10 stages, 10 bosses, 3 agents.",
    "Độ khó": "Difficulty",
    "Màn bắt đầu": "Starting stage",
    "Tạm dừng": "Pause",
    "Cần điều khiển 8 hướng": "Eight-way stick"
};
const GAME_LANG = (() => {
    const asked = new URLSearchParams(location.search).get('lang');
    if (asked === 'en' || asked === 'vi') return asked;
    try { const saved = localStorage.getItem('cc_lang'); if (saved === 'vi' || saved === 'en') return saved; } catch {}
    return document.documentElement.lang === 'en' ? 'en' : 'vi';
})();
const isEnglish = GAME_LANG === 'en';
function tx(text) {
    const key = text.trim();
    return isEnglish && Object.hasOwn(EN_COPY, key) ? text.replace(key, () => EN_COPY[key]) : text;
}
function switchLanguage() {
    const url = new URL(location.href), next = isEnglish ? 'vi' : 'en';
    try { localStorage.setItem('cc_lang', next); } catch {}
    url.searchParams.set('lang', next);
    location.replace(url);
}
document.documentElement.lang = GAME_LANG;
if (isEnglish) {
    const walker = document.createTreeWalker(document, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) if (walker.currentNode.data.trim() && !walker.currentNode.parentElement?.matches('script,style')) walker.currentNode.data = tx(walker.currentNode.data);
    for (const key of ['aria-label', 'content']) for (const node of document.querySelectorAll('[' + key + ']')) node.setAttribute(key, tx(node.getAttribute(key)));
    const button = document.getElementById('lang-switch');
    button.textContent = 'VI';
    button.setAttribute('aria-label', 'Chuyển sang tiếng Việt');
}
