import { useTranslations } from "next-intl";
import { getAvatar } from "@/lib/avatars";

export type AvatarSize = "xs" | "sm" | "md" | "lg";
const PX: Record<AvatarSize, number> = { xs: 24, sm: 32, md: 64, lg: 112 };

/** Avatar de perfil: o GIF dentro de uma moldura quadrada. `id` nulo ou desconhecido = o padrão. */
export function Avatar({ id, size = "md", className }: { id: string | null | undefined; size?: AvatarSize; className?: string }) {
  const a = getAvatar(id);
  const px = PX[size];
  return (
    <span className={`avatar avatar-${size} ${className ?? ""}`} title={a.name}>
      {/* eslint-disable-next-line @next/next/no-img-element -- GIF animado, next/image não anima */}
      <img src={a.gif.src} width={px} height={px} alt="" loading="lazy" className="pixelated" />
    </span>
  );
}

/* Convidado: silhueta pixel art com "?" dourado, nas cores do site (20x20, sem imagem externa). */
const GUEST_ROWS = [
  "....................",
  ".......oooooo.......",
  ".....oobbbbbboo.....",
  "....obbbbqqbbbbo....",
  "....olbbqbbqbbbo....",
  "...olbbbbbbqbbbbo...",
  "...olbbbbbqbbbbbo...",
  "...obbbbbbqbbbbbo...",
  "...obbbbbbbbbbbbo...",
  "....obbbbbqbbbbo....",
  "....obbbbbbbbbbo....",
  ".....oobbbbbboo.....",
  ".......oooooo.......",
  "....oooobbbboooo....",
  "..oolbbbbbbbbbbboo..",
  ".olbbbbbbbbbbbbbbbo.",
  ".olbbbbbbbbbbbbbbbo.",
  "olbbbbbbbbbbbbbbbbbo",
  "olbbbbbbbbbbbbbbbbbo",
  "olbbbbbbbbbbbbbbbbbo",
];
const GUEST_COLORS: Record<string, string> = { o: "#0a0614", b: "#5c4a90", l: "#8a76c4", q: "#ffd21f" };
// estrelas do fundo, como o céu do site
const GUEST_STARS: [number, number, string][] = [
  [2, 2, "#fff"],
  [17, 3, "#ffff99"],
  [1, 9, "#99ccff"],
  [18, 10, "#fff"],
];
const GUEST_PATHS = new Map<string, string>();

function addGuestPixel(x: number, y: number, color: string) {
  GUEST_PATHS.set(color, `${GUEST_PATHS.get(color) ?? ""}M${x} ${y}h1v1h-1z`);
}

for (const [x, y, color] of GUEST_STARS) addGuestPixel(x, y, color);
GUEST_ROWS.forEach((row, y) => {
  for (let x = 0; x < row.length; x++) {
    const color = GUEST_COLORS[row[x]];
    if (color) addGuestPixel(x, y, color);
  }
});

/** Avatar de quem não entrou: genérico, sem ser nenhum personagem. */
export function GuestAvatar({ size = "md", className }: { size?: AvatarSize; className?: string }) {
  const t = useTranslations("posts");
  const px = PX[size];
  return (
    <span className={`avatar avatar-${size} ${className ?? ""}`} title={t("guest")}>
      <svg viewBox="0 0 20 20" width={px} height={px} shapeRendering="crispEdges" aria-hidden="true">
        <rect width="20" height="20" fill="#171028" />
        {Array.from(GUEST_PATHS, ([fill, d]) => (
          <path key={fill} fill={fill} d={d} />
        ))}
      </svg>
    </span>
  );
}
