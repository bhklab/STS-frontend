import { SendHorizonal, AppWindow, Telescope, Microscope, Hospital, SquarePen, ChartSpline } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import Markdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import apiClient from '../api/axiosClient';

// Tailwind resets default browser styles, so give each Markdown element its look here
const markdownStyles: Components = {
    h1: ({ children }) => <h3 className="text-lg font-semibold mt-3 mb-1">{children}</h3>,
    h2: ({ children }) => <h3 className="text-lg font-semibold mt-3 mb-1">{children}</h3>,
    h3: ({ children }) => <h4 className="font-semibold mt-3 mb-1">{children}</h4>,
    p: ({ children }) => <p className="my-1">{children}</p>,
    ul: ({ children }) => <ul className="list-disc pl-5 my-1 space-y-1">{children}</ul>,
    ol: ({ children }) => <ol className="list-decimal pl-5 my-1 space-y-1">{children}</ol>,
    strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
    code: ({ children }) => <code className="bg-background rounded px-1 text-sm">{children}</code>,
    table: ({ children }) => (
        <div className="overflow-x-auto my-2">
            <table className="border-collapse text-sm">{children}</table>
        </div>
    ),
    th: ({ children }) => (
        <th className="border border-border bg-background px-2 py-1 text-left font-semibold">{children}</th>
    ),
    td: ({ children }) => <td className="border border-border px-2 py-1">{children}</td>,
    // Open links (e.g. to a pre-filled visualization) in a new tab, so the chat isn't lost
    a: ({ href, children }) => (
        <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary font-medium underline underline-offset-2 hover:text-subsection-5"
        >
            {children}
        </a>
    )
};

// Starter questions shown before the first message. Each card gets its own accent colour.
const suggestions = [
    {
        title: 'Dataset Discovery',
        question: 'What clinical and pre-clinical datasets exist and what data layers do they include?',
        icon: AppWindow,
        iconColours: 'bg-blue-50 text-blue-700'
    },
    {
        title: 'Dataset Exploration',
        question: 'Is ATRX, PTEN, and RB1 expression different in LMS compared to other histological subtypes?',
        icon: Telescope,
        iconColours: 'bg-emerald-50 text-emerald-700'
    },
    {
        title: 'Preclinical Exploration',
        question: 'What pre-clinical datasets have cell lines for Leiomyosarcoma or Rhabdomyosarcoma?',
        icon: Microscope,
        iconColours: 'bg-purple-50 text-purple-700'
    },
    {
        title: 'Clinical Exploration',
        question: 'In which sarcoma subtypes is MDM2 amplification most frequently observed for the clinical datasets?',
        icon: Hospital,
        iconColours: 'bg-amber-50 text-amber-700'
    },
    {
        title: 'Plot Visualization',
        question:
            'Show a violin plot of TP53 and CDK4 RNA-seq expression in the TCGA dataset for female patients with LMS histology.',
        icon: ChartSpline,
        iconColours: 'bg-rose-50 text-rose-700'
    }
];

// One chat bubble: either something the user typed or the assistant's reply
interface Message {
    role: 'user' | 'model';
    text: string;
    queries?: string[];
}

const Assistant: React.FC = () => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [prompt, setPrompt] = useState('');
    const [loading, setLoading] = useState(false);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    // Grow the text box to fit its content. Shrinks after sending message.
    useEffect(() => {
        const textarea = textareaRef.current;
        if (!textarea) return;
        textarea.style.height = 'auto';
        textarea.style.height = `${textarea.scrollHeight}px`;
    }, [prompt]);

    // Sends whatever is in the input box, or a specific question (used by the suggestion cards)
    const sendPrompt = async (text: string = prompt) => {
        const question = text.trim(); // clean extra whitespace to help with token usage and prompt clarity
        if (!question || loading) return;

        const history = messages;

        // Show the user's message right away and clear the input
        setMessages(previous => [...previous, { role: 'user', text: question }]);
        setPrompt('');
        setLoading(true);

        try {
            const response = await apiClient.post('/api/assistant/chat', {
                prompt: question,
                history
            });
            setMessages(previous => [
                ...previous,
                {
                    role: 'model',
                    text: response.data.answer,
                    queries: response.data.queries ?? []
                }
            ]);
        } catch (error) {
            console.error('Assistant request failed:', error);
            setMessages(previous => [
                ...previous,
                { role: 'model', text: `Sorry, something went wrong. Please try again. ${error}` }
            ]);
        } finally {
            setLoading(false);
        }
    };

    const exportChatToMarkdown = () => {
        if (messages.length === 0) return;

        const markdownContent = [
            `# Assistant Chat Log`,
            `_Exported on ${new Date().toLocaleString()}_`,
            '',
            ...messages.map(message => `### ${message.role === 'user' ? 'User' : 'Assistant'}\n\n${message.text}\n`)
        ].join('\n');

        const blob = new Blob([markdownContent], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `assistant-chat-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.md`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    return (
        <div className="flex flex-col bg-background min-h-screen items-center">
            {messages.length > 0 ? (
                <button
                    disabled={loading}
                    className={`fixed top-18 left-2 group p-1 ${loading ? 'cursor-not-allowed text-gray-400' : 'cursor-pointer text-primary'}`}
                    onClick={() => setMessages([])}
                >
                    <SquarePen className="w-5 h-5 stroke-2 hover:stroke-[2.5]" />
                </button>
            ) : null}
            <div className="flex flex-col gap-3 flex-1 w-[80%] overflow-y-auto mt-20 rounded-sm p-2">
                {messages.length === 0 && (
                    <div className="flex flex-col gap-4 items-center justify-center flex-1">
                        <p className="text-bodyLg text-text-secondary">
                            Pick a suggestion below or type your own question.
                        </p>

                        {/* Capped width keeps the cards from stretching too wide on large screens */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-3xl">
                            {suggestions.map(suggestion => {
                                const Icon = suggestion.icon;
                                return (
                                    <button
                                        key={suggestion.title}
                                        onClick={() => sendPrompt(suggestion.question)}
                                        // md:odd:last:col-span-2: with an odd number of cards, the last one
                                        // spans both columns instead of leaving an empty gap beside it
                                        className="group flex flex-row gap-4 items-start h-full p-5 md:odd:last:col-span-2 text-left bg-white border border-border rounded-xl cursor-pointer transition duration-200 hover:border-gray-300 hover:shadow-md hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                                    >
                                        <div
                                            className={`flex items-center justify-center shrink-0 w-10 h-10 rounded-lg ${suggestion.iconColours}`}
                                        >
                                            <Icon className="w-5 h-5" />
                                        </div>

                                        <div className="flex flex-col gap-1 flex-1">
                                            <span className="text-bodyMd font-semibold text-text-primary">
                                                {suggestion.title}
                                            </span>
                                            <span className="text-bodySm text-text-secondary leading-relaxed">
                                                {suggestion.question}
                                            </span>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}
                {messages.map((message, index) => (
                    <div
                        key={index}
                        className={`max-w-[75%] p-3 rounded-lg text-text-primary ${
                            message.role === 'user'
                                ? 'self-end whitespace-pre-wrap bg-subsection-3 rounded-md border border-subsection-4/50'
                                : 'self-start bg-white rounded-md border border-border'
                        }`}
                    >
                        {message.role === 'model' ? (
                            <Markdown remarkPlugins={[remarkGfm]} components={markdownStyles}>
                                {message.text}
                            </Markdown>
                        ) : (
                            <>{message.text}</>
                        )}
                    </div>
                ))}
                {loading && <p className="self-start text-text-primary/60 animate-pulse">Thinking...</p>}
            </div>
            <div className="flex flex-col gap-1 items-start w-[80%] pb-4">
                <div className="flex flex-col w-full bg-white border border-border rounded-lg px-3 pt-3 pb-1 focus-within:border-subsection-4">
                    <textarea
                        ref={textareaRef}
                        rows={1}
                        value={prompt}
                        onChange={event => setPrompt(event.target.value)}
                        onKeyDown={event => {
                            if (event.key === 'Enter' && !event.shiftKey) {
                                event.preventDefault(); // stop the textarea from adding a new line
                                sendPrompt();
                            }
                        }}
                        placeholder="Ask about the platform, datasets, and visualizations."
                        className="w-full text-bodyMd text-text-primary placeholder:text-gray-200 bg-transparent resize-none max-h-48 overflow-y-auto focus:outline-none"
                    />
                    <div className="flex flex-row gap-2 items-end self-end p-1">
                        <span className="text-bodyXs text-gray-400">Press Shift + Enter to create new line</span>
                        <button
                            onClick={() => sendPrompt()}
                            disabled={loading || prompt === ''}
                            title="Send message"
                            className={`p-2 rounded-md cursor-pointer bg-primary border border-border/50 focus:outline-none group disabled:opacity-50 disabled:cursor-not-allowed w-fit`}
                        >
                            <SendHorizonal className="w-4 h-4 text-white" />
                        </button>
                    </div>
                </div>
                <button
                    onClick={exportChatToMarkdown}
                    disabled={messages.length === 0}
                    title="Export chat as Markdown"
                    className={`text-bodyXs font-bold ${messages.length > 0 ? 'text-primary cursor-pointer' : 'text-gray-400/70 cursor-not-allowed'}`}
                >
                    Download chat
                </button>
            </div>
        </div>
    );
};

export default Assistant;
