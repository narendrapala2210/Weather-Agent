document.addEventListener("DOMContentLoaded", () => {
  const chatMessages = document.getElementById("chat-messages");
  const chatForm = document.getElementById("chat-form");
  const userInput = document.getElementById("user-input");
  const sendBtn = document.getElementById("send-btn");
  const ollamaStatus = document.getElementById("ollama-status");
  const metaModel = document.getElementById("meta-model");
  const btnMetric = document.getElementById("btn-metric");
  const btnImperial = document.getElementById("btn-imperial");

  let currentUnits = "metric";

  // Check backend health
  async function checkHealth() {
    try {
      const res = await fetch("/api/health");
      const data = await res.json();

      if (data.ollama?.reachable) {
        ollamaStatus.innerHTML = `
          <span class="status-dot live"></span>
          <span class="badge-text">Ollama: ${data.ollama.defaultModel}</span>
        `;
        if (metaModel) metaModel.textContent = `Ollama (${data.ollama.defaultModel})`;
      } else {
        ollamaStatus.innerHTML = `
          <span class="status-dot warning"></span>
          <span class="badge-text">India Fallback Engine Active</span>
        `;
        if (metaModel) metaModel.textContent = `India Weather Engine (IST)`;
      }
    } catch (err) {
      ollamaStatus.innerHTML = `
        <span class="status-dot error"></span>
        <span class="badge-text">API Offline</span>
      `;
    }
  }

  checkHealth();

  // Unit switcher
  btnMetric.addEventListener("click", () => {
    currentUnits = "metric";
    btnMetric.classList.add("active");
    btnImperial.classList.remove("active");
  });

  btnImperial.addEventListener("click", () => {
    currentUnits = "imperial";
    btnImperial.classList.add("active");
    btnMetric.classList.remove("active");
  });

  // Prompt chips click handler
  document.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const prompt = chip.getAttribute("data-prompt");
      if (prompt) {
        userInput.value = prompt;
        sendMessage(prompt);
      }
    });
  });

  // Form submission
  chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const message = userInput.value.trim();
    if (!message) return;
    sendMessage(message);
  });

  // Handle enter key without shift
  userInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      chatForm.dispatchEvent(new Event("submit"));
    }
  });

  async function sendMessage(text) {
    userInput.value = "";
    sendBtn.disabled = true;

    // Render User message
    appendUserMessage(text);

    // Render Temporary Thinking Bubble
    const thinkingElement = appendThinkingMessage();
    scrollToBottom();

    try {
      const response = await fetch("/api/agent/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          units: currentUnits,
        }),
      });

      const result = await response.json();
      thinkingElement.remove();

      if (!result.success) {
        appendAgentMessage({
          message: `⚠️ **Error:** ${result.error?.message || "Failed to process query."}`,
          trace: [],
          widgetData: {},
        });
      } else {
        appendAgentMessage(result.data);
      }
    } catch (err) {
      thinkingElement.remove();
      appendAgentMessage({
        message: `⚠️ **Network Error:** Could not reach server. Details: ${err.message}`,
        trace: [],
        widgetData: {},
      });
    } finally {
      sendBtn.disabled = false;
      userInput.focus();
      scrollToBottom();
    }
  }

  function appendUserMessage(text) {
    const msgDiv = document.createElement("div");
    msgDiv.className = "message user-message";
    msgDiv.innerHTML = `
      <div class="msg-avatar">👤</div>
      <div class="msg-body">${escapeHtml(text)}</div>
    `;
    chatMessages.appendChild(msgDiv);
  }

  function appendThinkingMessage() {
    const msgDiv = document.createElement("div");
    msgDiv.className = "message agent-message";
    msgDiv.innerHTML = `
      <div class="msg-avatar">🤖</div>
      <div class="msg-body">
        <span style="color: var(--accent-cyan); display: inline-flex; align-items: center; gap: 8px;">
          <span class="status-dot live"></span> India Weather Agent analyzing telemetry & CPCB NAQI...
        </span>
      </div>
    `;
    chatMessages.appendChild(msgDiv);
    return msgDiv;
  }

  function appendAgentMessage(data) {
    const msgDiv = document.createElement("div");
    msgDiv.className = "message agent-message";

    let traceHtml = "";
    if (data.trace && data.trace.length > 0) {
      const stepsHtml = data.trace
        .map((step) => {
          let tagClass = "thought";
          let label = "THOUGHT";
          let detail = step.message || "";

          if (step.type === "tool_call") {
            tagClass = "tool";
            label = "TOOL CALL";
            detail = `${step.name}(${JSON.stringify(step.input || {})})`;
          } else if (step.type === "tool_result") {
            tagClass = "result";
            label = "OBSERVATION";
            detail = `Retrieved data for ${step.name}`;
          } else if (step.type === "fallback") {
            tagClass = "thought";
            label = "INDIA ENGINE";
            detail = step.message || "";
          } else if (step.type === "guardrail") {
            tagClass = "thought";
            label = "DOMAIN GUARD";
            detail = step.message || "";
          }

          return `
            <div class="trace-step">
              <span class="trace-tag ${tagClass}">${label}</span>
              <span>${escapeHtml(detail)}</span>
            </div>
          `;
        })
        .join("");

      traceHtml = `
        <div class="trace-accordion">
          <div class="trace-header" onclick="this.nextElementSibling.style.display = this.nextElementSibling.style.display === 'none' ? 'flex' : 'none'">
            <span>🧠 Agent Reasoning Trace (${data.trace.length} steps)</span>
            <span>▼</span>
          </div>
          <div class="trace-content" style="display: none;">
            ${stepsHtml}
          </div>
        </div>
      `;
    }

    let widgetHtml = "";

    // 1. Current Weather Widget
    if (data.widgetData?.currentWeather && data.widgetData.currentWeather.length > 0) {
      const rep = data.widgetData.currentWeather[0];
      widgetHtml += `
        <div class="weather-card">
          <div class="weather-header">
            <span class="weather-city">📍 ${escapeHtml(rep.location)}</span>
            <span class="weather-condition">${rep.current.weatherEmoji} ${escapeHtml(rep.current.conditionText)}</span>
          </div>
          <div class="weather-metrics">
            <div class="metric-box">
              <div class="metric-label">Temp</div>
              <div class="metric-val">${rep.current.temperature}${rep.units.temperature}</div>
            </div>
            <div class="metric-box">
              <div class="metric-label">Feels Like</div>
              <div class="metric-val">${rep.current.apparentTemperature}${rep.units.temperature}</div>
            </div>
            <div class="metric-box">
              <div class="metric-label">Wind</div>
              <div class="metric-val">${rep.current.windSpeed} ${rep.units.windSpeed}</div>
            </div>
            <div class="metric-box">
              <div class="metric-label">Humidity</div>
              <div class="metric-val">${rep.current.relativeHumidity}%</div>
            </div>
          </div>
        </div>
      `;
    }

    // 2. Air Quality Widget (CPCB NAQI)
    if (data.widgetData?.airQuality && data.widgetData.airQuality.length > 0) {
      const aqiRep = data.widgetData.airQuality[0];
      const cur = aqiRep.current;
      widgetHtml += `
        <div class="weather-card" style="border-left: 4px solid var(--accent-cyan); margin-top: 10px;">
          <div class="weather-header">
            <span class="weather-city">💨 Air Quality: ${escapeHtml(aqiRep.location)}</span>
            <span class="weather-condition" style="color: var(--accent-cyan);">CPCB NAQI: ${cur.cpcbAqi}</span>
          </div>
          <div class="weather-metrics">
            <div class="metric-box">
              <div class="metric-label">CPCB NAQI</div>
              <div class="metric-val">${cur.cpcbAqi}</div>
            </div>
            <div class="metric-box">
              <div class="metric-label">PM2.5</div>
              <div class="metric-val">${cur.pm2_5} µg/m³</div>
            </div>
            <div class="metric-box">
              <div class="metric-label">PM10</div>
              <div class="metric-val">${cur.pm10} µg/m³</div>
            </div>
            <div class="metric-box">
              <div class="metric-label">Category</div>
              <div class="metric-val" style="font-size: 0.95rem;">${escapeHtml(cur.cpcbCategory || cur.aqiCategory)}</div>
            </div>
          </div>
        </div>
      `;
    }

    const formattedMessage = formatMarkdown(data.message || "");

    msgDiv.innerHTML = `
      <div class="msg-avatar">🤖</div>
      <div class="msg-body">
        ${traceHtml}
        ${widgetHtml}
        <div class="agent-text" style="margin-top: 10px;">${formattedMessage}</div>
      </div>
    `;

    chatMessages.appendChild(msgDiv);
  }

  function formatMarkdown(text) {
    let html = escapeHtml(text);
    // Bold
    html = html.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
    // Headers
    html = html.replace(/^### (.*$)/gim, "<h3>$1</h3>");
    html = html.replace(/^#### (.*$)/gim, "<h4>$1</h4>");
    // Lists
    html = html.replace(/^\* (.*$)/gim, "<li>$1</li>");
    html = html.replace(/^- (.*$)/gim, "<li>$1</li>");
    // Blockquotes
    html = html.replace(/^> (.*$)/gim, "<blockquote style='border-left: 3px solid var(--accent-cyan); padding-left: 8px; margin: 8px 0;'>$1</blockquote>");
    // Newlines to <br>
    html = html.replace(/\n/g, "<br />");
    return html;
  }

  function escapeHtml(str) {
    if (!str) return "";
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function scrollToBottom() {
    requestAnimationFrame(() => {
      chatMessages.scrollTop = chatMessages.scrollHeight;
    });
    setTimeout(() => {
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }, 60);
  }
});
