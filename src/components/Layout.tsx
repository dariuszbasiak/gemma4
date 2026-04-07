import { Outlet, Link, useNavigate, useParams, useLocation } from "react-router-dom";
import { Drawer, List, ListItem, ListItemButton, ListItemText, Toolbar, Divider, Box, Button, Typography, IconButton } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import { useEffect, useState } from "react";
import { getConversations, createConversation, deleteConversation, type Conversation } from "../utils/storage";

const drawerWidth = 260;

export default function Layout() {
    const navigate = useNavigate();
    const { id } = useParams();
    const location = useLocation();
    const [conversations, setConversations] = useState<Conversation[]>([]);

    useEffect(() => {
        // Refresh conversations on location change
        setConversations(getConversations());
    }, [location.pathname]);

    const handleNewChat = () => {
        const newConv = createConversation();
        setConversations(getConversations());
        navigate(`/c/${newConv.id}`);
    };

    const handleDeleteChat = (e: React.MouseEvent, chatId: string) => {
        e.preventDefault();
        e.stopPropagation();
        deleteConversation(chatId);
        setConversations(getConversations());
        if (id === chatId) {
            navigate("/");
        }
    };

    return (
        <Box sx={{ display: "flex", height: "100vh", width: "100%", overflow: "hidden" }}>
            <Drawer
                variant="permanent"
                sx={{
                    width: drawerWidth,
                    flexShrink: 0,
                    [`& .MuiDrawer-paper`]: { width: drawerWidth, boxSizing: "border-box" },
                }}

            >
                <Toolbar>
                    <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1, fontWeight: "bold" }}>
                        Gemma Chat
                    </Typography>
                </Toolbar>
                <Divider />
                <Box sx={{ p: 2 }}>
                    <Button variant="contained" fullWidth startIcon={<AddIcon />} onClick={handleNewChat} sx={{ textTransform: 'none' }}>
                        New Session
                    </Button>
                </Box>
                <List sx={{ overflowY: "auto", flexGrow: 1 }} className="gradient-border">
                    {conversations.map((conv) => (
                        <ListItem
                            key={conv.id}
                            disablePadding
                            secondaryAction={
                                <IconButton edge="end" aria-label="delete" onClick={(e) => handleDeleteChat(e, conv.id)}>
                                    <DeleteIcon />
                                </IconButton>
                            }
                        >
                            <ListItemButton component={Link} to={`/c/${conv.id}`} selected={id === conv.id}>
                                <ListItemText
                                    primary={conv.title || "New Chat"}
                                    secondary={new Date(conv.updatedAt).toLocaleDateString()}
                                    primaryTypographyProps={{ noWrap: true }}
                                />
                            </ListItemButton>
                        </ListItem>
                    ))}
                </List>
            </Drawer>
            <Box component="main" sx={{ flexGrow: 1, height: "100vh", display: "flex", flexDirection: "column", bgcolor: "background.default", color: "text.primary" }}>
                <Outlet context={{ setConversations }} />
            </Box>
        </Box>
    );
}
