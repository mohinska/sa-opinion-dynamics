# Implementation plan

One step = one commit. After each step: short note, push, wait for OK.

| # | Step | Output | Done when |
|:-:|---|---|---|
| 0 | Folder structure and this plan | folders, `docs/plan.md` | pushed |
| 1 | Model | `hk_step`, `run_until_stable`, `count_groups` in the notebook | self-check cell passes |
| 2 | Fig. 2: three single runs | trajectory plot, 3 panels | number of final groups compared with the paper |
| 3 | Fig. 3: sweep over $\varepsilon$ | heatmap of final opinions + groups vs $\varepsilon$ | phase borders compared with the paper |
| 4 | Fig. 11: more trust to the right | same plots for $\varepsilon_l \neq \varepsilon_r$ | shift to one side compared with the paper |
| 5 | Summary | `docs/summary/main.pdf`, ≤ 2 pages | fits in 2 pages |
| 6 | Report | `docs/report/main.pdf` | has replication conclusions |
| 7 | Slides | `docs/slides/`, 5 min | ≤ 6 slides |

## Step details

**1. Model.**
- One step: every agent moves to the mean of agents within $\varepsilon$:
  $x_i(t+1) = \frac{1}{|I_i(t)|} \sum_{j \in I_i(t)} x_j(t)$.
- Run until no opinion changes by more than $10^{-9}$, or 1000 steps.
- Groups: sort final opinions; a new group starts where the gap is $> 10^{-3}$.
- Self-check: $\varepsilon = 0$ changes nothing; $\varepsilon = 1$ gives one group at the mean.

**2. Fig. 2.** 625 agents, one random start, $\varepsilon = 0.01,\ 0.15,\ 0.25$, first 15 steps. Paper: 38 groups, 2 groups, 1 group.

**3. Fig. 3.** $\varepsilon = 0.01, 0.02, \dots, 0.40$, 50 runs each. For each $\varepsilon$: share of agents in each of 100 opinion bins, averaged over runs. Paper: many groups → two groups → one group near $\varepsilon \approx 0.25$. Colour scale: ask before using log.

**4. Fig. 11.** Lines $\varepsilon_l = r\,\varepsilon_r$, $r = 0.9, 0.75, 0.5, 0.1$, as in the paper. Paper: the final opinion moves to the side with more trust.

**5–7.** Summary and report in LaTeX (`latex-report` skill). Slide format: decide at step 7.
