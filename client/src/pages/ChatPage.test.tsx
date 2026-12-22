import { StrictMode } from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  FakeSpeechRecognition,
  installFakeSpeechRecognition,
  removeSpeechRecognition,
} from '../test/fakeSpeechRecognition.ts';
import { ThemeProvider } from '../theme/ThemeProvider.tsx';
import { ChatPage, isNearBottom } from './ChatPage.tsx';

vi.mock('../auth/AuthContext.tsx', () => ({
  useAuth: () => ({ user: { name: 'Student' }, logout: vi.fn() }),
}));

afterEach(() => {
  vi.unstubAllGlobals();
});

it('scrolls to loaded messages without treating the scroll promise as effect cleanup', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url === '/api/conversation') return Response.json({ success: true, data: { conversations: [] } });
    if (url === '/api/conversation/chat-1/messages') {
      return Response.json({
        success: true,
        data: { messages: [{ id: 'message-1', role: 'assistant', content: 'Loaded message' }] },
      });
    }
    throw new Error(`Unexpected request: ${url}`);
  }));
  const scrollIntoView = vi.fn().mockResolvedValue(undefined);
  const original = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollIntoView');
  Object.defineProperty(Element.prototype, 'scrollIntoView', { configurable: true, value: scrollIntoView });

  try {
    const { unmount } = render(
      <StrictMode>
        <MemoryRouter initialEntries={['/chats/chat-1']}>
          <ThemeProvider>
            <Routes>
              <Route path="/chats/:chatId" element={<ChatPage />} />
            </Routes>