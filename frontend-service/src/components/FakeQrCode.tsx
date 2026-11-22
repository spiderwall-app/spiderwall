import { seededRandom } from "@/common/utils/helpers";

function FakeQrCode({ size = 168 }) {
  const grid = 21;
  const cell = size / grid;
  const rand = seededRandom(42);
  const cells = [];
  const isFinder = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c > grid - 8) || (r > grid - 8 && c < 7);

  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      if (isFinder(r, c)) continue;
      if (rand() > 0.56) cells.push([r, c]);
    }
  }

  const finder = (ox: number, oy: number) => (
    <g key={`${ox}-${oy}`}>
      <rect
        x={ox}
        y={oy}
        width={7 * cell}
        height={7 * cell}
        fill="#0f172a"
        rx={2}
      />
      <rect
        x={ox + cell}
        y={oy + cell}
        width={5 * cell}
        height={5 * cell}
        fill="white"
        rx={1}
      />
      <rect
        x={ox + 2 * cell}
        y={oy + 2 * cell}
        width={3 * cell}
        height={3 * cell}
        fill="#0f172a"
        rx={1}
      />
    </g>
  );

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="rounded-xl overflow-hidden"
    >
      <rect width={size} height={size} fill="white" />
      {cells.map(([r, c], i) => (
        <rect
          key={i}
          x={c * cell}
          y={r * cell}
          width={cell}
          height={cell}
          fill="#0f172a"
        />
      ))}
      {finder(0, 0)}
      {finder((grid - 7) * cell, 0)}
      {finder(0, (grid - 7) * cell)}
    </svg>
  );
}

export default FakeQrCode;
