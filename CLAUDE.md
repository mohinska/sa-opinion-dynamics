# System Analysis project — ABM replication

## Chosen paper
Hegselmann R., Krause U. (2002). *Opinion Dynamics and Bounded Confidence: Models, Analysis and Simulation.*
JASSS 5(3):2 — https://www.jasss.org/5/3/2.html — local copy: `paper/hegselmann-krause-2002.pdf`.

## How to work here
- **Main rule: keep everything as simple as possible.** Cover every requirement below with the minimum code and text; nothing extra.
- Code and figures follow [docs/code-style.md](docs/code-style.md). Use the `python-code-style` skill for code, `dataviz` before any plot, `latex-report` for summary and report, `diagram-design` only for diagrams that are really needed.
- **Write as short and simple as possible.** Plain words, short sentences. No unexplained terms: if a term is needed, explain it in a few words the first time.
- **Every formula in any explanation (README, summary, report, slides, notebook markdown, chat answers) is written in LaTeX**: `$...$` inline, `$$...$$` for display. Never plain-text or code-formatted math like `ε = 0.15`.
- Figures must be easy to read: linear, unscaled axes by default. **Ask Maryna before using a log scale.**
- Repo layout and run commands: [README.md](README.md). Everything in the repo is written in English.

## Assignment requirements
1. **Paper** — picked from https://www.jasss.org/, must be replicable (agent-based model built independently). Done: Hegselmann–Krause bounded confidence model.
2. **Summary** — max 2 pages: what the paper is about, the model, why it matters, the results.
3. **Own model** — implement the ABM ourselves (not reuse the authors' code), replicate (some) of the paper's results, write a report on it.
4. **Presentation** — 5 minutes in class. Date TBA (probably early December).
5. **Replication conclusions** — mandatory: did we get the same results as the paper? What matches, what differs, why.

## Deliverables
- Summary of the paper (≤ 2 pages)
- Model (source code, runnable)
- Report about the model: how it works, experiments, replicated results, replication conclusions
- 5-min presentation slides

## What to replicate (Section 4 of the paper)
- HK bounded confidence: each agent moves to the mean opinion of all agents within confidence level ε.
- Consensus / polarization / fragmentation as ε varies (number of final clusters vs ε).
- Opinion trajectory plots over time for several ε values.
- Symmetric vs asymmetric confidence (ε_l ≠ ε_r) if time allows.
