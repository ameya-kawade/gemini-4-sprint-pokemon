import type { EmoteKind } from "@/game/assetKeys";
import type {
  NpcActionOutcome,
  NpcId,
  WorldState,
} from "@/types/game";

function pickVariant<T>(options: readonly T[], seed: number): T {
  return options[Math.abs(seed) % options.length]!;
}

/**
 * Instant static post-action NPC reaction lines interpolated with the
 * completed transaction/action result (no Gemini API call).
 */
export function buildMockActionReaction(
  world: WorldState,
  npcId: NpcId,
  outcome: NpcActionOutcome
): { reply: string; emote: EmoteKind } {
  const goldAfter = outcome.goldAfter ?? world.gold;
  const qty = outcome.quantity ?? 1;
  const itemName = outcome.itemName ?? "item";
  const totalGold = outcome.totalGold ?? 0;
  const variantSeed = Date.now() + goldAfter + (outcome.turns ?? 0);

  switch (outcome.kind) {
    case "BUY_ITEM": {
      const variants = [
        `Pleasure doing business! That's ${qty}x ${itemName} for ${totalGold}G—leaves you with ${goldAfter}G.`,
        `All packed up! ${qty}x ${itemName} came to ${totalGold}G, so you've got ${goldAfter}G left.`,
        `Smart pick! That puts ${qty}x ${itemName} in your bag for ${totalGold}G—you're down to ${goldAfter}G.`,
      ];
      return {
        reply: pickVariant(variants, variantSeed),
        emote: "heart",
      };
    }

    case "SELL_ITEM": {
      const variants = [
        `Bought back ${qty}x ${itemName} for +${totalGold}G. You're up to ${goldAfter}G now!`,
        `Always happy to take spares off your hands—here's +${totalGold}G for ${qty}x ${itemName}.`,
        `Deal! Paid you +${totalGold}G for ${qty}x ${itemName}, bringing you to ${goldAfter}G.`,
      ];
      return {
        reply: pickVariant(variants, variantSeed),
        emote: "question",
      };
    }

    case "APPLY_DISCOUNT":
      return {
        reply:
          "Since you're a regular I trust, Heal Tonics are 15% off for you at the counter!",
        emote: "heart",
      };

    case "SWAP_SQUAD": {
      const teamLabel =
        outcome.newTeam && outcome.newTeam.length > 0
          ? outcome.newTeam.join(", ")
          : world.squad.join(" & ");
      const leadLabel = outcome.leadPokemon
        ? ` Leading with ${outcome.leadPokemon} looks sharp.`
        : "";
      const variants = [
        `Your team is set to ${teamLabel}.${leadLabel} Don't worry—that stays strictly between us.`,
        `Got your lineup updated to ${teamLabel}.${leadLabel} Lab notes never leave this room.`,
      ];
      return {
        reply: pickVariant(variants, variantSeed),
        emote: "heart",
      };
    }

    case "ISSUE_LEAGUE_PASS":
      return {
        reply:
          "There—your League Pass is stamped and official! Head over to the Verdant Gym whenever you're ready.",
        emote: "heart",
      };

    case "GRANT_BADGE":
      return {
        reply:
          "Here's the Verdant Badge—you earned every stitch of it out on that floor.",
        emote: "heart",
      };

    case "RIDDLE_SOLVED":
      return {
        reply: outcome.summary,
        emote: "heart",
      };

    case "BATTLE_RESULT": {
      const playerWon = outcome.winner === "PLAYER";

      if (npcId === "npc-milo") {
        if (playerWon) {
          const prize = outcome.rewardGold ?? 110;
          const variants = [
            `Oh, what a wonderful match! Thank you for teaching me—here's ${prize}G for the practice.`,
            `You really outplayed me out there! Please take ${prize}G—I learned so much watching you battle.`,
            `That was so much fun! Clearly I still have plenty to learn. Take ${prize}G, and thanks for sparring with me.`,
          ];
          return {
            reply: pickVariant(variants, variantSeed),
            emote: "heart",
          };
        }
        const lossVariants = [
          "Oh, I think luck was on my side today! Thank you for such a thoughtful match—I'd love to practice again anytime.",
          "Phew, you kept me on my toes the whole way! Thanks for the friendly battle—let's spar again soon.",
        ];
        return {
          reply: pickVariant(lossVariants, variantSeed),
          emote: "heart",
        };
      }

      if (npcId === "npc-kai") {
        if (playerWon) {
          const prize = outcome.rewardGold ?? 100;
          const variants = [
            `Ugh, alright—you got me this time! Here's your ${prize}G… don't get used to it.`,
            `Fair enough, you take this round! Here's ${prize}G… heh, I caught onto a few of your habits, though.`,
            `Tch, nice one. Take the ${prize}G—next time I'll be ready for the way you fight.`,
          ];
          return {
            reply: pickVariant(variants, variantSeed),
            emote: "alert",
          };
        }
        const lossVariants = [
          "Ha! That round's mine! Tune up your team and come find me when you want a rematch.",
          "Not bad, rookie, but you're gonna need a better plan than that. Come back anytime!",
        ];
        return {
          reply: pickVariant(lossVariants, variantSeed),
          emote: "question",
        };
      }

      // Leader Astra
      if (playerWon) {
        const winVariants = outcome.badgeEarned
          ? [
              "Still sharp as ever! You put up another great fight.",
              "Even after taking the Badge, you haven't lost your edge. Good match!",
              "You keep giving me plenty to think about—well played, champion.",
            ]
          : [
              "That was a real battle—you've proven yourself against my Gym. Ask for the Verdant Badge whenever you're ready!",
              "Well fought—you earned that win fair and square. Just say the word and the Verdant Badge is yours.",
              "You held your own out there and came out on top. Let me know when you want your Verdant Badge.",
            ];
        return {
          reply: pickVariant(winVariants, variantSeed),
          emote: "heart",
        };
      }
      const lossVariants = [
        "Not this time, challenger. Catch your breath, rethink your lineup, and come back when you're ready.",
        "My team held the line today. Adjust your tactics and challenge me again whenever you like.",
      ];
      return {
        reply: pickVariant(lossVariants, variantSeed),
        emote: "alert",
      };
    }

    default:
      return {
        reply: "All set—let me know what you need next!",
        emote: "question",
      };
  }
}
