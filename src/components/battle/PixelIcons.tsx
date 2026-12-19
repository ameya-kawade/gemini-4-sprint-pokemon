import React from "react";

export function PokeballIcon({
  state,
  size = 14,
}: {
  state: "healthy" | "status" | "fainted" | "empty";
  size?: number;
}) {
  if (state === "empty") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 12 12"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <rect x="3" y="1" width="6" height="1" fill="#405850" opacity="0.45" />
        <rect x="2" y="2" width="1" height="2" fill="#405850" opacity="0.45" />
        <rect x="9" y="2" width="1" height="2" fill="#405850" opacity="0.45" />
        <rect x="1" y="4" width="1" height="4" fill="#405850" opacity="0.45" />
        <rect x="10" y="4" width="1" height="4" fill="#405850" opacity="0.45" />
        <rect x="2" y="8" width="1" height="2" fill="#405850" opacity="0.45" />
        <rect x="9" y="8" width="1" height="2" fill="#405850" opacity="0.45" />
        <rect x="3" y="10" width="6" height="1" fill="#405850" opacity="0.45" />
        <rect x="2" y="5" width="8" height="1" fill="#405850" opacity="0.35" />
      </svg>
    );
  }

  const topColor =
    state === "healthy"
      ? "#F04838"
      : state === "status"
        ? "#F8B828"
        : "#687078";
  const bottomColor = state === "fainted" ? "#485058" : "#F8F8F8";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Outer outline */}
      <rect x="3" y="0" width="6" height="1" fill="#202830" />
      <rect x="2" y="1" width="1" height="1" fill="#202830" />
      <rect x="9" y="1" width="1" height="1" fill="#202830" />
      <rect x="1" y="2" width="1" height="2" fill="#202830" />
      <rect x="10" y="2" width="1" height="2" fill="#202830" />
      <rect x="0" y="4" width="1" height="4" fill="#202830" />
      <rect x="11" y="4" width="1" height="4" fill="#202830" />
      <rect x="1" y="8" width="1" height="2" fill="#202830" />
      <rect x="10" y="8" width="1" height="2" fill="#202830" />
      <rect x="2" y="10" width="1" height="1" fill="#202830" />
      <rect x="9" y="10" width="1" height="1" fill="#202830" />
      <rect x="3" y="11" width="6" height="1" fill="#202830" />

      {/* Top half */}
      <rect x="3" y="1" width="6" height="1" fill={topColor} />
      <rect x="2" y="2" width="8" height="3" fill={topColor} />
      <rect x="1" y="4" width="10" height="1" fill={topColor} />
      <rect x="3" y="2" width="2" height="1" fill="#FFFFFF" opacity="0.55" />

      {/* Center band */}
      <rect x="1" y="5" width="10" height="2" fill="#202830" />

      {/* Bottom half */}
      <rect x="1" y="7" width="10" height="1" fill={bottomColor} />
      <rect x="2" y="8" width="8" height="2" fill={bottomColor} />
      <rect x="3" y="10" width="6" height="1" fill={bottomColor} />

      {/* Center button */}
      <rect x="5" y="5" width="2" height="2" fill="#F8F8F8" />
    </svg>
  );
}

export function PotionIcon({
  variant,
  size = 18,
}: {
  variant: "potion" | "super" | "max";
  size?: number;
}) {
  const body =
    variant === "potion"
      ? "#8858C8"
      : variant === "super"
        ? "#E06848"
        : "#3888E0";
  const cap = variant === "max" ? "#F8D038" : "#F8F8F8";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x="6" y="1" width="4" height="2" fill="#303840" />
      <rect x="7" y="2" width="2" height="2" fill={cap} />
      <rect x="5" y="4" width="6" height="2" fill="#303840" />
      <rect x="6" y="4" width="4" height="2" fill="#C8D8E8" />
      <rect x="4" y="6" width="8" height="8" fill="#303840" />
      <rect x="5" y="7" width="6" height="6" fill={body} />
      <rect x="6" y="8" width="2" height="3" fill="#FFFFFF" opacity="0.4" />
    </svg>
  );
}

export function ReviveIcon({
  variant,
  size = 18,
}: {
  variant: "revive" | "max";
  size?: number;
}) {
  const fill = variant === "max" ? "#F8D848" : "#F8E878";
  const edge = variant === "max" ? "#D87818" : "#C89820";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x="7" y="1" width="2" height="14" fill={edge} />
      <rect x="1" y="7" width="14" height="2" fill={edge} />
      <rect x="4" y="4" width="8" height="8" fill={edge} />
      <rect x="7" y="2" width="2" height="12" fill={fill} />
      <rect x="2" y="7" width="12" height="2" fill={fill} />
      <rect x="5" y="5" width="6" height="6" fill={fill} />
      <rect x="6" y="6" width="2" height="2" fill="#FFFFFF" />
    </svg>
  );
}

export function ThunderBoltSvg({ size = 56 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <polygon
        points="13,1 5,13 11,13 9,23 19,10 13,10"
        fill="#F8E038"
        stroke="#B87010"
        strokeWidth="1.5"
      />
    </svg>
  );
}
