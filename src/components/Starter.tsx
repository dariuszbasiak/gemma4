import { useEffect, useState, useRef } from "react";
import { read_audio } from "@huggingface/transformers";

export default function Starter() {
    const worker = useRef<Worker | null>(null);
    const [progressInfo, setProgressInfo] = useState<any>(null);
    const [isInit, setIsInit] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);
    const [output, setOutput] = useState("");
    const [error, setError] = useState<string | null>(null);

    const init = async () => {
        if (!worker.current) {
            worker.current = new Worker(new URL("./worker.ts", import.meta.url), {
                type: "module",
            });

            worker.current.onmessage = (e) => {
                const { type, data, text, output: finalOutput, error: err } = e.data;
                switch (type) {
                    case "progress":
                        setProgressInfo(data);
                        break;
                    case "ready":
                        setIsInit(true);
                        setProgressInfo(null);
                        break;
                    case "stream":
                        setOutput((prev) => prev + text);
                        break;
                    case "start_generating":
                        setIsGenerating(true);
                        break;
                    case "complete":
                        setIsGenerating(false);
                        break;
                    case "error":
                        setError(err);
                        setIsGenerating(false);
                        break;
                }
            };

            worker.current.postMessage({ action: "load" });
        }
    };

    useEffect(() => {
        if (!isInit && !worker.current) {
            init();
        }

        return () => {
            // Optional: Terminate worker on component unmount
            // if (worker.current) {
            //     worker.current.terminate();
            //     worker.current = null;
            // }
        };
    }, [isInit]);

    const handleGenerate = async () => {
        if (!worker.current) return;
        setOutput("");
        try {
            // Web workers don't have AudioContext, so we must decode audio on the main thread
            const audio = await read_audio("https://huggingface.co/datasets/Xenova/transformers.js-docs/resolve/main/jfk.wav", 16000);
            worker.current.postMessage({ action: "generate", payload: { audio } });
        } catch (err: any) {
            setError(err.message);
        }
    };

    return (
        <div style={{ padding: 20 }}>
            <h1>Starter</h1>
            
            {!isInit && progressInfo && (
                <div style={{ marginBottom: 20 }}>
                    {progressInfo.status === "progress_total" && (
                        <div>
                            <div>Loading model: {Math.round(progressInfo.progress || 0)}%</div>
                            <progress value={progressInfo.progress || 0} max="100" style={{ width: "100%" }} />
                        </div>
                    )}
                    {progressInfo.status !== "progress_total" && (
                        <div>Status: {progressInfo.status} {progressInfo.name || ""}</div>
                    )}
                </div>
            )}
            
            {error && <div style={{ color: "red", marginBottom: 20 }}>Error: {error}</div>}

            <button 
                onClick={handleGenerate} 
                disabled={!isInit || isGenerating}
                style={{ 
                    marginBottom: 20, 
                    padding: "10px 20px", 
                    cursor: (!isInit || isGenerating) ? "not-allowed" : "pointer" 
                }}
            >
                {isGenerating ? "Generating..." : "Generate Description"}
            </button>

            {output && (
                <div style={{ marginTop: 20, padding: 15, background: "#f5f5f5", borderRadius: 8, color: 'black' }}>
                    <pre style={{ whiteSpace: "pre-wrap", margin: 0, fontFamily: "inherit" }}>{output}</pre>
                </div>
            )}
        </div>
    );
}