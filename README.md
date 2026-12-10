# Opinion Dynamics and Bounded Confidence: a replication

![УКУ | Системний аналіз](https://img.shields.io/badge/%D0%A3%D0%9A%D0%A3-%D0%A1%D0%B8%D1%81%D1%82%D0%B5%D0%BC%D0%BD%D0%B8%D0%B9%20%D0%B0%D0%BD%D0%B0%D0%BB%D1%96%D0%B7-257de0)

Agent-based replication of the Hegselmann–Krause bounded confidence model (JASSS, 2002): how the confidence level $\varepsilon$ decides whether a group's opinions end in consensus, polarisation or fragmentation. System Analysis course project, UCU.

## Team

| <img src="https://github.com/mohinska.png?size=80" width="48" alt="mohinska"/> | <img src="https://github.com/partum55.png?size=80" width="48" alt="partum55"/> | <img src="https://github.com/alinabodnarpn.png?size=80" width="48" alt="alinabodnarpn"/> |
|:-:|:-:|:-:|
| Maryna Ohinska | Nazar Mykhailyshchuk | Alina Bodnar |
| [@mohinska](https://github.com/mohinska) | [@partum55](https://github.com/partum55) | [@alinabodnarpn](https://github.com/alinabodnarpn) |

## Paper overview

Hegselmann and Krause ask when a group that keeps exchanging opinions ends in **consensus**, **polarisation** or **fragmentation**.

- **Agents and opinions.** $n$ agents each hold a continuous opinion $x_i \in [0, 1]$.
- **Bounded confidence.** An agent takes seriously only the opinions within distance $\varepsilon$ of its own; everyone else is ignored.
- **Update.** At every step all agents at once move to the mean opinion of the agents they trust (themselves included):

  $$
  x_i(t+1) = \frac{1}{|I_i(t)|} \sum_{j \in I_i(t)} x_j(t), \qquad I_i(t) = \{\, j : |x_i(t) - x_j(t)| \le \varepsilon \,\}
  $$

  The model is deterministic: all randomness is in the start profile.
- **Context.** The paper places this rule in one framework with the linear consensus models (French, DeGroot, Lehrer–Wagner, Friedkin–Johnsen) and proves analytical results for each; Section 4 explores the nonlinear bounded confidence model by simulation.

![Hegselmann–Krause update rule](docs/img/hk-update.png)

### Main results

Setup: 625 agents, uniform random start, 50 runs per $\varepsilon$.

- The confidence level $\varepsilon$ decides the outcome: $\varepsilon = 0.01$ leaves 38 surviving opinions, $\varepsilon = 0.15$ gives two camps, $\varepsilon = 0.25$ gives consensus. The dynamics settles in under 15 steps.
- Walking $\varepsilon$ from 0.01 to 0.4 passes through three phases: plurality → polarity → conformity. Above $\varepsilon \approx 0.4$ the result is always consensus.
- Polarisation comes from the extremes: the outermost agents feel influence from one side only, move inward first and pull their neighbours into two clusters.
- With **asymmetric confidence** ($\varepsilon_l \neq \varepsilon_r$) the final consensus drifts towards the favoured side, and a new, asymmetric type of polarisation appears.

> [!IMPORTANT]
> **Conclusion.** The confidence level $\varepsilon$ alone decides the outcome: as it grows, the group goes from **fragmentation** (many small clusters) to **polarisation** (two camps) to **consensus** (one opinion). A simple local averaging rule, without stubborn or extremist agents, is enough to split a population into camps.

### Why it matters

It is one of the two standard bounded confidence models (with Deffuant–Weisbuch) and a common baseline for later work on polarisation, extremists and social networks.

## Replication plan

- Build the HK model from the paper's description, without the authors' code.
- Replicate the single runs of Fig. 2 ($\varepsilon = 0.01,\ 0.15,\ 0.25$).
- Replicate the $\varepsilon$ sweep of Fig. 3: final opinion distribution and number of clusters vs $\varepsilon$.
- If time allows: asymmetric confidence (Fig. 10–11).
- Conclude whether our results match the paper's, and where and why they differ.

## Project structure

```text
opinion_dynamics.ipynb  # HK model, replication experiments, all figures
paper/                  # original paper (PDF)
summary/                # paper summary, ≤ 2 pages (LaTeX → PDF)
report/                 # model report and replication conclusions (LaTeX → PDF)
report/figures/         # figures exported from the notebook
slides/                 # 5-minute class presentation
docs/code-style.md      # code and plot conventions for this repo
docs/diagrams/          # diagram sources (HTML) → docs/img/ (PNG)
```

## Run

```bash
uv venv && uv pip install -r requirements.txt
uv run jupyter lab opinion_dynamics.ipynb   # run all cells top to bottom
uv run ruff format --check . && uv run ruff check .
```

## Sources

- Hegselmann, R., Krause, U. (2002). [Opinion Dynamics and Bounded Confidence: Models, Analysis and Simulation](https://www.jasss.org/5/3/2.html). *JASSS* 5(3), 2. Local copy: [paper/hegselmann-krause-2002.pdf](paper/hegselmann-krause-2002.pdf).
- [JASSS: Journal of Artificial Societies and Social Simulation](https://www.jasss.org/), where the paper was chosen from.
- Deffuant, G., Neau, D., Amblard, F., Weisbuch, G. (2000). [Mixing beliefs among interacting agents](https://doi.org/10.1142/S0219525900000078). *Advances in Complex Systems* 3, 87–98. The other bounded confidence model.
