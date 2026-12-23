// Included only in the separate SDK build. All other editions run without network ads.
(() => {
    let sdk, active = false, reported = false, mutedByHost = false, pending = false;
    function report() {
        if (!sdk || reported === active) return;
        try {
            if (active) sdk.game.gameplayStart();
            else sdk.game.gameplayStop();
            reported = active;
        } catch (error) { console.warn('Relay gameplay event', error); }
    }
    function settings(value) {
        mutedByHost = !!value?.muteAudio;
        syncGameOutput();
    }
    const platform = window.relayPlatform = {
        get muted() { return mutedByHost || pending; },
        get pending() { return pending; },
        playing(value) {
            active = value;
            report();
        },
        midgame() {
            if (!sdk || pending || document.hidden) return;
            const screen = document.getElementById('contra-game-screen');
            pending = true;
            screen.inert = true;
            syncGameOutput();
            return new Promise(resolve => {
                let done = false;
                function finish() {
                    if (done) return;
                    done = true;
                    clearTimeout(timer);
                    pending = false;
                    screen.inert = false;
                    syncGameOutput();
                    resolve();
                }
                // A blocked request may never return. Allow the video to finish once it starts.
                let timer = setTimeout(finish, 10000);
                try {
                    const request = sdk.ad.requestAd('midgame', {
                        adStarted() {
                            if (done) return;
                            clearTimeout(timer);
                            timer = setTimeout(finish, 180000);
                        },
                        adFinished: finish,
                        adError: finish
                    });
                    request?.catch?.(finish);
                } catch { finish(); }
            });
        }
    };
    const tag = document.createElement('script');
    tag.src = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';
    tag.onload = async () => {
        try {
            const api = window.CrazyGames.SDK;
            await api.init();
            settings(api.game.settings);
            api.game.addSettingsChangeListener(settings);
            sdk = api;
            report();
        } catch (error) { console.warn('Relay SDK unavailable', error); }
    };
    document.head.appendChild(tag);
})();
