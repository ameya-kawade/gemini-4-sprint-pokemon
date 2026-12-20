export function getPokemonSpritePaths(type: string, slug: string) {
  const base = `/assets/pokemon/${type}/${slug}`;
  return {
    front: `${base}/front.png`,
    back: `${base}/back.png`,
    icon: `${base}/icon.png`,
  } as const;
}

export const BATTLE_ASSETS = {
  background: "/assets/creatures/battle-bg.png",
  trainers: {
    playerBack: "/assets/battle/trainers/player-back.png",
    astraFront: "/assets/battle/trainers/astra-front.png",
    kaiFront: "/assets/battle/trainers/kai-front.png",
    miloFront: "/assets/battle/trainers/milo-front.png",
  },
  sprites: {
    // Fire
    charizard: getPokemonSpritePaths("fire", "charizard"),
    ninetales: getPokemonSpritePaths("fire", "ninetales"),
    flareon: getPokemonSpritePaths("fire", "flareon"),
    // Water
    poliwrath: getPokemonSpritePaths("water", "poliwrath"),
    lapras: getPokemonSpritePaths("ice", "lapras"),
    horsea: getPokemonSpritePaths("water", "horsea"),
    tentacool: getPokemonSpritePaths("water", "tentacool"),
    // Grass
    bulbasaur: getPokemonSpritePaths("grass", "bulbasaur"),
    venusaur: getPokemonSpritePaths("grass", "venusaur"),
    exeggutor: getPokemonSpritePaths("grass", "exeggutor"),
    // Electric
    raichu: getPokemonSpritePaths("electric", "raichu"),
    electabuzz: getPokemonSpritePaths("electric", "electabuzz"),
    zapdos: getPokemonSpritePaths("electric", "zapdos"),
    // Special / Coverage
    gengar: getPokemonSpritePaths("ghost", "gengar"),
    dragonite: getPokemonSpritePaths("dragon", "dragonite"),
    rhydon: getPokemonSpritePaths("rock", "rhydon"),
  },
  vfx: {
    waterJet: "/assets/battle/vfx/vfx-water-jet.png",
    impact: "/assets/battle/vfx/vfx-impact.png",
    waterSplash: "/assets/battle/vfx/vfx-water-splash.png",
    fireBurst: "/assets/battle/vfx/vfx-fire-burst.png",
    fireWhip: "/assets/battle/vfx/vfx-fire-whip.png",
    healLeaf: "/assets/battle/vfx/vfx-heal-leaf.png",
    scratch: "/assets/battle/vfx/vfx-scratch.png",
  },
  icons: {
    xAttack: "/assets/battle/icons/icon-x-attack.png",
    xDefense: "/assets/battle/icons/icon-x-defense.png",
    xSpeed: "/assets/battle/icons/icon-x-speed.png",
    xSpAtk: "/assets/battle/icons/icon-x-spatk.png",
  },
  audio: {
    click: "/assets/audio/ui-click.ogg",
    confirm: "/assets/audio/ui-confirm.ogg",
    back: "/assets/audio/ui-back.ogg",
    error: "/assets/audio/ui-error.ogg",
    chime: "/assets/audio/ui-chime.ogg",
    open: "/assets/audio/ui-open.ogg",
    close: "/assets/audio/ui-close.ogg",
    question: "/assets/audio/ui-question.ogg",
  },
} as const;
