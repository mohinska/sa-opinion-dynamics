# Code and plot style

Rules for code and figures in this repo. Goal: the smallest amount of code that covers the assignment, readable top to bottom.

## Code

- Follow the `python-code-style` skill (`~/.claude/skills/python-code-style`). It wins over habit; this file wins over it where they differ.
- Everything lives in one notebook, `opinion_dynamics.ipynb`, as in the course labs (`sa_labs/lab1`, `lab2`). No package, no extra modules until the notebook becomes hard to read.
- First code cell: imports, `plt.rcParams`, one fixed `SEED`, one `rng = np.random.default_rng(SEED)`. Every random number comes from a seeded generator, so a top-to-bottom rerun reproduces every number.
- Functions: type-annotated, one purpose, a short docstring when the name is not enough (state shapes and units, e.g. `opinions: (n_agents,) in [0, 1]`).
- Vectorise with numpy when it stays readable; a plain loop over time steps is fine.
- Names say what they hold: `confidence_left`, `n_agents`, `n_runs`, `max_steps`, not `el`, `n`, `k`.
- Comments explain *why* (paper section, figure number, a choice we made), never what the next line does.
- Formulas in notebook markdown, comments meant for the report, and figure labels are LaTeX: `$\varepsilon$`, `r"$x_i(t)$"` in matplotlib.
- Each experiment section ends with a comparison: our number, the paper's number, agree or not, one sentence why.
- Check before committing: `ruff format --check . && ruff check .` (config in `ruff.toml`).

## Figures

Every figure must be readable at a glance, including on a projected slide.

- **Axes are linear and not rescaled by default.** Opinion axes are fixed to `[0, 1]`; counts and frequencies start at 0. No autoscaled crop that exaggerates a difference.
- **Log scale only when justified, and only after asking Maryna first** (e.g. a heatmap whose values span several orders of magnitude). Say in the caption that the scale is logarithmic.
- Every axis has a label with the quantity in words: `opinion`, `time step`, `confidence ε`, `number of clusters`, `share of agents`.
- Title or caption states the parameters: `ε`, number of agents, number of runs, start profile (random or regular).
- Font size ≥ 12, line width ≥ 1.5, no more than ~5 series per panel. Top and right spines off.
- Colour: colourblind-safe. Opinion-coloured trajectories use `viridis` (the paper used a rainbow; we do not copy it). The same `ε` keeps the same colour in every figure.
- Averages over runs show spread: a 95 % CI band or error bars, and the caption says over how many runs.
- Prefer a 2D heatmap to a 3D surface (paper Fig. 3, Fig. 11): 3D hides values behind peaks.
- Put the paper's figure and ours side by side in the report, with matching axes and ranges, so the comparison is direct.
- Export: `fig.savefig("docs/report/figures/<name>.png", dpi=200, bbox_inches="tight")`.
