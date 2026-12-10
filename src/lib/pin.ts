// Prototype app lock. The PIN hides the UI from someone glancing at the
// screen; it does NOT encrypt stored data.

export async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(`luna-cycle:${pin}`);
  try {
    const buf = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    // crypto.subtle needs a secure context; fall back to a simple hash.
    let h = 5381;
    for (const b of data) h = ((h << 5) + h + b) >>> 0;
    return `djb2-${h.toString(16)}`;
  }
}
