import { useState, useRef, useEffect } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from "lucide-react";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { cn } from "@/lib/utils";

// Configure PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface PdfViewerProps {
  file: File | null;
  pageNumber: number;
  setPageNumber: (page: number) => void;
  className?: string;
}

export function PdfViewer({ file, pageNumber, setPageNumber, className }: PdfViewerProps) {
  const [numPages, setNumPages] = useState<number | null>(null);
  const [scale, setScale] = useState(1.0);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState<number>(0);

  useEffect(() => {
    const observer = new ResizeObserver((entries) => {
      if (entries[0]) {
        setContainerWidth(entries[0].contentRect.width);
      }
    });
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }
    return () => observer.disconnect();
  }, []);

  function onDocumentLoadSuccess({ numPages }: { numPages: number }) {
    setNumPages(numPages);
    setPageNumber(1);
  }

  function changePage(offset: number) {
    setPageNumber(Math.min(Math.max(1, pageNumber + offset), numPages || 1));
  }

  function previousPage() {
    changePage(-1);
  }

  function nextPage() {
    changePage(1);
  }

  function zoomIn() {
    setScale((prev) => Math.min(prev + 0.2, 3.0));
  }

  function zoomOut() {
    setScale((prev) => Math.max(prev - 0.2, 0.5));
  }

  if (!file) {
    return (
      <div className={cn("flex items-center justify-center bg-zinc-100 rounded-2xl border border-zinc-200", className)}>
        <p className="text-zinc-500 font-medium">Sube un documento PDF para comenzar</p>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col h-full bg-zinc-100 rounded-2xl overflow-hidden border border-zinc-200", className)}>
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-zinc-200 shadow-sm z-10">
        <div className="flex items-center gap-2">
          <button
            onClick={zoomOut}
            className="p-1.5 text-zinc-600 hover:bg-zinc-100 rounded-lg transition-colors"
            title="Alejar"
          >
            <ZoomOut className="w-5 h-5" />
          </button>
          <span className="text-sm font-medium text-zinc-600 w-12 text-center">
            {Math.round(scale * 100)}%
          </span>
          <button
            onClick={zoomIn}
            className="p-1.5 text-zinc-600 hover:bg-zinc-100 rounded-lg transition-colors"
            title="Acercar"
          >
            <ZoomIn className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            disabled={pageNumber <= 1}
            onClick={previousPage}
            className="p-1.5 text-zinc-600 hover:bg-zinc-100 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <p className="text-sm font-medium text-zinc-700">
            Página {pageNumber || (numPages ? 1 : "--")} de {numPages || "--"}
          </p>
          <button
            type="button"
            disabled={pageNumber >= (numPages || 1)}
            onClick={nextPage}
            className="p-1.5 text-zinc-600 hover:bg-zinc-100 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Document Container */}
      <div 
        ref={containerRef}
        className="flex-1 overflow-auto bg-zinc-100 p-4 flex justify-center"
      >
        <Document
          file={file}
          onLoadSuccess={onDocumentLoadSuccess}
          loading={
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            </div>
          }
          className="flex flex-col items-center"
        >
          <Page
            pageNumber={pageNumber}
            scale={scale}
            width={containerWidth ? Math.min(containerWidth - 32, 800) : undefined}
            renderTextLayer={true}
            renderAnnotationLayer={true}
            className="shadow-md rounded-sm overflow-hidden bg-white"
            loading={
              <div className="flex items-center justify-center h-[800px] w-[600px] bg-white shadow-md rounded-sm">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
              </div>
            }
          />
        </Document>
      </div>
    </div>
  );
}
