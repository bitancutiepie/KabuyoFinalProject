/**
 * Lightweight in-process Server-Sent Events (SSE) broadcaster.
 *
 * Pushes real-time vehicle availability & hold countdown updates to all
 * connected buyer and admin browsers with zero external dependencies.
 */
const clients = new Set();

function sseHandler(req, res) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  if (typeof res.flushHeaders === 'function') res.flushHeaders();

  res.write(': connected\n\n');
  clients.add(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clients.delete(res);
      clearInterval(heartbeat);
    }
  }, 25000);
  if (heartbeat.unref) heartbeat.unref();

  req.on('close', () => {
    clearInterval(heartbeat);
    clients.delete(res);
  });
}

function broadcast(eventName, payload) {
  if (clients.size === 0) return;
  const data = JSON.stringify(
    Object.assign({ timestamp: new Date().toISOString() }, payload || {})
  );
  const frame = `event: ${eventName}\ndata: ${data}\n\n`;
  for (const res of clients) {
    try {
      res.write(frame);
    } catch {
      clients.delete(res);
    }
  }
}

module.exports = { sseHandler, broadcast, _clients: clients };
