interface NpcSpriteProps {
  src: string;
  alt: string;
  size?: number;
  rounded?: "md" | "lg";
}

export default function NpcSprite({
  src,
  alt,
  size = 48,
  rounded = "lg",
}: NpcSpriteProps) {
  const sheetSize = size * 4;
  return (
    <span
      role="img"
      aria-label={alt}
      className={`pixelated inline-block shrink-0 border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] ${
        rounded === "md" ? "rounded-md" : "rounded-lg"
      }`}
      style={{
        width: size,
        height: size,
        backgroundImage: `url(${src})`,
        backgroundSize: `${sheetSize}px ${sheetSize}px`,
        backgroundPosition: "0 0",
        backgroundRepeat: "no-repeat",
      }}
    />
  );
}
