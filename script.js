// Initialize YouTube API Ready callback on the window BEFORE DOMContentLoaded
window.onYouTubeIframeAPIReady = function() {
    window.isYtReady = true;
    if (window.initYtPlayer) {
        window.initYtPlayer();
    }
};

document.addEventListener('DOMContentLoaded', () => {
    // --- State ---
    let playlist = [];
    let currentTrackIndex = 0;
    let isPlaying = false;
    let ytPlayer = null;

    // --- Elements ---
    const trackTitleEl = document.getElementById('track-title');
    const trackArtistEl = document.getElementById('track-artist');
    const playPauseBtn = document.getElementById('play-pause-btn');
    const skipBtn = document.getElementById('skip-btn');
    const volumeSlider = document.getElementById('volume-slider');
    const equalizer = document.getElementById('equalizer');
    const playIcon = document.getElementById('play-icon');
    const pauseIcon = document.getElementById('pause-icon');
    const queueListEl = document.getElementById('queue-list');
    const albumArtEl = document.getElementById('album-art');

    // --- Initialization ---
    async function fetchPlaylist() {
        try {
            const response = await fetch('playlist.json');
            if (!response.ok) throw new Error('Failed to load playlist');
            playlist = await response.json();

            if (playlist.length > 0) {
                renderQueue();
                if (window.isYtReady) {
                    initYtPlayer();
                } else {
                    window.initYtPlayer = initYtPlayer;
                }
            } else {
                trackTitleEl.textContent = 'No tracks found';
                trackArtistEl.textContent = 'Playlist is empty';
            }
        } catch (error) {
            console.error('Error fetching playlist:', error);
            trackTitleEl.textContent = 'Error loading radio';
            trackArtistEl.textContent = 'Please try again later';
        }
    }

    function initYtPlayer() {
        if (ytPlayer) return;
        ytPlayer = new YT.Player('ytplayer', {
            height: '0',
            width: '0',
            playerVars: {
                'playsinline': 1,
                'controls': 0,
                'disablekb': 1,
                'fs': 0,
                'rel': 0,
                'modestbranding': 1
            },
            events: {
                'onReady': onPlayerReady,
                'onStateChange': onPlayerStateChange,
                'onError': onPlayerError
            }
        });
    }

    function onPlayerReady(event) {
        // Set initial volume
        const vol = parseFloat(volumeSlider.value) * 100;
        ytPlayer.setVolume(vol);

        if (playlist.length > 0) {
            loadTrack(currentTrackIndex);
        }
    }

    function onPlayerStateChange(event) {
        if (event.data === YT.PlayerState.PLAYING) {
            isPlaying = true;
            updatePlayPauseUI();
        } else if (event.data === YT.PlayerState.PAUSED || event.data === YT.PlayerState.CUED) {
            isPlaying = false;
            updatePlayPauseUI();
        } else if (event.data === YT.PlayerState.ENDED) {
            nextTrack();
        }
    }

    function onPlayerError(event) {
        console.error("YouTube Player Error:", event.data);
        // Skip track on error
        setTimeout(nextTrack, 2000);
    }

    function updatePlayPauseUI() {
        if (isPlaying) {
            playIcon.style.display = 'none';
            pauseIcon.style.display = 'block';
            playPauseBtn.setAttribute('aria-label', 'Pause');
            equalizer.classList.add('playing-eq');
        } else {
            playIcon.style.display = 'block';
            pauseIcon.style.display = 'none';
            playPauseBtn.setAttribute('aria-label', 'Play');
            equalizer.classList.remove('playing-eq');
        }
    }

    function loadTrack(index) {
        if (!playlist[index] || !ytPlayer || !ytPlayer.cueVideoById) return;

        const track = playlist[index];

        // Load the video in YouTube player
        ytPlayer.cueVideoById(track.videoId);

        // Update Metadata
        trackTitleEl.textContent = track.title;
        trackArtistEl.textContent = track.artist;
        albumArtEl.src = track.cover || 'https://via.placeholder.com/300';
        albumArtEl.alt = `${track.title} by ${track.artist} Cover Art`;

        // Update queue styling
        updateQueueUI();

        if (isPlaying) {
            ytPlayer.playVideo();
        }
    }

    function renderQueue() {
        queueListEl.innerHTML = '';
        playlist.forEach((track, index) => {
            const li = document.createElement('li');
            li.dataset.index = index;

            const info = document.createElement('div');
            const titleSpan = document.createElement('strong');
            titleSpan.textContent = track.title;
            const artistSpan = document.createElement('span');
            artistSpan.textContent = ` - ${track.artist}`;
            info.appendChild(titleSpan);
            info.appendChild(artistSpan);

            li.appendChild(info);

            // Add click interactivity
            li.addEventListener('click', () => {
                currentTrackIndex = index;
                isPlaying = true; // Auto-play when selected from queue
                loadTrack(currentTrackIndex);
                if (ytPlayer && ytPlayer.playVideo) {
                    ytPlayer.playVideo();
                }
            });

            queueListEl.appendChild(li);
        });
        updateQueueUI();
    }

    function updateQueueUI() {
        const items = queueListEl.querySelectorAll('li');
        items.forEach((item, index) => {
            if (index === currentTrackIndex) {
                item.classList.add('playing');
                item.setAttribute('aria-current', 'true');
            } else {
                item.classList.remove('playing');
                item.removeAttribute('aria-current');
            }
        });
    }

    function togglePlayPause() {
        if (playlist.length === 0 || !ytPlayer) return;

        if (isPlaying) {
            ytPlayer.pauseVideo();
        } else {
            ytPlayer.playVideo();
        }
    }

    function nextTrack() {
        if (playlist.length === 0) return;
        currentTrackIndex = (currentTrackIndex + 1) % playlist.length;
        loadTrack(currentTrackIndex);
        if (isPlaying && ytPlayer) {
             ytPlayer.playVideo();
        }
    }

    // --- Event Listeners ---
    playPauseBtn.addEventListener('click', togglePlayPause);
    skipBtn.addEventListener('click', nextTrack);

    volumeSlider.addEventListener('input', (e) => {
        const vol = parseFloat(e.target.value);
        if (ytPlayer && ytPlayer.setVolume) {
            ytPlayer.setVolume(vol * 100);
        }
        e.target.setAttribute('aria-valuenow', Math.round(vol * 100));
    });

    // Start fetching the playlist
    fetchPlaylist();
});
