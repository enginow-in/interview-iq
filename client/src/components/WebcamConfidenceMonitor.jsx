import { useEffect, useRef, useState } from "react";

const initialMetrics = {
  eyeContactScore: 0,
  facialExpressionConsistency: 0,
  engagementScore: 0,
  headPostureStability: 0,
  trend: [],
};

const clamp = (value) => Math.max(0, Math.min(100, Math.round(value)));

export default function WebcamConfidenceMonitor({ onMetrics }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const detectorRef = useRef(null);
  const samplesRef = useRef([]);
  const [enabled, setEnabled] = useState(false);
  const [permissionError, setPermissionError] = useState("");
  const [metrics, setMetrics] = useState(initialMetrics);

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const summarize = (samples) => {
    if (!samples.length) return initialMetrics;
    const faceRate = samples.filter((sample) => sample.face).length / samples.length;
    const centeredRate = samples.filter((sample) => sample.centered).length / samples.length;
    const stableRate = samples.filter((sample) => sample.stable).length / samples.length;
    const next = {
      eyeContactScore: clamp(centeredRate * 100),
      facialExpressionConsistency: clamp(faceRate * 100),
      engagementScore: clamp(faceRate * 65 + centeredRate * 35),
      headPostureStability: clamp(stableRate * 100),
      trend: samples.slice(-30).map((sample, index) => ({
        time: index + 1,
        score: clamp((sample.face ? 60 : 0) + (sample.centered ? 25 : 0) + (sample.stable ? 15 : 0)),
      })),
    };
    setMetrics(next);
    onMetrics?.(next);
    return next;
  };

  const startCamera = async () => {
    try {
      setPermissionError("");
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      if ("FaceDetector" in window) detectorRef.current = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 1 });
      setEnabled(true);
      const sample = async () => {
        if (!streamRef.current) return;
        let face = false;
        let centered = false;
        if (detectorRef.current && videoRef.current.readyState >= 2) {
          const faces = await detectorRef.current.detect(videoRef.current);
          face = faces.length > 0;
          if (face) {
            const box = faces[0].boundingBox;
            const faceCenter = box.x + box.width / 2;
            centered = Math.abs(faceCenter - videoRef.current.videoWidth / 2) < videoRef.current.videoWidth * 0.2;
          }
        }
        const previous = samplesRef.current.at(-1);
        const stable = !previous || centered === previous.centered;
        samplesRef.current = [...samplesRef.current.slice(-59), { face, centered, stable }];
        summarize(samplesRef.current);
        window.setTimeout(sample, 1000);
      };
      sample();
    } catch {
      setPermissionError("Camera permission was not granted. Your interview will continue without webcam metrics.");
    }
  };

  return (
    <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-gray-50 p-4">
      <div className="flex items-center justify-between">
        <div><p className="font-semibold text-gray-800">Confidence analysis</p><p className="text-xs text-gray-500">On-device only · no video saved</p></div>
        {!enabled && <button type="button" onClick={startCamera} className="rounded-lg bg-black px-3 py-2 text-xs font-semibold text-white">Enable camera</button>}
      </div>
      <video ref={videoRef} muted playsInline className={`mt-3 w-full rounded-xl bg-black object-cover ${enabled ? "" : "hidden"}`} />
      {permissionError && <p className="mt-3 text-xs text-amber-700">{permissionError}</p>}
      {enabled && <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-gray-600"><span>Eye contact: <b>{metrics.eyeContactScore}%</b></span><span>Engagement: <b>{metrics.engagementScore}%</b></span><span>Expression: <b>{metrics.facialExpressionConsistency}%</b></span><span>Posture: <b>{metrics.headPostureStability}%</b></span></div>}
    </div>
  );
}
