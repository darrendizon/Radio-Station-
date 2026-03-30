document.addEventListener('DOMContentLoaded', () => {
    // --- State ---
    let playlist = [];
    let currentTrackIndex = 0;
    let isPlaying = false;
    const audio = new Audio();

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

    // Initialize audio default properties
    audio.volume = parseFloat(volumeSlider.value);

    // --- Initialization ---
    async function fetchPlaylist() {
        try {
            const response = await fetch('playlist.json');
            if (!response.ok) throw new Error('Failed to load playlist');
            playlist = await response.json();

            if (playlist.length > 0) {
                loadTrack(currentTrackIndex);
                renderQueue();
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

    function loadTrack(index) {
        if (!playlist[index]) return;

        const track = playlist[index];
        audio.src = track.file;
        audio.load();

        // Update Metadata
        trackTitleEl.textContent = track.title;
        trackArtistEl.textContent = track.artist;

        // Announce change to screen readers via aria-live section (happens automatically due to DOM update)

        // Update queue styling
        updateQueueUI();

        if (isPlaying) {
            audio.play().catch(console.error);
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
                isPlaying = true;
                loadTrack(currentTrackIndex);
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
        if (playlist.length === 0) return;

        if (isPlaying) {
            audio.pause();
        } else {
            audio.play().catch(console.error);
        }
    }

    function nextTrack() {
        if (playlist.length === 0) return;
        currentTrackIndex = (currentTrackIndex + 1) % playlist.length;
        loadTrack(currentTrackIndex);
    }

    // --- Event Listeners ---
    playPauseBtn.addEventListener('click', togglePlayPause);
    skipBtn.addEventListener('click', nextTrack);

    volumeSlider.addEventListener('input', (e) => {
        const vol = parseFloat(e.target.value);
        audio.volume = vol;
        e.target.setAttribute('aria-valuenow', Math.round(vol * 100));
    });

    // Audio object events
    audio.addEventListener('play', () => {
        isPlaying = true;
        playIcon.style.display = 'none';
        pauseIcon.style.display = 'block';
        playPauseBtn.setAttribute('aria-label', 'Pause');
        equalizer.classList.add('playing-eq');
    });

    audio.addEventListener('pause', () => {
        isPlaying = false;
        playIcon.style.display = 'block';
        pauseIcon.style.display = 'none';
        playPauseBtn.setAttribute('aria-label', 'Play');
        equalizer.classList.remove('playing-eq');
    });

    audio.addEventListener('ended', () => {
        nextTrack();
    });

    // Start fetching the playlist
    fetchPlaylist();
});
