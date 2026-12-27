"use client";

import { createContext, useContext, useState } from "react";

const NoticeContext = createContext<(message: string) => void>(() => {});

/** Shows one short message at the bottom of the page until it is dismissed. */
export const useNotice = () => useContext(NoticeContext);

export function NoticeProvider({ children }: { children: React.ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);

  return (
    <NoticeContext value={setMessage}>
      {children}
      <div className="notice-region" role="status">
        {message && (
          <div className="notice">
            <span>{message}</span>
            <button type="button" className="mini-btn" onClick={() => setMessage(null)}>
              Dismiss
            </button>
          </div>
        )}
      </div>
    </NoticeContext>
  );
}
