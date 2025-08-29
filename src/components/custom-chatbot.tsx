
'use client';

import React, { useState, useEffect, useRef, useActionState } from 'react';
import { Settings, X, Send, Bot, User, Trash2, MessageSquare, Loader2 } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from './ui/card';
import { Input } from './ui/input';
import { useAuth } from '@/hooks/use-auth';
import { continueChat } from '@/lib/actions';
import { cn } from '@/lib/utils';
import type { ChatMessage, ChatState } from '@/lib/types';
import { ScrollArea } from './ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { Label } from './ui/label';

const initialMessages: ChatMessage[] = [
    {
        role: 'assistant',
        content: "Hello! I am your AI-powered Diabetic Retinopathy Assistant. How can I help you?",
        suggestions: ["What are the symptoms?", "How can I prevent DR?", "Treatment options"],
    }
];

export function CustomChatbot() {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [aiProvider, setAiProvider] = useState('gemini'); // 'knowledge' or 'gemini'
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const submitButtonRef = useRef<HTMLButtonElement>(null);
  
  const [state, formAction, isPending] = useActionState<ChatState, FormData>(continueChat, { role: 'assistant', content: null });

  const toggleChat = () => setIsOpen(!isOpen);

  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTo({
        top: scrollAreaRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages]);

  useEffect(() => {
    if (state?.role === 'assistant' && state?.content) {
      setMessages(prev => [...prev, { role: 'assistant', content: state.content as string, suggestions: state.suggestions }]);
    }
  }, [state])

  const handleFormAction = (formData: FormData) => {
    const prompt = formData.get('prompt') as string;
    if (!prompt.trim()) return;

    const userMessage: ChatMessage = { role: 'user', content: prompt };
    setMessages(prev => [...prev, userMessage]);

    const history = messages.map(({suggestions, ...rest}) => rest);
    formData.append("history", JSON.stringify(history));
    formData.append("provider", aiProvider);
    
    formAction(formData);
    setInput('');
  }
  
  const handleSuggestionClick = (suggestion: string) => {
    setInput(suggestion);
    // Use a short timeout to allow React to update the input's value
    // before the form submission is triggered.
    setTimeout(() => {
        submitButtonRef.current?.click();
    }, 0);
  };

  const clearChat = () => {
    setMessages([
        {
            role: 'assistant',
            content: "Chat cleared. I'm ready to help with any questions about diabetic retinopathy!",
            suggestions: ["What are the symptoms?", "How can I prevent DR?", "Treatment options"]
        }
    ]);
  };
  
  if (!user) return null;

  if (!isOpen) {
    return (
      <Button
        onClick={toggleChat}
        className="fixed bottom-4 right-4 h-16 w-16 rounded-full shadow-lg z-50 bg-accent hover:bg-accent/90"
        title="Open DR Assistant"
      >
        <MessageSquare className="h-8 w-8 text-accent-foreground" />
      </Button>
    );
  }

  const lastMessage = messages[messages.length - 1];

  return (
    <>
      <Card className="fixed bottom-4 right-4 w-96 h-[600px] z-50 shadow-xl rounded-xl flex flex-col animate-in slide-in-from-bottom-5 fade-in-50 duration-300">
        <CardHeader className="flex flex-row items-center justify-between p-3 border-b bg-gray-50/50">
          <div className="flex items-center gap-3">
              <div className='p-2 bg-primary/20 rounded-full'>
                   <Bot className="h-6 w-6 text-primary" />
              </div>
            <div className='-space-y-1'>
                <CardTitle className="text-base font-semibold">DR Assistant</CardTitle>
                <p className="text-xs text-muted-foreground">{aiProvider === 'knowledge' ? 'Using Knowledge Base' : 'AI Enhanced'}</p>
            </div>
          </div>
          <div className='flex items-center'>
            <Button variant="ghost" size="icon" onClick={clearChat} className='h-8 w-8' title="Clear Chat"><Trash2 size={16} /></Button>
            <Button variant="ghost" size="icon" onClick={() => setShowSettings(true)} className='h-8 w-8' title="Settings"><Settings size={16} /></Button>
            <Button variant="ghost" size="icon" onClick={toggleChat} className='h-8 w-8' title="Close"><X className="h-5 w-5" /></Button>
          </div>
        </CardHeader>
        
        <CardContent className="flex-1 p-0 overflow-hidden">
          <ScrollArea className="h-full" ref={scrollAreaRef}>
               <div className="p-4 space-y-4">
                  {messages.map((message, index) => (
                      <div
                          key={index}
                          className={cn( "flex gap-2.5 text-sm", message.role === 'user' ? 'justify-end' : 'justify-start' )}
                      >
                           {message.role === 'assistant' && (
                              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                                  <Bot className="w-5 h-5 text-primary" />
                              </div>
                          )}
                          <div className={cn("rounded-lg px-3 py-2 max-w-[85%]", message.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted')}>
                             <div dangerouslySetInnerHTML={{ __html: message.content.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br />') }} />
                          </div>
                      </div>
                  ))}
                  {isPending && (
                       <div className="flex gap-2.5 text-sm justify-start">
                          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                             <Bot className="w-5 h-5 text-primary" />
                          </div>
                          <div className="rounded-lg px-3 py-2 bg-muted flex items-center">
                              <div className="typing-indicator"><span></span><span></span><span></span></div>
                          </div>
                       </div>
                  )}
              </div>
          </ScrollArea>
        </CardContent>

         {lastMessage?.role === 'assistant' && lastMessage.suggestions && lastMessage.suggestions.length > 0 && !isPending && (
            <CardFooter className="p-2 border-t flex flex-col items-start gap-2">
                <p className="text-xs text-muted-foreground px-2">Suggested Questions:</p>
                <div className="flex flex-wrap gap-1.5 px-1">
                {lastMessage.suggestions.map((suggestion, i) => (
                    <Button key={i} size="sm" variant="outline" className="h-auto py-1 px-2.5 text-xs" onClick={() => handleSuggestionClick(suggestion)}>
                    {suggestion}
                    </Button>
                ))}
                </div>
            </CardFooter>
        )}
        
         <CardFooter className="p-2 border-t">
          <form ref={formRef} action={handleFormAction} className="flex w-full items-center gap-2">
            <Input
              name="prompt"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question..."
              className="flex-1"
              disabled={isPending}
            />
            <Button type="submit" size="icon" disabled={isPending || !input.trim()} title="Send">
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
            <button ref={submitButtonRef} type="submit" className="hidden" />
          </form>
        </CardFooter>
      </Card>
      
      <Dialog open={showSettings} onOpenChange={setShowSettings}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Chatbot Settings</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
                <Label>AI Provider</Label>
                <RadioGroup value={aiProvider} onValueChange={setAiProvider}>
                    <div className="flex items-center space-x-2">
                        <RadioGroupItem value="knowledge" id="knowledge" />
                        <Label htmlFor="knowledge" className='font-normal'>
                           <span className='font-medium'>Knowledge Base</span>
                           <p className='text-xs text-muted-foreground'>Fast, curated responses for specific DR questions.</p>
                        </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                        <RadioGroupItem value="gemini" id="gemini" />
                        <Label htmlFor="gemini" className='font-normal'>
                            <span className='font-medium'>AI Enhanced</span>
                            <p className='text-xs text-muted-foreground'>Slower, powerful responses for general health questions.</p>
                        </Label>
                    </div>
                </RadioGroup>
            </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
