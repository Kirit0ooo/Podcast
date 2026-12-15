// Player glue: wires the <podcast-player> element to episode data,
// card events, and keyboard shortcuts.
export function initPlayer(playerEl, episodes) {
  if (!playerEl) return;
  playerEl.setEpisodes(episodes);
  playerEl.restore();

  // Cards and hero buttons dispatch `play-episode`.
  document.addEventListener('play-episode', (e) => {
    const d = e.detail || {};
    playerEl.loadEpisode(
      { id: d.id, title: d.title, audioUrl: d.audioUrl, image: d.image },
      { autoplay: true }
    );
  });

  // Keyboard shortcuts: Space play/pause, ←/→ seek ±15s, ↑/↓ volume, M mute.
  // Skip when a native control has focus so its own key handling wins.
  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, select, textarea, button')) return;
    switch (e.key) {
      case ' ':
      case 'Space':
        e.preventDefault();
        playerEl.toggle();
        break;
      case 'ArrowLeft':
        e.preventDefault();
        playerEl.seekBy(-15);
        break;
      case 'ArrowRight':
        e.preventDefault();
        playerEl.seekBy(15);
        break;
      case 'ArrowUp':
        e.preventDefault();
        playerEl.setVolume((playerElVolume(playerEl)) + 0.1);
        break;
      case 'ArrowDown':
        e.preventDefault();
        playerEl.setVolume(playerElVolume(playerEl) - 0.1);
        break;
      case 'm':
      case 'M': {
        e.preventDefault();
        const btn = playerEl.querySelector('.vol .pbtn');
        if (btn) btn.click();
        break;
      }
    }
  });
}

// Read current volume through the component's audio element.
function playerElVolume(playerEl) {
  const audio = playerEl.querySelector('audio');
  return audio ? audio.volume : 1;
}
