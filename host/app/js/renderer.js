const { ipcRenderer } = window.require("electron");
import { GatewayClient } from "../chat-sdk/js/client-sdk.js";

const consoleDiv = document.getElementById("matrix-console");
const inputField = document.getElementById("command-input");
const transmitBtn = document.getElementById("btn-transmit");

function appendMessage(role) {
    const msg = document.createElement("div");
    msg.className = `msg ${role}`;
    consoleDiv.appendChild(msg);
    consoleDiv.scrollTop = consoleDiv.scrollHeight;
    return msg;
}

function appendHumanMessage(text) {
    const msg = appendMessage("human");
    msg.textContent = text;
}

function createSwarmMarkdownBubble() {
    const msg = appendMessage("swarm");
    const nuiMd = document.createElement("nui-markdown");
    msg.appendChild(nuiMd);
    nuiMd.beginStream();
    return {
        msgElement: msg,
        markdownElement: nuiMd,
        append: (text) => {
            nuiMd.appendChunk(text);
            consoleDiv.scrollTop = consoleDiv.scrollHeight;
        },
        finish: () => {
            nuiMd.endStream();
        }
    };
}

function appendSystemMessage(text) {
    const msg = appendMessage("system");
    msg.textContent = text;
}

async function initSwarm() {
    try {
        appendSystemMessage("Swarm Client SDK linked via ESM.");

        // We use the GatewayClient natively for WebSockets!
        const client = new GatewayClient({ baseUrl: "http://192.168.0.100:3400" });

        appendSystemMessage("Gateway Websocket/REST Client initialized. Awaiting user input.");

        const sendPayload = async () => {
            const val = inputField.value.trim();
            if (!val) return;

            appendHumanMessage(val);
            inputField.value = "";
            inputField.disabled = true;

            const bubble = createSwarmMarkdownBubble();

            try {
                // Perform a streaming request using the SDK
                const stream = client.streamChatIterable({
                    model: "qwen-chat",
                    messages: [{ role: "user", content: val }],
                    temperature: 0.2
                });

                for await (const chunk of stream) {
                    if (chunk.type === 'delta') {
                        bubble.append(chunk.content);
                    }
                }
            } catch (err) {
                bubble.msgElement.style.borderColor = "red";
                bubble.msgElement.style.color = "red";
                bubble.markdownElement.innerHTML = `**[Error]** ${err.message}`;
            } finally {
                bubble.finish();
                inputField.disabled = false;
                inputField.focus();
            }
        };

        transmitBtn.addEventListener("click", sendPayload);
        inputField.addEventListener("keypress", (e) => {
            if (e.key === "Enter") sendPayload();
        });

    } catch(err) {
        appendSystemMessage("Critical Initialization Failure: " + err.message);
