import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { PlayerDecks } from '@/components/player/PlayerDecks';
import React from 'react';

describe('PlayerDecks Component (#1036)', () => {
  describe('rendering', () => {
    it('renders both audio elements', () => {
      const deckARef = React.createRef<HTMLAudioElement>();
      const deckBRef = React.createRef<HTMLAudioElement>();

      render(<PlayerDecks deckARef={deckARef} deckBRef={deckBRef} isCrossfading={false} />);

      const audioElements = document.querySelectorAll('audio');
      expect(audioElements).toHaveLength(2);
    });

    it('renders audio elements with correct data attributes', () => {
      const deckARef = React.createRef<HTMLAudioElement>();
      const deckBRef = React.createRef<HTMLAudioElement>();

      render(<PlayerDecks deckARef={deckARef} deckBRef={deckBRef} isCrossfading={false} />);

      const deckA = document.querySelector('audio[data-audio-deck="a"]');
      const deckB = document.querySelector('audio[data-audio-deck="b"]');

      expect(deckA).toBeInTheDocument();
      expect(deckB).toBeInTheDocument();
    });

    it('sets aria-hidden on audio elements', () => {
      const deckARef = React.createRef<HTMLAudioElement>();
      const deckBRef = React.createRef<HTMLAudioElement>();

      render(<PlayerDecks deckARef={deckARef} deckBRef={deckBRef} isCrossfading={false} />);

      const audioElements = document.querySelectorAll('audio');
      audioElements.forEach((audio) => {
        expect(audio).toHaveAttribute('aria-hidden', 'true');
      });
    });

    it('sets preload to none', () => {
      const deckARef = React.createRef<HTMLAudioElement>();
      const deckBRef = React.createRef<HTMLAudioElement>();

      render(<PlayerDecks deckARef={deckARef} deckBRef={deckBRef} isCrossfading={false} />);

      const audioElements = document.querySelectorAll('audio');
      audioElements.forEach((audio) => {
        expect(audio).toHaveAttribute('preload', 'none');
      });
    });
  });

  describe('accessibility', () => {
    it('renders hidden span with crossfading status', () => {
      const deckARef = React.createRef<HTMLAudioElement>();
      const deckBRef = React.createRef<HTMLAudioElement>();

      render(<PlayerDecks deckARef={deckARef} deckBRef={deckBRef} isCrossfading={true} />);

      const hiddenSpan = document.querySelector('span[data-crossfading]');
      expect(hiddenSpan).toBeInTheDocument();
      expect(hiddenSpan).toHaveAttribute('data-crossfading', 'true');
    });

    it('updates crossfading status when prop changes', () => {
      const deckARef = React.createRef<HTMLAudioElement>();
      const deckBRef = React.createRef<HTMLAudioElement>();

      const { rerender } = render(
        <PlayerDecks deckARef={deckARef} deckBRef={deckBRef} isCrossfading={false} />
      );

      let hiddenSpan = document.querySelector('span[data-crossfading]');
      expect(hiddenSpan).toHaveAttribute('data-crossfading', 'false');

      rerender(<PlayerDecks deckARef={deckARef} deckBRef={deckBRef} isCrossfading={true} />);

      hiddenSpan = document.querySelector('span[data-crossfading]');
      expect(hiddenSpan).toHaveAttribute('data-crossfading', 'true');
    });

    it('renders screen reader only span with sr-only class', () => {
      const deckARef = React.createRef<HTMLAudioElement>();
      const deckBRef = React.createRef<HTMLAudioElement>();

      render(<PlayerDecks deckARef={deckARef} deckBRef={deckBRef} isCrossfading={false} />);

      const srOnlySpan = document.querySelector('span.sr-only');
      expect(srOnlySpan).toBeInTheDocument();
    });
  });

  describe('refs', () => {
    it('forwards deckARef correctly', () => {
      const deckARef = React.createRef<HTMLAudioElement>();
      const deckBRef = React.createRef<HTMLAudioElement>();

      render(<PlayerDecks deckARef={deckARef} deckBRef={deckBRef} isCrossfading={false} />);

      expect(deckARef.current).toBeInstanceOf(HTMLAudioElement);
      expect(deckARef.current).toHaveAttribute('data-audio-deck', 'a');
    });

    it('forwards deckBRef correctly', () => {
      const deckARef = React.createRef<HTMLAudioElement>();
      const deckBRef = React.createRef<HTMLAudioElement>();

      render(<PlayerDecks deckARef={deckARef} deckBRef={deckBRef} isCrossfading={false} />);

      expect(deckBRef.current).toBeInstanceOf(HTMLAudioElement);
      expect(deckBRef.current).toHaveAttribute('data-audio-deck', 'b');
    });
  });

  describe('states', () => {
    it('renders without errors when not crossfading', () => {
      const deckARef = React.createRef<HTMLAudioElement>();
      const deckBRef = React.createRef<HTMLAudioElement>();

      const { container } = render(
        <PlayerDecks deckARef={deckARef} deckBRef={deckBRef} isCrossfading={false} />
      );

      expect(container.querySelectorAll('audio')).toHaveLength(2);
    });

    it('renders without errors when crossfading', () => {
      const deckARef = React.createRef<HTMLAudioElement>();
      const deckBRef = React.createRef<HTMLAudioElement>();

      const { container } = render(
        <PlayerDecks deckARef={deckARef} deckBRef={deckBRef} isCrossfading={true} />
      );

      expect(container.querySelectorAll('audio')).toHaveLength(2);
    });
  });
});
