/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Loader2, AlertTriangle, ZoomIn, ZoomOut, ShieldCheck } from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface ProtectedPdfViewerProps {
  fileUrl: string;
  studentName: string;
  rollNumber: string;
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64Index = dataUrl.indexOf('base64,');
  const base64 = base64Index >= 0 ? dataUrl.slice(base64Index + 7) : dataUrl;
  const binary = atob(base64.trim());
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export const ProtectedPdfViewer: React.FC<ProtectedPdfViewerProps> = ({
  fileUrl,
  studentName,
  rollNumber,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1.25);

  // Load PDF document from URL or base64 data URL
  useEffect(() => {
    let cancelled = false;
    let activeTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
    let loadedDoc: pdfjsLib.PDFDocumentProxy | null = null;

    const loadPdf = async () => {
      setLoading(true);
      setError(null);
      setPdfDoc(null);
      setNumPages(0);

      try {
        const source = fileUrl.startsWith('data:')
          ? { data: dataUrlToUint8Array(fileUrl) }
          : { url: fileUrl };

        activeTask = pdfjsLib.getDocument(source);
        const doc = await activeTask.promise;
        if (cancelled) {
          doc.cleanup?.();
          return;
        }
        loadedDoc = doc;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
      } catch (err: any) {
        if (!cancelled) {
          console.error('Protected PDF load error:', err);
          setError('Could not render the protected PDF paper. Please notify Sir.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadPdf();

    return () => {
      cancelled = true;
      if (activeTask) {
        activeTask.destroy().catch(() => {});
      }
      if (loadedDoc) {
        loadedDoc.cleanup?.();
      }
    };
  }, [fileUrl]);

  // Render every page onto non-interactive canvas with baked-in watermark
  useEffect(() => {
    if (!pdfDoc || !containerRef.current) return;
    let cancelled = false;
    const container = containerRef.current;
    container.innerHTML = '';

    const renderPages = async () => {
      const renderTimestamp = new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
      const watermarkText = `${studentName} • #${rollNumber} • ${renderTimestamp}`;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
        if (cancelled) break;
        const page = await pdfDoc.getPage(pageNum);
        const viewport = page.getViewport({ scale: zoom });

        const wrapper = document.createElement('div');
        wrapper.className = 'relative w-full flex flex-col items-center mb-4 last:mb-0';

        const pageBadge = document.createElement('div');
        pageBadge.className =
          'self-end mb-1 px-2 py-0.5 rounded bg-slate-200/80 text-slate-600 text-[10px] font-mono font-bold select-none';
        pageBadge.textContent = `Page ${pageNum} / ${pdfDoc.numPages}`;
        wrapper.appendChild(pageBadge);

        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = '100%';
        canvas.style.maxWidth = `${Math.floor(viewport.width)}px`;
        canvas.style.height = 'auto';
        canvas.className =
          'rounded-lg shadow-md border border-slate-200 pointer-events-none select-none bg-white';
        canvas.setAttribute('aria-label', `Exam Question Paper Page ${pageNum}`);
        canvas.oncontextmenu = (e) => {
          e.preventDefault();
          return false;
        };
        canvas.ondragstart = (e) => {
          e.preventDefault();
          return false;
        };

        const ctx = canvas.getContext('2d');
        if (!ctx) continue;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        await page.render({
          canvasContext: ctx,
          viewport,
        } as any).promise;

        // Bake student watermark directly onto the canvas pixels
        // so even inspecting/extracting the canvas exposes who leaked it
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = 0.13;
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 14px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const stepX = 280;
        const stepY = 180;
        for (let y = -viewport.height; y < viewport.height * 2; y += stepY) {
          for (let x = -viewport.width; x < viewport.width * 2; x += stepX) {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate((-24 * Math.PI) / 180);
            ctx.fillText(watermarkText, 0, 0);
            ctx.restore();
          }
        }
        ctx.restore();

        wrapper.appendChild(canvas);
        container.appendChild(wrapper);
      }
    };

    renderPages().catch((err) => {
      if (!cancelled) {
        console.error('PDF page render error:', err);
        setError('Failed to display one or more PDF pages. Please notify Sir.');
      }
    });

    return () => {
      cancelled = true;
    };
  }, [pdfDoc, zoom, studentName, rollNumber]);

  return (
    <div
      className="w-full flex flex-col select-none"
      onContextMenu={(e) => e.preventDefault()}
      onCopy={(e) => e.preventDefault()}
    >
      {/* Minimal Protected Controls (No Download / Print / Share) */}
      <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-200 text-slate-700 text-xs">
        <div className="flex items-center gap-1.5 font-semibold text-emerald-700">
          <ShieldCheck className="w-4 h-4" />
          <span>Protected Image Render ({numPages > 0 ? `${numPages} page${numPages > 1 ? 's' : ''}` : 'Loading...'})</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.2).toFixed(2))))}
            disabled={zoom <= 0.75 || loading}
            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 cursor-pointer transition-colors"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono font-bold text-[11px] w-11 text-center">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.2).toFixed(2))))}
            disabled={zoom >= 2.2 || loading}
            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 cursor-pointer transition-colors"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {loading && (
        <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500 text-xs">
          <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
          <span>Rendering secured question paper...</span>
        </div>
      )}

      {error && (
        <div className="py-12 px-4 flex flex-col items-center justify-center gap-2 text-center bg-rose-50 rounded-xl border border-rose-200 text-rose-700 text-xs">
          <AlertTriangle className="w-6 h-6 text-rose-500" />
          <p className="font-semibold">{error}</p>
        </div>
      )}

      <div ref={containerRef} className="w-full flex flex-col items-center overflow-x-auto" />
    </div>
  );
};
