# Talk notes (5 minutes, ~45 s per slide)

1. **Title.** Groups of people talk and change their minds. Sometimes they agree, sometimes they split into camps. Hegselmann and Krause asked what decides this. We rebuilt their model and checked their results.
2. **Model.** Each person has an opinion from 0 to 1. You listen only to people whose opinion is within $\varepsilon$ of yours, and move to their average. Everyone does this at once, again and again, until nobody moves. The only random thing is the start.
3. **One step.** Here is one person, i. The shaded box is their trust window: the dark dots inside are the people they hear, the hollow ones outside are ignored. They move to the mean of everyone in the box, themselves included. Wider window, more people heard.
4. **Fig. 2.** Same start, three values of $\varepsilon$. Small trust: many small groups. Medium: camps. Large: everyone agrees. The paper got 38, 2 and 1 groups; our average over 50 runs is 38, 2.6 and 1.
5. **Fig. 3.** Now every $\varepsilon$ from 0.01 to 0.40, 50 runs each. Dark means many people end there. Two side camps grow and move inward, then suddenly one group in the middle. From 0.24 every run ends in agreement; the paper says about 0.25.
6. **Fig. 11.** Now people look further to the right than to the left. Your average is always to your right, so the whole group drifts right. With 10 times less trust to the left, the shared opinion ends near 0.9 instead of 0.5. Same as the paper.
7. **Conclusions.** The main results replicate. Two small differences: at 0.15 we often get a third middle group, and some runs take 17 steps instead of under 15. The paper shows one run per setting, so this is run-to-run luck. Takeaway: no extremists are needed for a split; listening only to similar people is enough.
