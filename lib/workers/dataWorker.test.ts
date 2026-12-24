import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type WorkerRequest = {
  id: string;
  type: string;
  payload: unknown;
};

type MockWorker = {
  onmessage?: (event: MessageEvent<WorkerRequest>) => void;
  postMessage: ReturnType<typeof vi.fn>;
};

describe("data worker", () => {
  let worker: MockWorker;

  beforeEach(async () => {
    worker = { postMessage: vi.fn() };
    vi.stubGlobal("self", worker);
    vi.resetModules();
    await import("./dataWorker");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function send(type: string, payload: unknown) {
    worker.onmessage?.({ data: { id: "request-1", type, payload } } as MessageEvent<WorkerRequest>);
    return worker.postMessage.mock.calls[0]?.[0];
  }

  it("sorts numeric values and preserves the request id", () => {
    const response = send("sort", {
      data: [{ score: 8 }, { score: 2 }, { score: 5 }],
      key: "score",
      direction: "asc",
    });

    expect(response).toEqual({
      id: "request-1",
      type: "result",
      data: [{ score: 2 }, { score: 5 }, { score: 8 }],
    });
  });

  it("filters case-insensitively and ignores null or missing values", () => {
    const response = send("filter", {
      data: [{ name: "Ambient" }, { name: null }, { title: "ambient mix" }],
      query: "AMBIENT",
      fields: ["name", "title"],
    });

    expect(response.data).toEqual([{ name: "Ambient" }, { title: "ambient mix" }]);
  });

  it("computes the maximum absolute value in each waveform bucket", () => {
    const response = send("waveform", {
      audioData: new Float32Array([-0.1, 0.8, -0.5, 0.4]),
      bucketCount: 2,
    });

    expect(response.data[0]).toBeCloseTo(0.8);
    expect(response.data[1]).toBeCloseTo(0.5);
  });

  it("returns empty waveform buckets as zeroes for empty audio data", () => {
    const response = send("waveform", {
      audioData: new Float32Array(),
      bucketCount: 3,
    });

    expect(response.data).toEqual([0, 0, 0]);
  });

  it("reports unsupported message types without throwing from the worker", () => {
    const response = send("unknown", {});

    expect(response).toEqual({
      id: "request-1",
      type: "error",
      error: "Unknown message type: unknown",
    });
  });
});