import { useState, useRef, useEffect } from "react";
import { explainPage, generateQuiz, generateSpeech } from "@/services/gemini";
import { Play, Pause, BookOpen, BrainCircuit, Loader2, Volume2, RefreshCw, CheckCircle2, XCircle, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";

interface AiToolsProps {
  file: File | null;
  pageNumber: number;
  className?: string;
}

export function AiTools({ file, pageNumber, className }: AiToolsProps) {
  const [isExplaining, setIsExplaining] = useState(false);
  const [explanation, setExplanation] = useState<string | null>(null);
  
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [quiz, setQuiz] = useState<any[] | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Reset state when page changes
  useEffect(() => {
    setExplanation(null);
    setQuiz(null);
    setAudioUrl(null);
    setIsPlaying(false);
    if (audioRef.current) {
      audioRef.current.pause();
    }
  }, [pageNumber, file]);

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64String = reader.result as string;
        // Remove the data:application/pdf;base64, part
        const base64 = base64String.split(",")[1];
        resolve(base64);
      };
      reader.onerror = (error) => reject(error);
    });
  };

  const createWavBlob = (base64: string, sampleRate: number = 24000): Blob => {
    const binaryString = window.atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    
    const buffer = new ArrayBuffer(44 + bytes.length);
    const view = new DataView(buffer);
    
    const writeString = (view: DataView, offset: number, string: string) => {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
      }
    };
    
    writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + bytes.length, true);
    writeString(view, 8, 'WAVE');
    writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(view, 36, 'data');
    view.setUint32(40, bytes.length, true);
    
    const dataView = new Uint8Array(buffer, 44);
    dataView.set(bytes);
    
    return new Blob([buffer], { type: 'audio/wav' });
  };

  const handleExplain = async () => {
    if (!file) return;
    setIsExplaining(true);
    setExplanation(null);
    setAudioUrl(null);
    try {
      const base64 = await fileToBase64(file);
      const result = await explainPage(base64, pageNumber);
      setExplanation(result);
    } catch (error) {
      console.error("Error explaining page:", error);
      setExplanation("Hubo un error al generar la explicación. Por favor, inténtalo de nuevo.");
    } finally {
      setIsExplaining(false);
    }
  };

  const handleGenerateQuiz = async () => {
    if (!file) return;
    setIsGeneratingQuiz(true);
    setQuiz(null);
    setCurrentQuestionIndex(0);
    setSelectedAnswer(null);
    setShowExplanation(false);
    try {
      const base64 = await fileToBase64(file);
      const result = await generateQuiz(base64, pageNumber);
      setQuiz(result);
    } catch (error) {
      console.error("Error generating quiz:", error);
      setQuiz([]);
    } finally {
      setIsGeneratingQuiz(false);
    }
  };

  const handlePlayAudio = async () => {
    if (!explanation) return;
    
    if (audioUrl) {
      if (isPlaying) {
        audioRef.current?.pause();
        setIsPlaying(false);
      } else {
        audioRef.current?.play();
        setIsPlaying(true);
      }
      return;
    }

    setIsGeneratingAudio(true);
    try {
      const inlineData = await generateSpeech(explanation);
      if (inlineData) {
        let url = '';
        if (inlineData.mimeType.includes('pcm')) {
          const blob = createWavBlob(inlineData.data, 24000);
          url = URL.createObjectURL(blob);
        } else {
          url = `data:${inlineData.mimeType};base64,${inlineData.data}`;
        }
        setAudioUrl(url);
        
        // Wait for state to update before playing
        setTimeout(() => {
          if (audioRef.current) {
            audioRef.current.play().catch(e => console.error("Audio play error:", e));
            setIsPlaying(true);
          }
        }, 100);
      }
    } catch (error) {
      console.error("Error generating audio:", error);
    } finally {
      setIsGeneratingAudio(false);
    }
  };

  const handleAnswerSelect = (index: number) => {
    if (showExplanation) return;
    setSelectedAnswer(index);
    setShowExplanation(true);
  };

  const handleNextQuestion = () => {
    if (quiz && currentQuestionIndex < quiz.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setSelectedAnswer(null);
      setShowExplanation(false);
    }
  };

  if (!file) {
    return (
      <div className={cn("flex flex-col items-center justify-center bg-white rounded-2xl border border-zinc-200 p-8 text-center", className)}>
        <BrainCircuit className="w-16 h-16 text-zinc-300 mb-4" />
        <h3 className="text-xl font-semibold text-zinc-800 mb-2">Herramientas de IA</h3>
        <p className="text-zinc-500 max-w-sm">
          Sube un documento PDF para desbloquear explicaciones detalladas, lectura en voz alta y quizzes interactivos.
        </p>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col h-full bg-white rounded-2xl border border-zinc-200 overflow-hidden", className)}>
      <div className="p-5 border-b border-zinc-100 bg-zinc-50/50">
        <h2 className="text-lg font-semibold text-zinc-800 flex items-center gap-2">
          <BrainCircuit className="w-5 h-5 text-indigo-600" />
          Asistente de Estudio
        </h2>
        <p className="text-sm text-zinc-500 mt-1">
          Analizando la página {pageNumber}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {/* Actions */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={handleExplain}
            disabled={isExplaining || isGeneratingQuiz}
            className="flex flex-col items-center justify-center p-4 rounded-xl border border-zinc-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed group"
          >
            {isExplaining ? (
              <Loader2 className="w-6 h-6 text-indigo-600 animate-spin mb-2" />
            ) : (
              <BookOpen className="w-6 h-6 text-zinc-600 group-hover:text-indigo-600 mb-2 transition-colors" />
            )}
            <span className="text-sm font-medium text-zinc-700 group-hover:text-indigo-700">Explicar Página</span>
          </button>

          <button
            onClick={handleGenerateQuiz}
            disabled={isGeneratingQuiz || isExplaining}
            className="flex flex-col items-center justify-center p-4 rounded-xl border border-zinc-200 bg-white hover:border-emerald-300 hover:bg-emerald-50/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed group"
          >
            {isGeneratingQuiz ? (
              <Loader2 className="w-6 h-6 text-emerald-600 animate-spin mb-2" />
            ) : (
              <BrainCircuit className="w-6 h-6 text-zinc-600 group-hover:text-emerald-600 mb-2 transition-colors" />
            )}
            <span className="text-sm font-medium text-zinc-700 group-hover:text-emerald-700">Generar Quiz</span>
          </button>
        </div>

        {/* Content Area */}
        <div className="space-y-6">
          {/* Explanation Section */}
          {explanation && (
            <div className="bg-indigo-50/30 rounded-xl p-5 border border-indigo-100">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-indigo-900 flex items-center gap-2">
                  <BookOpen className="w-4 h-4" />
                  Explicación Detallada
                </h3>
                
                <button
                  onClick={handlePlayAudio}
                  disabled={isGeneratingAudio}
                  className="flex items-center gap-2 px-3 py-1.5 bg-white border border-indigo-200 rounded-full text-xs font-medium text-indigo-700 hover:bg-indigo-50 transition-colors disabled:opacity-50"
                >
                  {isGeneratingAudio ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="w-3.5 h-3.5" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                  {isPlaying ? "Pausar" : "Escuchar"}
                </button>
                
                {audioUrl && (
                  <audio 
                    ref={audioRef} 
                    src={audioUrl} 
                    onEnded={() => setIsPlaying(false)} 
                    onPause={() => setIsPlaying(false)}
                    onPlay={() => setIsPlaying(true)}
                    className="hidden" 
                  />
                )}
              </div>
              
              <div className="prose prose-sm prose-indigo max-w-none text-zinc-700">
                <ReactMarkdown>{explanation}</ReactMarkdown>
              </div>
            </div>
          )}

          {/* Quiz Section */}
          {quiz && quiz.length > 0 && (
            <div className="bg-emerald-50/30 rounded-xl p-5 border border-emerald-100">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-emerald-900 flex items-center gap-2">
                  <BrainCircuit className="w-4 h-4" />
                  Quiz Interactivo
                </h3>
                <span className="text-xs font-medium bg-emerald-100 text-emerald-800 px-2 py-1 rounded-full">
                  {currentQuestionIndex + 1} / {quiz.length}
                </span>
              </div>

              <div className="space-y-4">
                <p className="text-zinc-800 font-medium text-lg leading-snug">
                  {quiz[currentQuestionIndex].question}
                </p>

                <div className="space-y-2">
                  {quiz[currentQuestionIndex].options.map((option: string, index: number) => {
                    const isCorrect = index === quiz[currentQuestionIndex].correctAnswerIndex;
                    const isSelected = index === selectedAnswer;
                    
                    let buttonClass = "w-full text-left p-4 rounded-xl border transition-all duration-200 flex items-center justify-between ";
                    
                    if (!showExplanation) {
                      buttonClass += "border-zinc-200 bg-white hover:border-emerald-300 hover:bg-emerald-50";
                    } else if (isCorrect) {
                      buttonClass += "border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500";
                    } else if (isSelected && !isCorrect) {
                      buttonClass += "border-red-300 bg-red-50 text-red-900";
                    } else {
                      buttonClass += "border-zinc-200 bg-zinc-50 opacity-50";
                    }

                    return (
                      <button
                        key={index}
                        onClick={() => handleAnswerSelect(index)}
                        disabled={showExplanation}
                        className={buttonClass}
                      >
                        <span className="font-medium">{option}</span>
                        {showExplanation && isCorrect && <CheckCircle2 className="w-5 h-5 text-emerald-500" />}
                        {showExplanation && isSelected && !isCorrect && <XCircle className="w-5 h-5 text-red-500" />}
                      </button>
                    );
                  })}
                </div>

                {showExplanation && (
                  <div className="mt-6 p-4 bg-white rounded-xl border border-emerald-100 shadow-sm animate-in fade-in slide-in-from-bottom-2">
                    <p className="text-sm text-zinc-700 mb-4">
                      <span className="font-semibold text-emerald-700 block mb-1">Explicación:</span>
                      {quiz[currentQuestionIndex].explanation}
                    </p>
                    
                    {currentQuestionIndex < quiz.length - 1 ? (
                      <button
                        onClick={handleNextQuestion}
                        className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                      >
                        Siguiente Pregunta
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <div className="text-center p-3 bg-emerald-50 rounded-lg border border-emerald-100">
                        <p className="font-medium text-emerald-800">¡Has completado el quiz!</p>
                        <button
                          onClick={handleGenerateQuiz}
                          className="mt-2 text-sm text-emerald-600 hover:text-emerald-700 font-medium flex items-center justify-center gap-1 mx-auto"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Generar otro quiz
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
          
          {quiz && quiz.length === 0 && (
            <div className="text-center p-6 bg-zinc-50 rounded-xl border border-zinc-200">
              <p className="text-zinc-500 text-sm">No se pudo generar el quiz para esta página. Intenta con otra página.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
