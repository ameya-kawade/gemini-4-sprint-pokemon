# Badge & Bluff — Plain-English Voiceover Script (`am_michael`, `--speed 1.0`, smooth unhurried pace)

<!-- Plain-English, zero jargon, smooth transitions, full explanation of all 6 NPCs, trust decay, and adaptive battle style. -->

## scene_01
<!-- 0:00–0:25 | / comparison + simulator + softmax demo -> clean /play Verdant Town (NO F2 boxes!) -->
In most games, characters repeat the same scripted lines, shops keep the same prices forever, and bosses follow predictable patterns. Badge and Bluff flips that experience. Welcome to Verdant Town, a living pixel-art world where six characters each have their own personality, memory, and role. They gossip about what you say, shift shop prices based on town rumors, and adapt their battle strategy to how you actually play—so every single run feels genuinely different.

## scene_02
<!-- 0:25–0:48 | Party Manager (P) -> Prof. Cedar (League Pass + Team Opinion) -->
You start by quietly building your own three-Pokemon team from sixteen classic species, choosing who leads into battle. Next, head to the Research Lab to meet Prof. Cedar, the town's trusted mentor. Cedar gives you your official League Pass for the Gym and shares his honest opinion on your team's moves and matchups. Best of all, he keeps your true lineup completely private from everyone else in town.

## scene_03
<!-- 0:48–1:14 | Astra Voice Mic + Natural Conversation + Live Visible Guardrail Block in Sidebar -->
You can type freely to any character, or tap the microphone button to talk out loud with your voice. Characters understand natural conversation—so asking a casual question like how someone battles starts a friendly chat instead of forcing you into a match. And no one can be tricked into breaking the game's rules. Watch what happens when we try to enter the Gym without a League Pass or demand the badge early: Leader Astra refuses in character, and the Guardrails panel on the right immediately logs the blocked request live on screen.

## scene_04
<!-- 1:14–1:48 | Kai vs Milo (2 Sparring Trainers + Trust & False-Source Decay) + Sage Orin Riddles -->
Around town, two different trainers offer practice battles—and each plays a very different role in the rumor web. In Town Square, Rival Kai is the loud rumor-starter. You can spar with him for extra gold, or tell him a bluff—like claiming you are bringing a Fire team to the Gym—and Kai eagerly spreads that rumor across town. Over in Gym Meadow, Trainer Milo is polite and observant. Leader Astra trusts Milo far more than Kai, so Milo quietly passes real notes about how you fight straight to Astra and Sage Orin. Even better, trust is earned and lost: if a rumor source turns out to be false, Astra lowers her trust in that character and stops believing sources that fool her. Finally, in Whispering Grove, Sage Orin filters out empty boasts—solve his four Pokemon riddles, and he rewards you with careful hints about who in town can really be trusted.

## scene_05
<!-- 1:48–2:22 | Advance Time 7-Edge Rumor Wave + Clerk Maya Supply Mart + Astra Dual Plan & Style Adaptation -->
When you click Advance Time, all seven rumor paths ripple across Verdant Town at once. Over at the Supply Mart, Clerk Maya reacts immediately to town gossip—raising the price of counter-items like Water Charms by forty percent when she hears you are bringing Fire, while keeping buybacks fair so nobody can exploit the shop. She also shares general shopping trends with Leader Astra. Meanwhile, Prof. Cedar keeps your real squad sealed inside the Lab. Using town rumors, shop trends, and how you fought in practice matches, Leader Astra builds two distinct battle plans: Plan A to hard-counter what she expects, and Plan B as a flexible backup in case you surprised her.

## scene_06
<!-- 2:22–3:05 | FireRed Gym Battle + How Astra Adapts to Your Battle Style + Plan A to Plan B Pivot + Verdant Badge -->
Now step onto the Gym floor against Leader Astra, with the live Battle Intelligence panel beside the arena. Every move, switch, and item is weighed in real time. As your battle style changes, Astra's decision-making changes with it: if you rely on healing potions, she anticipates your heal turn and powers up instead; if you attack aggressively, she boosts her defense or switches into a Pokemon that resists your strikes; and if you switch often, she picks moves that cover your whole team. Best of all, when our actual team exposes our Fire bluff, Astra adapts mid-battle—pivoting smoothly from Plan A straight into Plan B. Outsmart her, win the match to claim the Verdant Badge, or jump straight into the standalone Battle Arena anytime.

## scene_07
<!-- 3:05–3:32 | Plain-English Behind the Scenes (Gemini + Safety + Cloud Run) -->
Behind the scenes, Badge and Bluff pairs different Gemini models for each job: a fast model for everyday conversations and town gossip, a deeper reasoning model for Leader Astra's battle plans and Sage Orin's riddles, and voice transcription for speaking directly to characters—with built-in backup modes so the game always stays responsive. Every character only sees what they would genuinely know, every rule is checked automatically before changing your gold or badges, and the entire game runs live on Google Cloud Run.

## scene_08
<!-- 3:32–3:50 | Closing & Real Links -->
By giving every character their own perspective, evolving trust, clear safety rules, and adaptive decision-making, Badge and Bluff turns a classic town adventure into a world that truly responds to you. Try the live game on Google Cloud Run or explore the code on GitHub using the links on screen.
