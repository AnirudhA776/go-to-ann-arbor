# Michigan Game Day and Tailgate Quests

## Goal
Add a daily Michigan versus Ohio State football event at Michigan
Stadium, three pregame tailgate quests, an interactive NPC named Ani,
and a permanent maize-and-blue car reward.

## Player Experience
1. Between 10:00 AM and noon Ann Arbor time, the Pioneer tailgate
   appears at the southwest corner of W Stadium Blvd and S Main St;
   the other two appear near U-M Golf Course and Burns Park.
2. Each tailgate has recognizable Michigan-themed tents, fans,
   decorations, and a reachable checkpoint.
3. Visiting each checkpoint on foot or in a vehicle marks progress
   from 0/3 to 3/3.
4. After visiting all three, the player approaches Ani near the
   Big House on foot and presses E to interact.
5. Ani unlocks a Michigan-blue car with a visible maize accent.
6. Quest progress and the reward persist after reloading.
7. Between noon and 3:30 PM, Michigan plays Ohio State in the Big
   House in front of a large crowd.
8. The game uses simple scripted plays and 11 recognizable players
   per team, not realistic football AI.
9. The score progresses to Michigan 70, Ohio State 0 at 3:30 PM.
10. A clear FINAL 70-0 result remains visible after the game.

## Time and Testing
Use America/Detroit local time. Tailgates run from 10:00 to 12:00,
and the football game from 12:00 to 15:30 every day.

Add a Game Day Preview control with Auto, ALL, pregame, live game,
and final states. Auto follows the daily Ann Arbor schedule. ALL
keeps every Game Day feature available together at any hour: tailgate
checkpoints, Ani and the reward interaction, stadium action, and a
visible FINAL 70-0 result. This allows full quest and event testing
24/7 without waiting for clock time. Individual preview states show
their respective phases. Preview must not change the rest of the
game's clock or lighting.

Only ALL preview shows Reset Quest. It asks for confirmation before
clearing the three Game Day visits and the permanent car unlock flag.
If the current car still has the Michigan reward look, reset restores
its default maize sports paint and saves that look. Other cars and all
unrelated progress stay untouched. A player standing in a checkpoint
must leave and re-enter it before that visit counts again.

Keep completed tailgate visits across days. The car reward stays
unlocked permanently. The football event repeats daily.

## Technical Plan
- Add a self-contained Web/js/michigan-game-day.js module.
- Integrate it into Web/js/main.js with initialization, updates,
  and cleanup.
- Use Web/index.html and Web/css/style.css for a compact HUD.
- Reuse city-config.js and golf-course data for locations.
- Reuse stadium-shape.js and landmarks.js for Michigan Stadium.
- Use town-clock.js for local event scheduling.
- Use existing car restyle logic for the reward.
- Use Lamp save() and load() for persistent quest state.
- Favor instanced or low-poly geometry for spectators and players.
- Place tents and NPCs on accessible ground, avoiding roads,
  buildings, and active golf surfaces.
- Avoid breaking existing travel modes, golf, fishing, or maps.

## Implementation Slices
1. Tailgate locations, time phases, preview, quest progress and HUD.
2. Ani NPC interaction, two-tone car reward, and persistence.
3. Stadium spectators, simplified Michigan/Ohio State players,
   scripted action and deterministic 70-0 scoreboard.
4. Browser testing, syntax checks, performance and bug fixes.

## Acceptance Criteria
- All three tailgates appear during the correct hours.
- All three locations can be visited and tracked reliably.
- Ani is visible and can be interacted with on foot.
- The reward visibly uses both Michigan blue and maize.
- The reward persists after refresh.
- Stadium spectators and 22 scripted players appear at game time.
- The score ends at exactly Michigan 70, Ohio State 0.
- Preview mode can demonstrate each event phase immediately, and ALL
  can demonstrate every Game Day feature together at any hour.
- Auto mode still follows the daily Ann Arbor schedule after preview.
- Reset Quest appears only in ALL, confirms first, clears Game Day
  visits and the unlock flag, and restores default paint only on the
  Michigan reward car.
- The game remains playable without major performance regression.
- Existing movement, vehicles, map, golf and fishing keep working.

## Scope Limits
No full football engine, intelligent opponents, realistic tackling,
or individually simulated 100,000-person crowd. If time is limited,
prioritize the complete tailgate quest, Ani reward, stadium crowd,
and scoreboard over sophisticated player animations.

## Submission
Commit this design before implementation. Open a draft PR titled
"Michigan Game Day and Tailgate Quests". Complete and test the
feature, mark the PR Ready for review, and upload the session ZIP
created by collect-sessions.py to Canvas.
