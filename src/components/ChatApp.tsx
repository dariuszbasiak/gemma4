import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate, useOutletContext } from "react-router-dom";
import { Box, Typography, LinearProgress, Paper, Backdrop, CircularProgress } from "@mui/material";
import { getConversation, updateConversation, getConversations, type Conversation, type Message } from "../utils/storage";
import MessageInput from "./MessageInput";
import { read_audio } from "@huggingface/transformers";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const loadFile = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target?.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
};

export default function ChatApp() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { setConversations } = useOutletContext<{ setConversations: Function }>();

    const worker = useRef<Worker | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const [progressInfo, setProgressInfo] = useState<any>(null);
    const [isInit, setIsInit] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);

    const [messages, setMessages] = useState<Message[]>([]);
    const [activeStream, setActiveStream] = useState("");

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, activeStream]);

    useEffect(() => {
        if (!worker.current) {
            worker.current = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
            worker.current.onmessage = (e) => {
                const { type, data, text } = e.data;
                switch (type) {
                    case "progress":
                        setProgressInfo(data);
                        break;
                    case "ready":
                        setIsInit(true);
                        setProgressInfo(null);
                        break;
                    case "stream":
                        setActiveStream((prev) => prev + text);
                        break;
                    case "start_generating":
                        setIsGenerating(true);
                        break;
                    case "complete":
                        setIsGenerating(false);
                        break;
                }
            };
            worker.current.postMessage({ action: "load" });
        }
    }, []);

    useEffect(() => {
        if (id) {
            const conv = getConversation(id);
            if (conv) {
                setMessages(conv.messages);
            } else {
                navigate("/"); // Invalid ID
            }
        } else {
            setMessages([]);
        }
        setActiveStream("");
    }, [id, navigate]);

    useEffect(() => {
        if (!isGenerating && activeStream && id) {
            // Save completed stream to messages
            const newMessages = [...messages, { role: "assistant" as const, content: activeStream }];
            setMessages(newMessages);
            updateConversation(id, { messages: newMessages });
            setConversations(getConversations());
            setActiveStream("");
        }
    }, [isGenerating, activeStream, id, messages, setConversations]);

    const handleSend = async (text: string, mediaFile: File | null) => {
        if (!worker.current || !id) return;

        const newMessages = [...messages, { role: "user" as const, content: text || "Attached media" }];
        setMessages(newMessages);
        updateConversation(id, { messages: newMessages, title: newMessages[0].content.substring(0, 30) });
        setConversations(getConversations());

        setIsGenerating(true);
        setActiveStream("");

        let imageUrl = undefined;
        let audio = undefined;

        if (mediaFile) {
            if (mediaFile.type.startsWith("image/")) {
                imageUrl = await loadFile(mediaFile);
            } else if (mediaFile.type.startsWith("audio/")) {
                const url = URL.createObjectURL(mediaFile);
                audio = await read_audio(url, 16000); // Only decode audio from main thread
            }
            // video might just be extracted as first frame in advanced version, ignore for now
        }

        const payloadMessages = newMessages.map((m, i) => {
            if (i === newMessages.length - 1 && m.role === "user") {
                const content: any[] = [];
                if (imageUrl) content.push({ type: "image" });
                if (audio) content.push({ type: "audio" });
                content.push({ type: "text", text: m.content });
                return { role: m.role, content };
            }
            return { role: m.role, content: m.content }; // History is text only in storage
        });

        worker.current.postMessage({
            action: "generate",
            payload: { messages: payloadMessages, imageUrl, audio }
        });
    };

    if (!id) {
        return (
            <Box sx={{ flexGrow: 1, display: "flex", justifyContent: "center", alignItems: "center" }}>
                <Typography variant="h5" color="textSecondary">Select or create a session to start</Typography>
            </Box>
        );
    }

    return (
        <Box sx={{ display: "flex", flexDirection: "column", height: "100vh" }}>
            <Backdrop
                sx={(theme) => ({ color: '#fff', zIndex: theme.zIndex.drawer + 1, flexDirection: 'column', gap: 2 })}
                open={!isInit && progressInfo !== null}
            >
                <CircularProgress color="inherit" />
                <Typography variant="h6" align="center">
                    {progressInfo?.file ? `Loading ${progressInfo.file}` : (progressInfo?.name ? `Loading ${progressInfo.name}` : "Loading model")}: {Math.round(progressInfo?.progress || 0)}%
                </Typography>
                <Box sx={{ width: '50%', maxWidth: 400 }}>
                    <LinearProgress variant="determinate" value={progressInfo?.progress || 0} color="inherit" />
                </Box>
            </Backdrop>

            <Box sx={{ flexGrow: 1, overflowY: "auto", p: 2, display: "flex", flexDirection: "column", gap: 2 }}>
                {(() => {
                    const mdComponents = {
                        code({ node, inline, className, children, ...props }: any) {
                            return (
                                <code className={className} {...props} style={{ whiteSpace: "pre-wrap", wordBreak: "break-word", backgroundColor: "rgba(128,128,128,0.2)", padding: inline ? "2px 4px" : "8px", borderRadius: "4px", display: inline ? "inline" : "block" }}>
                                    {children}
                                </code>
                            )
                        }
                    };
                    return (
                        <>
                            {messages.map((m, i) => (
                                <Paper key={i} sx={{ p: 2, alignSelf: m.role === "user" ? "flex-end" : "flex-start", maxWidth: "100%", lg: { maxWidth: "80%" }, bgcolor: m.role === "user" ? "primary.main" : "background.paper", color: m.role === "user" ? "primary.contrastText" : "text.primary" }}>
                                    <Typography component="div" sx={{ '& p': { m: 0 } }}>
                                        <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>{m.content}</ReactMarkdown>
                                    </Typography>
                                </Paper>
                            ))}
                            {activeStream && (
                                <Paper sx={{ p: 2, alignSelf: "flex-start", maxWidth: "100%", lg: { maxWidth: "80%" }, bgcolor: "background.paper", color: "text.primary" }}>
                                    <Typography component="div" sx={{ '& p': { m: 0 } }}>
                                        <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>{activeStream}</ReactMarkdown>
                                    </Typography>
                                </Paper>
                            )}
                        </>
                    );
                })()}
                <div ref={messagesEndRef} />
            </Box>

            <MessageInput onSend={handleSend} isGenerating={isGenerating || !isInit} />
        </Box>
    );
}
