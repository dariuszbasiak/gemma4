import { Box, TextField, IconButton, CircularProgress, Typography } from "@mui/material";
import SendIcon from "@mui/icons-material/Send";
import ImageIcon from "@mui/icons-material/Image";
import AudiotrackIcon from "@mui/icons-material/Audiotrack";
import { useRef, useState, useEffect } from "react";

interface MessageInputProps {
    onSend: (text: string, mediaFile: File | null) => void;
    isGenerating: boolean;
}

export default function MessageInput({ onSend, isGenerating }: MessageInputProps) {
    const [text, setText] = useState("");
    const [attachedFile, setAttachedFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (attachedFile && attachedFile.type.startsWith("image/")) {
            const url = URL.createObjectURL(attachedFile);
            setPreviewUrl(url);
            return () => URL.revokeObjectURL(url);
        } else {
            setPreviewUrl(null);
        }
    }, [attachedFile]);

    const handleSend = () => {
        if (!text.trim() && !attachedFile) return;
        onSend(text, attachedFile);
        setText("");
        setAttachedFile(null);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            setAttachedFile(e.target.files[0]);
        }
    };

    return (
        <Box sx={{ p: 2, bgcolor: "background.paper", borderTop: 1, borderColor: "divider" }}>
            {attachedFile && (
                <Box sx={{ mb: 1, p: 1, bgcolor: "action.hover", borderRadius: 1, display: "flex", alignItems: "center" }}>
                    {previewUrl && (
                        <Box component="img" src={previewUrl} alt="preview" sx={{ height: 40, width: 40, objectFit: "cover", borderRadius: 1, mr: 2 }} />
                    )}
                    <Typography variant="body2" sx={{ flexGrow: 1 }} noWrap>
                        Attached: {attachedFile.name}
                    </Typography>
                    <IconButton size="small" onClick={() => setAttachedFile(null)}>
                        x
                    </IconButton>
                </Box>
            )}
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <input
                    type="file"
                    ref={fileInputRef}
                    style={{ display: "none" }}
                    onChange={handleFileChange}
                    accept="image/*, audio/*"
                />
                <IconButton onClick={() => fileInputRef.current?.click()} disabled={isGenerating}>
                    <ImageIcon />
                </IconButton>
                <IconButton onClick={() => fileInputRef.current?.click()} disabled={isGenerating}>
                    <AudiotrackIcon />
                </IconButton>

                
                <TextField
                    fullWidth
                    variant="outlined"
                    placeholder="Type your message..."
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            handleSend();
                        }
                    }}
                    multiline
                    maxRows={4}
                    disabled={isGenerating}
                />
                <IconButton color="primary" onClick={handleSend} disabled={isGenerating || (!text.trim() && !attachedFile)}>
                    {isGenerating ? <CircularProgress size={24} /> : <SendIcon />}
                </IconButton>
            </Box>
        </Box>
    );
}

