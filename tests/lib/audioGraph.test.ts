import { describe, expect, it, vi } from 'vitest';
import {
  applyNormalizationParams,
  createGainRoute,
  createNormalizationGraph,
  disconnect,
} from '@/lib/player/audioGraph';

function audioNode() {
  return { connect: vi.fn(), disconnect: vi.fn() };
}

describe('audioGraph', () => {
  it('connects normalization nodes in order and applies enabled parameters', () => {
    const source = audioNode();
    const compressor = {
      ...audioNode(),
      threshold: { value: 0 },
      knee: { value: 0 },
      ratio: { value: 0 },
      attack: { value: 0 },
      release: { value: 0 },
    };
    const gain = { ...audioNode(), gain: { value: 0 } };
    const context = {
      createMediaElementSource: vi.fn(() => source),
      createDynamicsCompressor: vi.fn(() => compressor),
      createGain: vi.fn(() => gain),
      destination: {},
    };
    const element = document.createElement('audio');

    const graph = createNormalizationGraph(
      context as unknown as AudioContext,
      element
    );

    expect(graph).toEqual({ element, source, compressor, gain });
    expect(source.connect).toHaveBeenCalledWith(compressor);
    expect(compressor.connect).toHaveBeenCalledWith(gain);
    expect(gain.connect).toHaveBeenCalledWith(context.destination);
    applyNormalizationParams(compressor as unknown as DynamicsCompressorNode, true);
    expect(compressor.threshold.value).toBe(-24);
    expect(compressor.ratio.value).toBe(12);
  });

  it('returns null when the browser cannot create a normalization graph', () => {
    const context = {
      createMediaElementSource: vi.fn(() => {
        throw new Error('element already routed');
      }),
    };

    expect(
      createNormalizationGraph(
        context as unknown as AudioContext,
        document.createElement('audio')
      )
    ).toBeNull();
  });

  it('sets the initial gain on a crossfade route', () => {
    const source = audioNode();
    const gain = { ...audioNode(), gain: { value: 0 } };
    const context = {
      createMediaElementSource: vi.fn(() => source),
      createGain: vi.fn(() => gain),
      destination: {},
    };

    const route = createGainRoute(
      context as unknown as AudioContext,
      document.createElement('audio'),
      0.35
    );

    expect(route).toEqual({ source, gain });
    expect(source.connect).toHaveBeenCalledWith(gain);
    expect(gain.connect).toHaveBeenCalledWith(context.destination);
    expect(gain.gain.value).toBe(0.35);
  });

  it('disconnects available nodes and tolerates nodes already disconnected', () => {
    const connected = audioNode();
    const disconnected = audioNode();
    disconnected.disconnect.mockImplementation(() => {
      throw new Error('already disconnected');
    });

    expect(() => disconnect(connected as never, null, disconnected as never)).not.toThrow();
    expect(connected.disconnect).toHaveBeenCalledOnce();
    expect(disconnected.disconnect).toHaveBeenCalledOnce();
  });
});
