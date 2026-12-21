export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BuildingDefinition {
  id: "research-lab" | "league-gym" | "supply-mart";
  name: string;
  /** Full visual bounding box in tile coordinates (inclusive start, exclusive end). */
  tileBounds: { x: number; y: number; width: number; height: number };
  /**
   * Bottom world Y of the non-solid roof overhang.
   * Characters with footY < roofSortY render behind the roof; characters >= roofSortY render in front.
   */
  roofSortY: number;
  /**
   * World-space AABB collision rects tracing ONLY the solid lower wall/base footprint.
   * Angled/octagonal silhouettes use multiple overlapping strips for tight chamfered clearance.
   */
  footprintRects: readonly Rect[];
  /** Green debug/interaction trigger flush with the southern doorway base. */
  doorTrigger: Rect;
}

export const TILE_SIZE = 16;
export const MAP_WIDTH_TILES = 28;
export const MAP_HEIGHT_TILES = 20;
export const WORLD_WIDTH = MAP_WIDTH_TILES * TILE_SIZE;
export const WORLD_HEIGHT = MAP_HEIGHT_TILES * TILE_SIZE;

/**
 * Character sprites are 32x32 with drawn bodies spanning ~17px wide x 30px tall
 * (feet resting at frame row y=30, centered at x=16).
 *
 * Foot-box is 12x11 (~70% of drawn body width, ~37% of drawn height),
 * anchored at bottom-center (footX, footY).
 */
export const CHARACTER_FOOT_BOX = {
  width: 12,
  height: 11,
  offsetX: -6,
  offsetY: -11,
} as const;

/** Tight lower-base hitbox within a 16x16 bush tile (gid=4). */
export const BUSH_TILE_GID = 4;
export const BUSH_HITBOX_OFFSET = {
  x: 2,
  y: 7,
  width: 12,
  height: 8,
} as const;

/** Perimeter border rock/tree tile (gid=13). */
export const BORDER_TILE_GID = 13;

/**
 * Per-building 2.5D footprint definitions measured directly from town-extruded.png.
 * Upper roof overhangs live on the `above_player` layer and are intentionally non-solid.
 */
export const BUILDINGS: readonly BuildingDefinition[] = [
  {
    id: "research-lab",
    name: "Research Lab",
    tileBounds: { x: 3, y: 2, width: 5, height: 5 },
    roofSortY: 5 * TILE_SIZE, // y=80 (rows y=2..4 are roof overhang)
    footprintRects: [
      // Single tight rectangle flush with the wooden lower wall (x=52..124, y=80..112)
      { x: 52, y: 80, width: 72, height: 32 },
    ],
    doorTrigger: { x: 60, y: 112, width: 18, height: 10 },
  },
  {
    id: "league-gym",
    name: "League Gym",
    tileBounds: { x: 17, y: 2, width: 7, height: 7 },
    roofSortY: 6 * TILE_SIZE, // y=96 (rows y=2..5 are dome roof overhang)
    footprintRects: [
      // 3 overlapping horizontal strips approximating the chamfered octagonal glass base:
      // 1. Vertical side walls core (actual pixels x=276..379, y=96..127)
      { x: 276, y: 96, width: 104, height: 32 },
      // 2. Mid-chamfer angled wall strip (actual pixels x=281..374, y=128..135)
      { x: 284, y: 128, width: 88, height: 8 },
      // 3. Bottom front entrance strip (actual pixels x=289..366 -> 293..362, y=136..143)
      { x: 292, y: 136, width: 72, height: 8 },
    ],
    doorTrigger: { x: 316, y: 144, width: 24, height: 10 },
  },
  {
    id: "supply-mart",
    name: "Supply Mart",
    tileBounds: { x: 3, y: 11, width: 5, height: 5 },
    roofSortY: 14 * TILE_SIZE, // y=224 (rows y=11..13 are curved blue roof overhang)
    footprintRects: [
      // Single tight rectangle flush with lower brick/shop wall (x=52..124, y=224..256)
      { x: 52, y: 224, width: 72, height: 32 },
    ],
    doorTrigger: { x: 78, y: 256, width: 20, height: 10 },
  },
] as const;

export function tileToFootPosition(tileX: number, tileY: number): {
  x: number;
  y: number;
} {
  return {
    x: tileX * TILE_SIZE + TILE_SIZE / 2,
    y: (tileY + 1) * TILE_SIZE,
  };
}

export function footToTilePosition(footX: number, footY: number): {
  x: number;
  y: number;
} {
  return {
    x: Math.floor(footX / TILE_SIZE),
    y: Math.floor((footY - 1) / TILE_SIZE),
  };
}

export function getFootBox(footX: number, footY: number): Rect {
  return {
    x: footX + CHARACTER_FOOT_BOX.offsetX,
    y: footY + CHARACTER_FOOT_BOX.offsetY,
    width: CHARACTER_FOOT_BOX.width,
    height: CHARACTER_FOOT_BOX.height,
  };
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

export function rectDistance(a: Rect, b: Rect): number {
  const dx = Math.max(0, a.x - (b.x + b.width), b.x - (a.x + a.width));
  const dy = Math.max(0, a.y - (b.y + b.height), b.y - (a.y + a.height));
  return Math.hypot(dx, dy);
}

export function extractBushColliders(
  groundData: readonly number[],
  mapWidth: number,
  mapHeight: number
): Rect[] {
  const colliders: Rect[] = [];
  for (let ty = 0; ty < mapHeight; ty++) {
    for (let tx = 0; tx < mapWidth; tx++) {
      if (groundData[ty * mapWidth + tx] === BUSH_TILE_GID) {
        colliders.push({
          x: tx * TILE_SIZE + BUSH_HITBOX_OFFSET.x,
          y: ty * TILE_SIZE + BUSH_HITBOX_OFFSET.y,
          width: BUSH_HITBOX_OFFSET.width,
          height: BUSH_HITBOX_OFFSET.height,
        });
      }
    }
  }
  return colliders;
}

export function getWorldBorderColliders(
  mapWidth = MAP_WIDTH_TILES,
  mapHeight = MAP_HEIGHT_TILES
): Rect[] {
  const w = mapWidth * TILE_SIZE;
  const h = mapHeight * TILE_SIZE;
  return [
    { x: 0, y: 0, width: w, height: TILE_SIZE }, // Top border row (y=0)
    { x: 0, y: h - TILE_SIZE, width: w, height: TILE_SIZE }, // Bottom border row (y=19)
    { x: 0, y: 0, width: TILE_SIZE, height: h }, // Left border col (x=0)
    { x: w - TILE_SIZE, y: 0, width: TILE_SIZE, height: h }, // Right border col (x=27)
  ];
}

export function getBuildingColliders(): Rect[] {
  return BUILDINGS.flatMap((b) => [...b.footprintRects]);
}

export interface MoveResolution {
  x: number;
  y: number;
  blockedX: boolean;
  blockedY: boolean;
}

/**
 * Axis-separated AABB movement solver for smooth sliding against walls and chamfered corners.
 * Never allows a foot-box to tunnel or become trapped inside solid rects.
 */
export function resolveEntityMove(
  startX: number,
  startY: number,
  dx: number,
  dy: number,
  solids: readonly Rect[],
  worldWidth = WORLD_WIDTH,
  worldHeight = WORLD_HEIGHT
): MoveResolution {
  let x = startX;
  let y = startY;
  let blockedX = false;
  let blockedY = false;

  const halfW = CHARACTER_FOOT_BOX.width / 2;

  // --- Resolve X axis ---
  if (dx !== 0) {
    let nextX = Math.max(halfW, Math.min(worldWidth - halfW, x + dx));
    let box = getFootBox(nextX, y);
    for (const s of solids) {
      if (rectsOverlap(box, s)) {
        blockedX = true;
        if (dx > 0) {
          nextX = Math.min(nextX, s.x - (CHARACTER_FOOT_BOX.offsetX + CHARACTER_FOOT_BOX.width));
        } else {
          nextX = Math.max(nextX, s.x + s.width - CHARACTER_FOOT_BOX.offsetX);
        }
        box = getFootBox(nextX, y);
      }
    }
    x = nextX;
  }

  // --- Resolve Y axis ---
  if (dy !== 0) {
    let nextY = Math.max(
      CHARACTER_FOOT_BOX.height,
      Math.min(worldHeight, y + dy)
    );
    let box = getFootBox(x, nextY);
    for (const s of solids) {
      if (rectsOverlap(box, s)) {
        blockedY = true;
        if (dy > 0) {
          nextY = Math.min(nextY, s.y - (CHARACTER_FOOT_BOX.offsetY + CHARACTER_FOOT_BOX.height));
        } else {
          nextY = Math.max(nextY, s.y + s.height - CHARACTER_FOOT_BOX.offsetY);
        }
        box = getFootBox(x, nextY);
      }
    }
    y = nextY;
  }

  return { x, y, blockedX, blockedY };
}
