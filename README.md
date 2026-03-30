# Agent Command Center 🚀

An immersive, high-fidelity office simulation for real-time AI Agent Swarm management. 

![Banner Placeholder](https://via.placeholder.com/920x300.png?text=Agent+Command+Center)

## 🏢 Overview
The **Agent Command Center** is a professional "Mission Control" visualization for managing autonomous AI agent swarms. It allows you to monitor agent thoughts, approve or deny their actions (Human-in-the-Loop), and visually track their status across a 3-zone high-fidelity office environment.

## 🎨 5 Visual Standards
Toggle between 5 distinct themes to match your work environment:
-   **Minimalist**: Clean, geometric silhouettes with pulse nodes.
-   **Holographic (Glassmorphism)**: Dark navy floors with glowing cyan blueprint outlines.
-   **Skeuomorphic**: Realistic wood grain textures and 3D office furniture.
-   **Retro**: 16-bit arcade aesthetics with CRT scanline effects.
-   **Cyberpunk**: Metallic dark plating with neon pink/cyan wires.

## 🚀 Key Features
-   **3-Zone Office**: Operations, Breakroom, and Meeting Room zones with dynamic z-index pathing.
-   **Dynamic Provisioning**: Add or remove desks in real-time.
-   **Human-In-The-Loop**: Integrated approval queue for autonomous agent actions.
-   **API-Agnostic Webhook**: Listen for agent status payloads on port 4711. Works with CrewAI, AutoGen, or custom tools.
-   **Persistence**: Local SQLite logging for thoughts and telemetry.
-   **Secure Secrets**: Native integration with VS Code's SecretStorage.

## 🛠️ Installation
1. Clone the repository:
   ```bash
   git clone [your-repo-url]
   ```
2. Install dependencies:
   ```bash
   npm install
   cd webview && npm install
   ```
3. Run the development environment:
   ```bash
   npm run dev
   ```

## 📜 Webhook API
Agents can send status updates to `http://127.0.0.1:4711/agent/status` using the following JSON schema:

```json
{
  "agentId": "agent-001",
  "name": "ResearchBot",
  "status": "active",
  "role": "Researcher",
  "thought": "Searching for high-fidelity office patterns..."
}
```

## 🤝 Contributing
Contributions are welcome! Please open an issue or submit a pull request.

## 📄 License
MIT License.
