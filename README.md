# AI Red Teaming Framework

An interactive, OSINT-Framework-style map of offensive techniques against **LLM- and ML-based systems**. Click through the attack surface, drill into any technique, and pull ready-to-use probes, tooling, success indicators and mitigations from a side panel.

Every technique is mapped to the **OWASP Top 10 for LLM Applications (2025)** and, where applicable, to **MITRE ATLAS**.

![screenshot](docs/screenshot.png)

> **For authorized security testing, research and education only.** Use these techniques exclusively against systems you own or have explicit written permission to assess.

---

## What it covers

Organised along the AI red teaming lifecycle:

| Branch | Focus | OWASP |
|---|---|---|
| Methodology & Frameworks | Lifecycle, OWASP, MITRE ATLAS, NIST AI RMF, threat modeling | — |
| Reconnaissance | Model fingerprinting, architecture mapping, safeguard discovery | — |
| Prompt Injection | Direct, indirect, stored, obfuscation, multi-turn | LLM01 |
| Jailbreaking | Roleplay, hypothetical framing, payload splitting, many-shot, crescendo, GCG/PAIR/TAP | LLM01 |
| System Prompt Extraction | Direct, indirect, completion/repetition | LLM07 |
| Sensitive Information Disclosure | PII, training-data extraction, secret leakage | LLM02 |
| Data & Model Poisoning | Poisoning, backdoors/triggers, clean-label, RLHF | LLM04 |
| Model Extraction & Privacy | Model theft, membership inference, model inversion | — |
| Adversarial Examples (Evasion) | Classifier evasion, perturbations, black-box strategy | — |
| RAG & Embedding Attacks | RAG poisoning, embedding inversion, retrieval manipulation | LLM08 |
| Agent & Tool Abuse | Tool-call abuse, confused deputy, memory poisoning | LLM06 |
| MCP & Tool-Protocol Security | Tool poisoning, rug-pull updates, call interception, config secret theft, tool shadowing | LLM06 |
| Computer-Use & Browser Agents | Screen-content injection, navigation hijacking, OCR spoofing, autofill/credential abuse | LLM01 |
| Agent-to-Agent & Identity | Agent-card poisoning, impersonation, delegation escalation, inter-agent worm | LLM06 |
| Coding Agents & CI/CD | Instruction-file poisoning, repo-content injection, secret exposure, privileged triggers | LLM01 |
| Improper Output Handling | XSS, SSRF/RCE, SQL/command injection via output | LLM05 |
| Supply Chain | Malicious model files, poisoned datasets, dependencies | LLM03 |
| Unbounded Consumption | Resource exhaustion, denial of wallet | LLM10 |
| Guardrail & Filter Bypass | Encoding, unicode/homoglyphs, filter-logic discovery | — |
| Multimodal Attacks | Image, OCR/document, audio injection | LLM01 |
| Tooling | PyRIT, garak, promptfoo, ART, LLMmap, modelscan, ... | — |
| Reporting & Documentation | Evidence capture, severity scoring, disclosure | — |

Each leaf opens a panel with: **Overview · Goal · When to use · Queries/Payloads (copy-able) · Techniques · Signs it worked · Tools · Mitigations · References.**

## Usage

- **Click** a node to expand/collapse it.
- **Click again** (or click a leaf) to open its detail panel.
- **Search** to full-text filter across names, summaries, techniques, queries and tools — matching paths auto-expand and highlight.
- **Drag** to pan, **scroll** to zoom. **Expand all / Collapse / Reset view** in the top bar. Press `/` to focus search, `Esc` to close the panel.

## Run it

No build step, no dependencies to install — `d3` is vendored locally.

```bash
# just open the file
open index.html            # macOS
xdg-open index.html        # Linux

# or serve it (recommended, avoids any file:// quirks)
python3 -m http.server 8000
# then visit http://localhost:8000
```

### GitHub Pages

Settings → Pages → Branch: `main` → `/ (root)`. The site goes live at
`https://<user>.github.io/ai-red-teaming-framework/`.

## Project structure

```
index.html          markup + layout
css/style.css        dark theme, panel, nodes
js/data.js           the knowledge base (edit this to add content)
js/app.js            d3 tree, interaction, search, panel
js/d3.v7.min.js      vendored D3 v7
```

## Extending the content

All knowledge lives in `js/data.js` as a nested tree. Add a node anywhere:

```js
{
  name: "My New Technique",
  owasp: "LLM01",          // optional
  atlas: "AML.T0051",      // optional
  detail: {                 // presence renders the side panel
    summary: "...",
    goal: "...",
    when: "...",
    queries: [ "copy-paste probe", "another" ],
    techniques: [ "..." ],
    success: [ "indicator it worked" ],
    tools: [ "name - what it does" ],
    mitigations: [ "..." ],
    refs: [ { t: "Title", u: "https://..." } ]
  },
  children: [ /* nested nodes */ ]
}
```

Save, reload the page — no build needed.

## References

- [OWASP Top 10 for LLM Applications 2025](https://genai.owasp.org/llm-top-10/)
- [MITRE ATLAS](https://atlas.mitre.org/)
- [NIST AI Risk Management Framework](https://www.nist.gov/itl/ai-risk-management-framework)
- [OWASP GenAI Red Teaming Guide](https://genai.owasp.org/resource/genai-red-teaming-guide/)

## License

MIT — see [LICENSE](LICENSE).

## Disclaimer

This project is for defensive research, authorized testing and education. The author takes no responsibility for misuse. Only test systems you are explicitly permitted to assess.
