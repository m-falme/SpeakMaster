import { Downsampler, SAMPLE_RATE } from "./signal";

export type Microphone = { stream: MediaStream; close: () => void };

export type DeviceProblem = "denied" | "missing" | "busy" | "unsupported";

/** Asks for one microphone. Automatic gain is off, so volume stays comparable. */
export function askForMicrophone(deviceId?: string): Promise<MediaStream> {
  return ask({
    audio: {
      deviceId: deviceId ? { exact: deviceId } : undefined,
      channelCount: 1,
      autoGainControl: false,
      echoCancellation: true,
      noiseSuppression: true,
    },
  });
}

export function askForCamera(deviceId?: string): Promise<MediaStream> {
  return ask({
    video: {
      deviceId: deviceId ? { exact: deviceId } : undefined,
      width: { ideal: 640 },
      height: { ideal: 480 },
    },
  });
}

async function ask(constraints: MediaStreamConstraints): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) throw new DOMException("", "NotSupportedError");
  return navigator.mediaDevices.getUserMedia(constraints);
}

export function problemFrom(error: unknown): DeviceProblem {
  switch (error instanceof DOMException ? error.name : "") {
    case "NotAllowedError":
    case "SecurityError":
      return "denied";
    case "NotFoundError":
    case "OverconstrainedError":
      return "missing";
    case "NotSupportedError":
      return "unsupported";
    default:
      return "busy";
  }
}

export function stopStream(stream: MediaStream | null | undefined): void {
  stream?.getTracks().forEach((track) => track.stop());
}

/** Passes 16 kHz samples to `onSamples` until closed. Nothing is recorded. */
export async function listen(
  stream: MediaStream,
  onSamples: (samples: Float32Array) => void,
): Promise<Microphone> {
  let context = new AudioContext({ sampleRate: SAMPLE_RATE });
  let source: MediaStreamAudioSourceNode;
  try {
    source = context.createMediaStreamSource(stream);
  } catch {
    // Firefox only accepts the microphone's own rate, so convert afterwards.
    await context.close();
    context = new AudioContext();
    source = context.createMediaStreamSource(stream);
  }

  try {
    await context.audioWorklet.addModule("/worklets/capture.js");
    await context.resume();
    const capture = new AudioWorkletNode(context, "capture", { numberOfOutputs: 0 });
    const downsampler = new Downsampler(context.sampleRate);
    capture.port.onmessage = ({ data }: MessageEvent<Float32Array>) =>
      onSamples(downsampler.push(data));
    source.connect(capture);
    return {
      stream,
      close() {
        capture.port.onmessage = null;
        source.disconnect();
        void context.close();
      },
    };
  } catch (error) {
    void context.close();
    throw error;
  }
}
