/**
 * Shared SSE (Server-Sent Events) manager with auto-reconnect and exponential backoff.
 * Ensures a single connection is shared across the app instead of multiple listeners.
 */

type SSECallback = (data: { type: string; [key: string]: unknown }) => void;

class SSEManager {
  private eventSource: EventSource | null = null;
  private callbacks = new Set<SSECallback>();
  private reconnectAttempts = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private maxReconnectDelay = 30_000; // 30 seconds max
  private baseReconnectDelay = 1_000; // 1 second base
  private isDestroyed = false;

  private connect() {
    if (this.isDestroyed) return;
    if (this.eventSource?.readyState === EventSource.OPEN) return;

    try {
      this.eventSource = new EventSource('/api/realtime');

      this.eventSource.onopen = () => {
        // Reset reconnect attempts on successful connection
        this.reconnectAttempts = 0;
      };

      this.eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.callbacks.forEach(cb => {
            try { cb(data); } catch (err) {
              console.error('SSE callback error:', err);
            }
          });
        } catch {
          // Ignore malformed messages
        }
      };

      this.eventSource.onerror = () => {
        // EventSource auto-closes on error; schedule reconnect
        this.eventSource?.close();
        this.eventSource = null;
        this.scheduleReconnect();
      };
    } catch {
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect() {
    if (this.isDestroyed) return;
    if (this.reconnectTimer) return;

    const delay = Math.min(
      this.baseReconnectDelay * Math.pow(2, this.reconnectAttempts),
      this.maxReconnectDelay
    );
    this.reconnectAttempts++;

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  subscribe(callback: SSECallback): () => void {
    this.callbacks.add(callback);

    // Start connection on first subscriber
    if (this.callbacks.size === 1) {
      this.connect();
    }

    // Return unsubscribe function
    return () => {
      this.callbacks.delete(callback);
      // Close connection when no subscribers remain
      if (this.callbacks.size === 0) {
        this.disconnect();
      }
    };
  }

  private disconnect() {
    this.eventSource?.close();
    this.eventSource = null;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  destroy() {
    this.isDestroyed = true;
    this.disconnect();
    this.callbacks.clear();
  }
}

// Singleton instance shared across the entire app
export const sseManager = new SSEManager();
