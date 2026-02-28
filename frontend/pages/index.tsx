"use client";

import { useState, useEffect, useRef } from "react";
import { verifyCaptchaAndGetToken } from "./api/actions";

export default function Home() {
  const [token, setToken] = useState<string | null>(null);
  const [messages, setMessages] = useState<string[]>([]);
  const [status, setStatus] = useState<string>("Waiting for captcha...");
  const wsRef = useRef<WebSocket | null>(null);

  // mock captcha completion
  const handleCaptchaSuccess = async () => {
    setStatus("Verifying captcha and getting token...");
    try {
      const newToken = await verifyCaptchaAndGetToken("success");
      setToken(newToken);
      setStatus("Token acquired! Connecting to Websocket...");
    } catch (e) {
      setStatus("Captcha failed");
      console.error(e);
    }
  };

  useEffect(() => {
    if (!token) return;

    // connect to backend, passing the token in the query string
    const ws = new WebSocket(`ws://127.0.0.1:8000/ws?token=${token}`);
    wsRef.current = ws;

    ws.onopen = () => {
      setStatus("Connected to Robbery Tracker WebSocket!");
    };

    ws.onmessage = (event) => {
      setMessages((prev) => [...prev.slice(-4), event.data]); // keep last 5 messages
    };

    ws.onclose = () => {
      setStatus(
        "Disconnected. A new token (and captcha) is needed to reconnect.",
      );
      // maybe use trust-based token generation here?
      setToken(null); // force user to get a new token to reconnect
    };

    return () => {
      ws.close();
    };
  }, [token]);

  return (
    <div style={{ padding: "2rem", fontFamily: "sans-serif" }}>
      <h1>Robbery Tracker Dashboard</h1>
      <p>
        <strong>Status:</strong> {status}
      </p>

      {!token && (
        <button
          onClick={handleCaptchaSuccess}
          style={{
            padding: "10px",
            background: "blue",
            color: "white",
            cursor: "pointer",
          }}
        >
          Mock: Solve Captcha
        </button>
      )}

      {token && (
        <div
          style={{
            marginTop: "20px",
            padding: "10px",
            border: "1px solid black",
          }}
        >
          <h3>Feed:</h3>
          {messages.map((msg, idx) => (
            <div key={idx} style={{ fontFamily: "monospace" }}>
              {msg}
            </div>
          ))}

          <button
            onClick={() => wsRef.current?.close()}
            style={{
              marginTop: "10px",
              padding: "5px",
              background: "red",
              color: "white",
            }}
          >
            Force Disconnect
          </button>
        </div>
      )}
    </div>
  );
}
