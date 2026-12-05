import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  AlertOctagon,
  Camera,
  Check,
  Copy,
  Link2,
  QrCode,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { analyzeUrl } from '../engine/linkScannerEngine';
import { requestUrlInspect } from '../services/api';
import { useHoldOn } from '../context/HoldOnContext';

export default function LinkScannerPage() {
  const { sharedUrlInput, setSharedUrlInput, recordStatEvent } = useHoldOn();
  const [urlInput, setUrlInput] = useState(sharedUrlInput || '');
  const [scanResult, setScanResult] = useState(null);
  const [redirectInfo, setRedirectInfo] = useState(null);
  const [checkingRedirects, setCheckingRedirects] = useState(false);
  const [qrStatus, setQrStatus] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);

  const runUrlScan = async (raw) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const res = analyzeUrl(trimmed);
    setScanResult(res);
    setRedirectInfo(null);

    recordStatEvent(
      (prev) => ({ ...prev, linksChecked: prev.linksChecked + 1 }),
      { type: 'link_scan', label: `URL checked: ${res.host || trimmed} (${res.verdict})` }
    );

    if (res.valid) {
      setCheckingRedirects(true);
      const serverCheck = await requestUrlInspect(res.normalizedUrl);
      setCheckingRedirects(false);
      if (serverCheck?.available) {
        setRedirectInfo(serverCheck);
      }
    }
  };

  useEffect(() => {
    if (sharedUrlInput) {
      setUrlInput(sharedUrlInput);
      runUrlScan(sharedUrlInput);
      setSharedUrlInput('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sharedUrlInput]);

  const stopCamera = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => () => stopCamera(), []);

  const handleQrImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setQrStatus('Scanning QR image...');

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);
        if (code?.data) {
          setQrStatus(`QR decoded safely (not auto-opened): ${code.data}`);
          setUrlInput(code.data);
          runUrlScan(code.data);
        } else {
          setQrStatus('No QR code found in that image. Try a clearer image or paste the URL manually.');
        }
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setQrStatus('Could not read that file as an image. Please upload a PNG or JPG screenshot.');
    };
    img.src = objectUrl;
  };

  const startCameraQr = async () => {
    setQrStatus('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setQrStatus('Camera QR scan is unavailable here. Upload a QR screenshot or paste the URL.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setCameraOpen(true);

      const scanFrame = () => {
        const video = videoRef.current;
        if (!video || !streamRef.current) return;
        if (video.readyState === video.HAVE_ENOUGH_DATA) {
          const canvas = document.createElement('canvas');
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height);
          if (code?.data) {
            stopCamera();
            setQrStatus(`QR decoded safely (not auto-opened): ${code.data}`);
            setUrlInput(code.data);
            runUrlScan(code.data);
            return;
          }
        }
        rafRef.current = requestAnimationFrame(scanFrame);
      };

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
          rafRef.current = requestAnimationFrame(scanFrame);
        }
      }, 100);
    } catch {
      setQrStatus('Camera permission denied. Upload a QR image or paste the link manually.');
    }
  };

  return (
    <div className="space-y-6">
      <section className="cyber-card rounded-2xl p-5 md:p-6 space-y-4">
        <div className="flex items-center gap-2 text-cyan-300 text-xs font-bold uppercase tracking-wider">
          <Link2 className="w-4 h-4" />
          URL & QR Safety Scanner
        </div>
        <h2 className="text-xl font-bold text-white">Inspect Any Link or QR Code Before Opening</h2>
        <p className="text-xs text-slate-400">
          HoldOn Live never opens scanned links automatically. Remember: HTTPS only encrypts traffic—scam websites also use HTTPS.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runUrlScan(urlInput);
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Paste URL or shortened link (e.g. https://sbi-kyc-update-verify.xyz)"
            className="flex-1 min-h-[48px] rounded-xl bg-navy-950 border border-slate-700 px-3.5 text-sm text-white font-mono"
          />
          <button
            type="submit"
            className="min-h-[48px] px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-teal-400 text-navy-950 font-bold text-sm shrink-0"
          >
            Scan URL
          </button>
          <button
            type="button"
            onClick={() => {
              setUrlInput('');
              setScanResult(null);
              setRedirectInfo(null);
              setQrStatus('');
            }}
            className="min-h-[48px] px-4 py-2.5 rounded-xl bg-navy-800 border border-slate-700 text-slate-200 text-sm inline-flex items-center justify-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" />
            Clear
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              const ex = 'https://sbi-kyc-update-verify.xyz/login';
              setUrlInput(ex);
              runUrlScan(ex);
            }}
            className="px-3 py-2 rounded-xl bg-navy-950 border border-slate-700 text-xs text-slate-200"
          >
            Test Lookalike Phishing URL
          </button>
          <button
            type="button"
            onClick={() => {
              const ex = 'https://bit.ly/3xClaimPrize';
              setUrlInput(ex);
              runUrlScan(ex);
            }}
            className="px-3 py-2 rounded-xl bg-navy-950 border border-slate-700 text-xs text-slate-200"
          >
            Test Shortened URL
          </button>
          <button
            type="button"
            onClick={() => {
              const ex = 'https://cybercrime.gov.in';
              setUrlInput(ex);
              runUrlScan(ex);
            }}
            className="px-3 py-2 rounded-xl bg-navy-950 border border-slate-700 text-xs text-slate-200"
          >
            Test Official Gov URL
          </button>

          <label className="cursor-pointer px-3.5 py-2 rounded-xl bg-navy-800 hover:bg-navy-700 border border-cyan-500/35 text-xs font-semibold text-cyan-200 inline-flex items-center gap-1.5">
            <Upload className="w-3.5 h-3.5" />
            Scan QR Image
            <input type="file" accept="image/*" onChange={handleQrImageUpload} className="hidden" />
          </label>

          {!cameraOpen ? (
            <button
              type="button"
              onClick={startCameraQr}
              className="px-3.5 py-2 rounded-xl bg-navy-800 hover:bg-navy-700 border border-cyan-500/35 text-xs font-semibold text-cyan-200 inline-flex items-center gap-1.5"
            >
              <Camera className="w-3.5 h-3.5" />
              Live QR Camera
            </button>
          ) : (
            <button
              type="button"
              onClick={stopCamera}
              className="px-3.5 py-2 rounded-xl bg-red-600 text-white text-xs font-bold"
            >
              Stop Camera
            </button>
          )}
        </div>

        {qrStatus && <p className="text-xs text-cyan-200">{qrStatus}</p>}

        {cameraOpen && (
          <div className="rounded-xl overflow-hidden border border-cyan-500/40 max-w-sm">
            <video ref={videoRef} playsInline muted className="w-full" />
          </div>
        )}
      </section>

      {scanResult && (
        <section className="cyber-card-glow rounded-2xl p-5 md:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              {scanResult.riskLevel === 'LOW' ? (
                <ShieldCheck className="w-6 h-6 text-teal-400" />
              ) : (
                <AlertOctagon className="w-6 h-6 text-red-400" />
              )}
              <div>
                <div className="text-xs text-slate-400 uppercase font-semibold">Scan Verdict</div>
                <div className="text-xl font-bold text-white">{scanResult.verdict}</div>
              </div>
            </div>
            <span className="font-mono text-xs px-3 py-1 rounded-full bg-navy-950 border border-slate-700 text-cyan-300">
              {scanResult.httpsStatus}
            </span>
          </div>

          <div
            className={`rounded-xl p-4 border text-sm font-medium ${
              scanResult.riskLevel === 'CRITICAL' || scanResult.riskLevel === 'HIGH'
                ? 'bg-red-500/15 border-red-500/50 text-red-100'
                : scanResult.riskLevel === 'CAUTION'
                ? 'bg-amber-500/15 border-amber-500/45 text-amber-100'
                : 'bg-teal-500/10 border-teal-500/35 text-teal-100'
            }`}
          >
            {scanResult.warning}
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <QrCode className="w-4 h-4 text-cyan-300" />
              Signals Inspected
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-200">
              {scanResult.signals.map((sig, i) => (
                <li key={i} className="rounded-xl bg-navy-950 border border-slate-800 p-3">
                  {sig}
                </li>
              ))}
            </ul>
          </div>

          {checkingRedirects && (
            <p className="text-xs text-slate-400">Checking HTTP redirect headers safely...</p>
          )}

          {redirectInfo && (
            <div className="rounded-xl bg-navy-950 border border-slate-800 p-3.5 text-xs text-slate-200 space-y-1">
              <div className="font-bold text-cyan-300">
                Redirect Check: {redirectInfo.redirectChain?.length ? 'Redirects detected' : 'No redirects observed'}
              </div>
              {redirectInfo.redirectChain?.map((hop, idx) => (
                <div key={idx} className="font-mono break-all text-amber-200">
                  → {hop}
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(scanResult.normalizedUrl || urlInput).catch(() => {});
                setCopiedUrl(true);
                setTimeout(() => setCopiedUrl(false), 2000);
              }}
              className="px-4 py-2 rounded-xl bg-navy-800 border border-slate-700 text-xs font-semibold text-white inline-flex items-center gap-1.5"
            >
              {copiedUrl ? <Check className="w-3.5 h-3.5 text-teal-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedUrl ? 'URL Copied' : 'Copy URL'}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
