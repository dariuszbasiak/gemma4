import { v4 as uuidv4 } from "uuid";

export type Message = {
    role: "user" | "assistant";
    content: string; // We only store text in DB
};

export type Conversation = {
    id: string;
    title: string;
    messages: Message[];
    updatedAt: number;
};

const STORAGE_KEY = "gemma4_sessions";

export const getConversations = (): Conversation[] => {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
            const parsed = JSON.parse(stored) as Conversation[];
            return parsed.sort((a, b) => b.updatedAt - a.updatedAt);
        }
    } catch (e) {
        console.error("Failed to read from localStorage", e);
    }
    return [];
};

export const getConversation = (id: string): Conversation | undefined => {
    return getConversations().find((c) => c.id === id);
};

export const createConversation = (): Conversation => {
    const newConv: Conversation = {
        id: uuidv4(),
        title: "New Chat",
        messages: [],
        updatedAt: Date.now(),
    };
    const conversations = [newConv, ...getConversations()];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
    return newConv;
};

export const updateConversation = (id: string, updates: Partial<Conversation>) => {
    const conversations = getConversations();
    const index = conversations.findIndex((c) => c.id === id);
    if (index !== -1) {
        conversations[index] = { ...conversations[index], ...updates, updatedAt: Date.now() };
        conversations.sort((a, b) => b.updatedAt - a.updatedAt);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
    }
};

export const deleteConversation = (id: string) => {
    const conversations = getConversations().filter((c) => c.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
};
