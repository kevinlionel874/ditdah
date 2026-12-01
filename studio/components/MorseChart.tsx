import { chartRows } from "@/lib/morse-chart";
import type { ChartRow } from "@/lib/morse-chart";

function Group({ id, title, rows }: { id: string; title: string; rows: ChartRow[] }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h3 id={id} className="text-lg font-semibold">
        {title}
      </h3>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {rows.map(({ char, pattern }) => (
          <li
            key={char}
            className="flex items-center justify-between gap-2 rounded-lg border-2 border-current px-3 py-2"
          >
            <span className="text-2xl font-bold" aria-hidden="true">
              {char}
            </span>
            <span className="font-mono text-2xl tracking-widest" aria-hidden="true">
              {pattern}
            </span>
            <span className="sr-only">
              {char}: {[...pattern].map((c) => (c === "." ? "dit" : "dah")).join(" ")}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Full Morse chart for A–Z and 0–9. A dot is a dit (short), a dash is a dah (long). */
export default function MorseChart() {
  const { letters, digits } = chartRows();
  return (
    <div className="flex flex-col gap-6">
      <Group id="chart-letters" title="Letters" rows={letters} />
      <Group id="chart-digits" title="Numbers" rows={digits} />
    </div>
  );
}
