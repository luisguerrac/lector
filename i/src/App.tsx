import { useState } from "react";
import { Upload, FileText, BrainCircuit } from "lucide-react";
import { PdfViewer } from "./components/PdfViewer";
import { AiTools } from "./components/AiTools";
import { cn } from "./lib/utils";

function App() {
    const [file, setFile] = useState<File | null>(null);
    const [pageNumber, setPageNumber] = useState(1);
    const [isHovering, setIsHovering] = useState(false);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (selectedFile && selectedFile.type === "application/pdf") {
            setFile(selectedFile);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsHovering(false);
        const selectedFile = e.dataTransfer.files?.[0];
        if (selectedFile && selectedFile.type === "application/pdf") {
            setFile(selectedFile);
        }
    };

    return (
        <div className="min-h-screen bg-zinc-50 font-sans text-zinc-900 flex flex-col">
            {/* Header */}
            <header className="bg-white border-b border-zinc-200 px-6 py-4 flex items-center justify-between sticky top-0 z-50">
                <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-indigo-600 rounded-lg">
                        <BrainCircuit className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold tracking-tight">Escuela Clic AI</h1>
                        <p className="text-xs text-zinc-500 font-medium">Asistente de Estudio Inteligente</p>
                    </div>
                </div>

                {file && (
                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2 bg-zinc-100 px-3 py-1.5 rounded-full border border-zinc-200">
                            <FileText className="w-4 h-4 text-indigo-600" />
                            <span className="text-sm font-medium truncate max-w-[200px]">{file.name}</span>
                        </div>
                        <button
                            onClick={() => setFile(null)}
                            className="text-xs font-semibold text-zinc-500 hover:text-red-600 transition-colors"
                        >
                            Cambiar archivo
                        </button>
                    </div>
                )}
            </header>

            {/* Main Content */}
            <main className="flex-1 p-6 flex gap-6 overflow-hidden">
                {!file ? (
                    <div className="flex-1 flex items-center justify-center">
                        <div
                            onDragOver={(e) => { e.preventDefault(); setIsHovering(true); }}
                            onDragLeave={() => setIsHovering(false)}
                            onDrop={handleDrop}
                            className={cn(
                                "max-w-xl w-full p-12 rounded-3xl border-2 border-dashed transition-all duration-300 flex flex-col items-center text-center",
                                isHovering
                                    ? "border-indigo-400 bg-indigo-50/50 scale-[1.02]"
                                    : "border-zinc-200 bg-white hover:border-zinc-300"
                            )}
                        >
                            <div className="w-20 h-20 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center mb-6 shadow-sm">
                                <Upload className="w-10 h-10" />
                            </div>
                            <h2 className="text-2xl font-bold mb-3">Sustituye el estudio tradicional</h2>
                            <p className="text-zinc-500 mb-8 max-w-sm">
                                Sube tu PDF para recibir explicaciones paso a paso, practicar con quizzes y escuchar el contenido en voz alta.
                            </p>

                            <label className="cursor-pointer">
                                <span className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3 rounded-xl font-semibold transition-all shadow-md active:scale-95 inline-block">
                                    Seleccionar PDF
                                </span>
                                <input
                                    type="file"
                                    accept="application/pdf"
                                    className="hidden"
                                    onChange={handleFileChange}
                                />
                            </label>

                            <p className="text-xs text-zinc-400 mt-6 flex items-center gap-1.5">
                                <FileText className="w-3.5 h-3.5" />
                                Solo archivos PDF compatibles
                            </p>
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="flex-[3] flex flex-col overflow-hidden">
                            <PdfViewer
                                file={file}
                                pageNumber={pageNumber}
                                setPageNumber={setPageNumber}
                                className="flex-1"
                            />
                        </div>
                        <div className="flex-[2] flex flex-col overflow-hidden">
                            <AiTools
                                file={file}
                                pageNumber={pageNumber}
                                className="flex-1"
                            />
                        </div>
                    </>
                )}
            </main>

            {/* Background Gradients */}
            <div className="fixed inset-0 -z-10 pointer-events-none overflow-hidden">
                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-100/30 blur-3xl opacity-50 rounded-full -mr-64 -mt-32"></div>
                <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-emerald-100/20 blur-3xl opacity-50 rounded-full -ml-64 -mb-32"></div>
            </div>
        </div>
    );
}

export default App;