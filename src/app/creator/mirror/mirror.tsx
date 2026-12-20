"use client";

// LIVE AR MIRROR
// 1. Turn on the camera (getUserMedia). Video never leaves the device.
// 2. Every frame, MediaPipe finds your body points (shoulders, hips, knees…).
// 3. We draw the mirrored camera image, then each chosen garment stretched
//    onto your body using src/lib/ar/fit.ts.
// 4. "Capture" / "Record" send the RAW camera image (no overlay) plus the
//    outfit to the normal try-on pipeline — the AI does the realistic version.

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { PoseLandmarker } from "@mediapipe/tasks-vision";
import { btn, btnGhost, Card } from "@/components/ui";
import { cutoutGarment } from "@/lib/ar/cutout";
import { canShowInAR, LAYER, placeGarment, smooth, type Landmark } from "@/lib/ar/fit";
import type { Garment } from "@/lib/types";
import { createTryOn } from "../actions";

const MAX_ITEMS = 4;
const RECORD_SECONDS = 5;

type Status = "off" | "loading" | "live" | "error";

export function Mirror({ garments }: { garments: Garment[] }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const cutoutsRef = useRef(new Map<string, HTMLCanvasElement>());
  const selectedRef = useRef<Garment[]>([]);
  const sizeRef = useRef(1);

  const [cameraOn, setCameraOn] = useState(false);
  const [status, setStatus] = useState<Status>("off");
  const [error, setError] = useState("");
  const [hint, setHint] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [size, setSize] = useState(1);
  const [recordLeft, setRecordLeft] = useState(0);
  const [state, dispatch, sending] = useActionState(createTryOn, {});

  // Switch off the camera light and free the tracking model.
  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    landmarkerRef.current?.close();
    landmarkerRef.current = null;
  }

  // Keep the drawing loop in sync with the latest choices (it reads refs, not state).
  useEffect(() => {
    selectedRef.current = garments
      .filter((g) => selected.includes(g.garmentId))
      .sort((a, b) => LAYER[a.category] - LAYER[b.category]);
    sizeRef.current = size;
    // Prepare background-free versions of newly chosen garments.
    for (const g of selectedRef.current) {
      if (!cutoutsRef.current.has(g.garmentId)) {
        cutoutGarment(`/api/files/${g.imageKey}`)
          .then((c) => cutoutsRef.current.set(g.garmentId, c))
          .catch(() => {});
      }
    }
  }, [selected, size, garments]);

  // Camera + tracking loop. Runs while cameraOn is true.
  useEffect(() => {
    if (!cameraOn) return;
    let raf = 0;
    let stopped = false;
    let lastTime = -1;
    let points: Landmark[] | null = null;
    let lastHint = "";

    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (stopped) return stream.getTracks().forEach((t) => t.stop());
        streamRef.current = stream;
        const video = videoRef.current!;
        video.srcObject = stream;
        await video.play();

        const { FilesetResolver, PoseLandmarker } = await import("@mediapipe/tasks-vision");
        const fileset = await FilesetResolver.forVisionTasks("/mediapipe/wasm");
        const make = (delegate: "GPU" | "CPU") =>
          PoseLandmarker.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: "/mediapipe/pose_landmarker_lite.task", delegate },
            runningMode: "VIDEO",
            numPoses: 1,
          });
        landmarkerRef.current = await make("GPU").catch(() => make("CPU"));
        if (stopped) return;
        setStatus("live");

        const canvas = canvasRef.current!;
        const ctx = canvas.getContext("2d")!;
        const loop = () => {
          if (stopped) return;
          raf = requestAnimationFrame(loop);
          if (video.readyState < 2) return;
          const w = video.videoWidth;
          const h = video.videoHeight;
          if (canvas.width !== w) canvas.width = w;
          if (canvas.height !== h) canvas.height = h;

          // Mirror the picture like a real mirror.
          ctx.save();
          ctx.translate(w, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(video, 0, 0, w, h);
          ctx.restore();

          if (video.currentTime !== lastTime && landmarkerRef.current) {
            lastTime = video.currentTime;
            const result = landmarkerRef.current.detectForVideo(video, performance.now());
            const raw = result.landmarks[0];
            // Flip x to match the mirrored picture.
            points = raw ? smooth(points, raw.map((p) => ({ x: 1 - p.x, y: p.y, visibility: p.visibility }))) : null;
          }

          let newHint = "";
          if (!points) newHint = "Step into the frame";
          for (const g of selectedRef.current) {
            const img = cutoutsRef.current.get(g.garmentId);
            if (!img || !points || !canShowInAR(g.category)) continue;
            const place = placeGarment(g.category, points, w, h, sizeRef.current);
            if (!place) {
              newHint = "Step back so your shoulders and hips are visible";
              continue;
            }
            ctx.save();
            ctx.translate(place.cx, place.cy);
            ctx.rotate(place.angle);
            ctx.drawImage(img, -place.width / 2, 0, place.width, place.height);
            ctx.restore();
          }
          if (newHint !== lastHint) setHint((lastHint = newHint));
        };
        loop();
      } catch (e) {
        if (stopped) return;
        const err = e as Error;
        setError(
          err.name === "NotAllowedError"
            ? "Camera permission was blocked. Allow camera access in your browser's address bar, then try again."
            : `Couldn't start the mirror: ${err.message}`,
        );
        setStatus("error");
        setCameraOn(false);
      }
    })();

    // Runs when the camera is switched off or you leave the page.
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stopCamera();
    };
  }, [cameraOn]);

  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length < MAX_ITEMS ? [...s, id] : s));

  function send(file: File) {
    const fd = new FormData();
    fd.append("media", file);
    selected.forEach((id) => fd.append("garmentIds", id));
    setCameraOn(false);
    setStatus("off");
    startTransition(() => dispatch(fd));
  }

  // Photo: the raw (un-mirrored, no overlay) camera frame — what the AI needs.
  function capturePhoto() {
    const video = videoRef.current!;
    const c = document.createElement("canvas");
    c.width = video.videoWidth;
    c.height = video.videoHeight;
    c.getContext("2d")!.drawImage(video, 0, 0);
    c.toBlob((b) => b && send(new File([b], "mirror.jpg", { type: "image/jpeg" })), "image/jpeg", 0.92);
  }

  // Video: record a few seconds of the raw camera.
  function recordClip() {
    const stream = streamRef.current;
    if (!stream) return;
    const mime = ["video/mp4", "video/webm;codecs=vp9", "video/webm"].find((m) => MediaRecorder.isTypeSupported(m));
    if (!mime) return setError("This browser can't record video. Try Chrome or Safari.");
    const rec = new MediaRecorder(stream, { mimeType: mime });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = () => {
      const type = mime.split(";")[0];
      send(new File(chunks, `mirror.${type === "video/mp4" ? "mp4" : "webm"}`, { type }));
    };
    rec.start();
    setRecordLeft(RECORD_SECONDS);
    let left = RECORD_SECONDS;
    const timer = setInterval(() => {
      left -= 1;
      setRecordLeft(left);
      if (left <= 0) {
        clearInterval(timer);
        rec.stop();
      }
    }, 1000);
  }

  // Save what you see (with the AR overlay) to your device.
  function downloadSnapshot() {
    const a = document.createElement("a");
    a.href = canvasRef.current!.toDataURL("image/png");
    a.download = "pehno-mirror.png";
    a.click();
  }

  const live = status === "live";
  const hasArItem = garments.some((g) => selected.includes(g.garmentId) && canShowInAR(g.category));

  return (
    <div className="space-y-4">
      <div className="relative mx-auto aspect-video w-full overflow-hidden rounded-2xl bg-zinc-900">
        <video ref={videoRef} playsInline muted className="hidden" />
        <canvas ref={canvasRef} className={`h-full w-full object-contain ${live ? "" : "hidden"}`} />
        {!live && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-sm text-zinc-300">
            {status === "loading" && <p>Starting camera and body tracking…</p>}
            {status === "error" && <p className="text-red-300">{error}</p>}
            {sending && <p>Sending your capture to the AI…</p>}
            {(status === "off" || status === "error") && !sending && (
              <button type="button" className={btn} onClick={() => { setError(""); setStatus("loading"); setCameraOn(true); }}>
                Start camera
              </button>
            )}
          </div>
        )}
        {live && hint && (
          <p className="absolute inset-x-0 bottom-3 mx-auto w-fit rounded-full bg-black/70 px-3 py-1 text-xs text-white">{hint}</p>
        )}
        {live && !hasArItem && (
          <p className="absolute inset-x-0 top-3 mx-auto w-fit rounded-full bg-black/70 px-3 py-1 text-xs text-white">
            Pick clothes below to see them on you
          </p>
        )}
        {recordLeft > 0 && (
          <p className="absolute right-3 top-3 rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white">● REC {recordLeft}s</p>
        )}
      </div>

      {live && (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className={btn} disabled={selected.length === 0 || recordLeft > 0} onClick={capturePhoto}>
            📸 Capture photo
          </button>
          <button type="button" className={btnGhost} disabled={selected.length === 0 || recordLeft > 0} onClick={recordClip}>
            🎥 Record {RECORD_SECONDS}s
          </button>
          <button type="button" className="text-sm text-zinc-600 underline" onClick={downloadSnapshot}>
            Save AR snapshot
          </button>
          <label className="ml-auto flex items-center gap-2 text-xs text-zinc-600">
            Size
            <input type="range" min={0.7} max={1.4} step={0.05} value={size} onChange={(e) => setSize(Number(e.target.value))} />
          </label>
        </div>
      )}
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}

      <Card>
        <h2 className="mb-1 font-semibold">Outfit</h2>
        <p className="mb-3 text-xs text-zinc-500">
          Pick up to {MAX_ITEMS} · {selected.length} selected · Tip: product photos on a plain white background look best.
          Footwear and accessories don&apos;t show in the live mirror yet, but the AI still uses them.
        </p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {garments.map((g) => {
            const on = selected.includes(g.garmentId);
            return (
              <button
                type="button"
                key={g.garmentId}
                onClick={() => toggle(g.garmentId)}
                className={`overflow-hidden rounded-xl border-2 bg-white text-left ${on ? "border-rose-600" : "border-transparent"}`}
              >
                <img src={`/api/files/${g.imageKey}`} alt={g.name} className="aspect-square w-full object-contain" />
                <p className="truncate px-1 pt-1 text-xs font-semibold">{g.name}</p>
                <p className="truncate px-1 pb-1 text-[11px] text-zinc-500">{g.brandName}</p>
              </button>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
