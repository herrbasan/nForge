const { ipcRenderer } = require("electron");
const { GatewayClient } = require("../chat-sdk/js/client-sdk.js");

const consoleDiv = document.getElementById("matrix-console");
const inputField = document.getElementById("command-input");
const transmitBtn = document.getElementById("btn-transmit");

function appendMessage(text, role) {
    const msg = document.createElement("div");
    msg.className = `msg ${role}`;
    msg.textContent = text;
    consoleDiv.appendChild(msg);
    consoleDiv.scrollTop = consoleDiv.scrollHeight;
    return msg;
}

// Initialize GatewayClient logic. Note client-sdk might have specifics, wrap inside async.
async function initSwarm() {
    try {
        appendMessage("Swarm Client SDK linked.", "system");

        // Assuming GatewayClient exposes connect method targeting 192.168.0.100:3400
        const client = new GatewayClient("http://192.168.0.100:3400"); // Phase A config

        appendMessage("Gateway Client initialized. Awaiting user input.", "system");

        const sendPayload = async () => {
            const val = inputField.value.trim();
            if (!val) return;
            
            appendMessage(val, "human");
            inputField.value = "";
            inputField.disabled = true;
            
            const swarmResponseBubble = appendMessage("Thinking...", "swarm");

            try {
                // Manual JSON-RPC or SDK request
                const response = await fetch("http://192.168.0.100:3400/v1/chat/completions", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        model: "qwen-chat", // Defaulting to highest primary reasoning
                        messages: [{ role: "user", content: val }],
                        temperature: 0.2
                    })
                });

                if (!response.ok) throw new Error("Network Response Code: " + response.status);
                
                const data = await response.json();
                swarmResponseBubble.textContent = data.choices[0].message.content;
            } catch (err) {
                swarmResponseBubble.textContent = "[Error: " + err.message + "]";
                swarmResponseBubble.style.borderColor = "red";
                swarmResponseBubble.style.color = "red";
            } finally {
                inputField.disabled = false;
                inputField.focus();
            }
        };

        transmitBtn.addEventListener("click", sendPayload);
        inputField.addEventListener("keypress", (e) => {
            if (e.key === "Enter") sendPayload();
        });

    } catch(err) {
        appendMessage("Critical Initialization Failure: " + err.message, "system");
    }
}

document.addEventListener("DOMContentLoaded", initSwarm);

