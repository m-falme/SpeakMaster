"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  askForCamera,
  askForMicrophone,
  listen,
  problemFrom,
  stopStream,
  type DeviceProblem,
  type Microphone,
} from "@/lib/speech/microphone";

export type Device = {
  status: "off" | "asking" | "on" | "failed";
  problem: DeviceProblem | "lost" | null;
  deviceId: string;
  stream: MediaStream | null;
};

const OFF: Device = { status: "off", problem: null, deviceId: "", stream: null };

const failed = (problem: Device["problem"]): Device => ({ ...OFF, status: "failed", problem });

const working = (stream: MediaStream): Device => ({
  status: "on",
  problem: null,
  deviceId: stream.getTracks()[0]?.getSettings().deviceId ?? "",
  stream,
});

/**
 * The microphone and camera for one session. Both stop when the session
 * closes, even if the browser was still asking for permission.
 */
export function useDevices(onSamples: (samples: Float32Array) => void) {
  const [mic, setMic] = useState(OFF);
  const [camera, setCamera] = useState(OFF);
  const [available, setAvailable] = useState<MediaDeviceInfo[]>([]);
  const live = useRef<{ mic: Microphone | null; camera: MediaStream | null }>({
    mic: null,
    camera: null,
  });
  /** Counts requests, so an answer to an older one is thrown away. */
  const latest = useRef({ mic: 0, camera: 0 });
  const listener = useRef(onSamples);

  useEffect(() => {
    listener.current = onSamples;
  });

  const closeMic = useCallback(() => {
    latest.current.mic += 1;
    live.current.mic?.close();
    stopStream(live.current.mic?.stream);
    live.current.mic = null;
  }, []);

  const closeCamera = useCallback(() => {
    latest.current.camera += 1;
    stopStream(live.current.camera);
    live.current.camera = null;
    setCamera(OFF);
  }, []);

  useEffect(
    () => () => {
      closeMic();
      closeCamera();
    },
    [closeMic, closeCamera],
  );

  /** Names are only readable after permission, so the list is read again then. */
  const listDevices = () =>
    navigator.mediaDevices.enumerateDevices().then(setAvailable, () => setAvailable([]));

  /** Answers whether the microphone is now working. */
  async function openMic(deviceId?: string): Promise<boolean> {
    closeMic();
    const request = latest.current.mic;
    const isCurrent = () => request === latest.current.mic;
    setMic({ ...OFF, status: "asking" });

    let stream: MediaStream | null = null;
    try {
      stream = await askForMicrophone(deviceId);
      const microphone = await listen(stream, (samples) => listener.current(samples));
      if (!isCurrent()) {
        microphone.close();
        stopStream(stream);
        return false;
      }
      live.current.mic = microphone;
      stream.getTracks()[0].onended = () => {
        if (!isCurrent()) return;
        closeMic();
        setMic(failed("lost"));
      };
      setMic(working(stream));
      void listDevices();
      return true;
    } catch (error) {
      stopStream(stream);
      if (isCurrent()) setMic(failed(problemFrom(error)));
      return false;
    }
  }

  async function openCamera(deviceId?: string): Promise<void> {
    closeCamera();
    const request = latest.current.camera;
    const isCurrent = () => request === latest.current.camera;
    setCamera({ ...OFF, status: "asking" });

    try {
      const stream = await askForCamera(deviceId);
      if (!isCurrent()) {
        stopStream(stream);
        return;
      }
      live.current.camera = stream;
      stream.getTracks()[0].onended = () => {
        if (!isCurrent()) return;
        closeCamera();
        setCamera(failed("lost"));
      };
      setCamera(working(stream));
      void listDevices();
    } catch (error) {
      if (isCurrent()) setCamera(failed(problemFrom(error)));
    }
  }

  return { mic, camera, available, openMic, openCamera, closeCamera };
}

export type Devices = ReturnType<typeof useDevices>;
