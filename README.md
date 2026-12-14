# Opinion Dynamics and Bounded Confidence: Paper Replication

![УКУ | Системний аналіз](https://img.shields.io/badge/%D0%A3%D0%9A%D0%A3-%D0%A1%D0%B8%D1%81%D1%82%D0%B5%D0%BC%D0%BD%D0%B8%D0%B9%20%D0%B0%D0%BD%D0%B0%D0%BB%D1%96%D0%B7-e07a2e)

We rebuild the opinion model of Hegselmann and Krause (2002) and check if we get the same results. System Analysis course project, UCU.

## Team

| <img src="https://github.com/mohinska.png?size=80" width="48" alt="mohinska"/> | <img src="https://github.com/partum55.png?size=80" width="48" alt="partum55"/> | <img src="https://github.com/alinabodnarpn.png?size=80" width="48" alt="alinabodnarpn"/> |
|:-:|:-:|:-:|
| Maryna Ohinska | Nazar Mykhailyshchuk | Alina Bodnar |
| [@mohinska](https://github.com/mohinska) | [@partum55](https://github.com/partum55) | [@alinabodnarpn](https://github.com/alinabodnarpn) |

## Paper overview

The paper asks: when does a group agree on one opinion, and when does it split?

> [!NOTE]
> **Why it matters.** It shows that groups can split without anyone being stubborn or extreme. The model is still a standard starting point for studying polarisation.

- **Opinions.** Each of $n$ people holds an opinion $x_i$, a number from 0 to 1.
- **Trust.** A person listens only to people whose opinion is close to their own, within distance $\varepsilon$.
- **Update.** Each step, everyone moves to the average opinion of the people they listen to (including themselves):

$$
x_i(t+1) = \frac{1}{\lvert I_i(t)\rvert} \sum_{j \in I_i(t)} x_j(t), \qquad I_i(t) = \lbrace j : \lvert x_i(t) - x_j(t)\rvert \le \varepsilon \rbrace
$$

Here $I_i(t)$ is the set of people that $i$ listens to. Only the starting opinions are random; after that every step is fixed.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/hk-update-dark.svg">
  <img src="docs/img/hk-update-light.svg" alt="Hegselmann–Krause update rule, animated: agent i hears everyone inside its confidence window and moves to their mean; shown for narrow, wider, wide and one-sided trust" width="100%">
</picture>

### Main results

Setup: 625 people, random starting opinions, 50 runs for each $\varepsilon$.

- $\varepsilon = 0.01$: 38 separate opinions remain.
- $\varepsilon = 0.15$: two groups.
- $\varepsilon = 0.25$: everyone agrees. For $\varepsilon \gt 0.4$ this always happens.
- The split starts at the edges: people with extreme opinions only see neighbours on one side, so they move to the centre first and pull others into two groups.
- If people trust one side more ($\varepsilon_l \neq \varepsilon_r$, left and right distance), the final opinion shifts to that side.

> [!IMPORTANT]
> **Conclusion.** $\varepsilon$ alone decides the outcome. As $\varepsilon$ grows, the group goes from **many small groups** to **two groups** to **one shared opinion**. Simple averaging with close neighbours is enough to split people into camps.

## Replication plan

> [!IMPORTANT]
> Live demo: <kbd><a href="https://mohinska.github.io/sa-opinion-dynamics/">mohinska.github.io/sa-opinion-dynamics</a></kbd>. Watch people change their views step by step, change the settings, download a GIF for slides.

Runs from the demo, 200 people. Left: the crowd on the opinion line; right: each person's opinion step by step.

| $\varepsilon = 0.05$: 8 groups | $\varepsilon = 0.15$: 2 groups |
|:-:|:-:|
| ![HK run with epsilon 0.05: 8 groups](docs/img/hk-eps0.05-n200-together.gif) | ![HK run with epsilon 0.15: 2 groups](docs/img/hk-eps0.15-n200-together.gif) |
| $\varepsilon = 0.32$: **1 group** | $\varepsilon = 0.25$, left trust $\varepsilon_l = 0.3\varepsilon$: 2 groups, shifted right |
| ![HK run with epsilon 0.32: one group](docs/img/hk-eps0.32-n200-together.gif) | ![HK run with epsilon 0.25 and less trust to the left: 2 groups](docs/img/hk-eps0.25-n200-together.gif) |

- Write the model ourselves from the paper's text.
- Replicate Fig. 2, single runs ($\varepsilon = 0.01,\ 0.15,\ 0.25$).
- Replicate Fig. 3: final opinions for $\varepsilon$ from 0.01 to 0.4.
- Replicate Fig. 11: more trust to the right than to the left.
- Compare with the paper: what matches, what doesn't, and why.

## Project structure

```text
opinion_dynamics.ipynb  # HK model, replication experiments, all figures
web/                    # 3D demo site (GitHub Pages): hk.js model + hk.test.mjs, app.js scene
docs/summary/           # paper summary, 2 pages (main.tex → main.pdf)
docs/report/            # model report and replication conclusions (main.tex → main.pdf)
docs/report/figures/    # figures from the notebook
docs/slides/            # 5-minute class presentation (main.tex → main.pdf, talk notes)
docs/img/               # pictures for this README
```

## Run

```bash
uv venv && uv pip install -r requirements.txt
uv run jupyter lab opinion_dynamics.ipynb   # run all cells top to bottom (~3 min), writes the figures
node web/hk.test.mjs                        # JS model matches the notebook
python3 -m http.server -d web 8000          # demo site at http://localhost:8000
```

## Sources

Hegselmann, R., Krause, U. (2002). [Opinion Dynamics and Bounded Confidence: Models, Analysis and Simulation](https://www.jasss.org/5/3/2.html). *JASSS* 5(3), 2.
