// Cấp mã tạm để người chơi đi qua máy chủ chuyển tiếp Cloudflare.
// Khóa thật chỉ nằm trong biến môi trường Vercel, không gửi xuống trình duyệt.
module.exports = async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const { TURN_KEY_ID, TURN_KEY_API_TOKEN } = process.env;
    if (!TURN_KEY_ID || !TURN_KEY_API_TOKEN) return res.status(503).json({ error: 'relay not configured' });
    try {
        const reply = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${TURN_KEY_ID}/credentials/generate-ice-servers`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${TURN_KEY_API_TOKEN}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ ttl: 21600 }), // 6 giờ, dài hơn một buổi chơi
            signal: AbortSignal.timeout(4000)
        });
        const { iceServers } = reply.ok ? await reply.json() : {};
        if (!Array.isArray(iceServers)) throw new Error('Cloudflare replied ' + reply.status);
        res.status(200).json({ iceServers });
    } catch (error) {
        console.error('turn:', error.message);
        res.status(502).json({ error: 'relay unavailable' });
    }
};
