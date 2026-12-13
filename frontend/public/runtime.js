
/* AgentMesh browser runtime. Load with <script src="/runtime.js"></script>. */
(function (global) {
  const API = "/api";
  async function request(path, options) {
    const response = await fetch(path, {
      headers: { "Content-Type": "application/json", ...(options && options.headers || {}) },
      ...options
    });
    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`AgentMesh request failed (${response.status}): ${detail}`);
    }
    return response.json();
  }
  global.AgentMesh = Object.freeze({
    discover: () => request(`${API}/discover`),
    communicate: (agentId, message) => request(`${API}/communicate`, {
      method: "POST", body: JSON.stringify({ agent_id: agentId, message })
    }),
    orchestrate: (task) => request(`${API}/orchestrate`, {
      method: "POST", body: JSON.stringify({ task })
    }),
    verify: (agentId) => request(`${API}/verify`, {
      method: "POST", body: JSON.stringify({ agent_id: agentId })
    })
  });
})(window);
