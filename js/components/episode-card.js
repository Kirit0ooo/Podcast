// <episode-card> — one episode in the grid. Light-DOM component.
// Attributes (set by js/episodes.js before insertion):
//   data-id, data-title, data-tag, data-date, data-duration, data-audio, data-href
// Clicking play dispatches a bubbling `play-episode` CustomEvent that the
// player (js/player.js) listens for.
import { icon } from '../icons.js';

class EpisodeCard extends HTMLElement {
  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = '1';

    const d = this.dataset;
    const card = document.createElement('div');
    card.className = 'card';

    const tag = document.createElement('span');
    tag.className = 'card-tag';
    tag.textContent = d.tag || 'Episode';

    const title = document.createElement('h3');
    title.className = 'card-title';
    const link = document.createElement('a');
    link.href = d.href || '#';
    link.textContent = d.title || 'Untitled episode';
    title.append(link);

    const meta = document.createElement('div');
    meta.className = 'card-meta';
    const dateItem = document.createElement('span');
    dateItem.append(icon('calendar'), document.createTextNode(d.date || ''));
    const durItem = document.createElement('span');
    durItem.append(icon('clock'), document.createTextNode(d.duration || ''));
    meta.append(dateItem, durItem);

    const play = document.createElement('button');
    play.type = 'button';
    play.className = 'card-play';
    play.setAttribute('aria-pressed', 'false');
    play.setAttribute('aria-label', `Play episode: ${d.title || ''}`);
    this.#setPlayVisual(play, false);
    play.addEventListener('click', () => {
      this.dispatchEvent(
        new CustomEvent('play-episode', {
          bubbles: true,
          composed: true,
          detail: {
            id: d.id,
            title: d.title,
            audioUrl: d.audio,
            image: d.image || '',
            tag: d.tag || '',
            date: d.date || '',
            duration: d.duration || '',
            href: d.href || '',
          },
        })
      );
    });

    card.append(tag, title, meta, play);
    this.append(card);

    document.addEventListener('player-state', (e) => {
      const { id, playing } = e.detail || {};
      if (id !== d.id) return;
      card.classList.toggle('current-playing', playing);
      this.#setPlayVisual(play, playing);
    });
  }

  #setPlayVisual(btn, playing) {
    btn.setAttribute('aria-pressed', String(playing));
    btn.setAttribute('aria-label', `${playing ? 'Pause' : 'Play'} episode: ${this.dataset.title || ''}`);
    btn.replaceChildren(icon(playing ? 'pause' : 'play'), document.createTextNode(playing ? ' Pause' : ' Play'));
  }
}

customElements.define('episode-card', EpisodeCard);
