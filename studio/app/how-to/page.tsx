import type { Metadata } from "next";
import Link from "next/link";
import MorseChart from "@/components/MorseChart";

export const metadata: Metadata = {
  title: "How to use DitDah",
  description: "Three ways to type with DitDah, the Studio modes, special codes and a Morse chart.",
};

const focus = "focus:outline-4 focus:outline-offset-4 focus:outline-blue-600";

export default function HowTo() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 p-4 text-lg sm:p-6">
      <h1 className="text-3xl font-bold">How to use DitDah</h1>
      <p>
        <Link href="/" className={`underline ${focus}`}>
          Back to the Studio
        </Link>
      </p>

      <section aria-labelledby="ways" className="flex flex-col gap-3">
        <h2 id="ways" className="text-2xl font-semibold">
          Three ways to type
        </h2>
        <p>
          Morse code uses two signals: a short one (<strong>dit</strong>, written <code>.</code>) and a long
          one (<strong>dah</strong>, written <code>-</code>). Today you can type with the spacebar in the
          Studio. The DitDah device, still a prototype we are building, adds three more ways, so each person
          can pick the input that suits their body.
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <strong>One button.</strong> Use one big button, a foot switch, or any switch with a 3.5 mm plug. A
            short press is a dit and a long press is a dah.
          </li>
          <li>
            <strong>Two switches.</strong> One switch is the dit and the other is the dah. Each press makes
            its own signal, so you never need to time a long press.
          </li>
          <li>
            <strong>Sip and puff.</strong> Breathe through a tube. A sip is a dit and a puff is a dah. Each
            person uses their own mouthpiece; never share one.
          </li>
        </ul>
        <p>
          Pause briefly to finish a letter. Pause longer to start a new word. At the starting speed of 10
          words per minute, a press shorter than a quarter of a second is a dit, a pause of a quarter of a
          second ends the letter, and a pause of 0.6 seconds ends the word. You can change the speed in
          Settings, and the Studio slowly adapts to your own rhythm.
        </p>
      </section>

      <section aria-labelledby="modes" className="flex flex-col gap-3">
        <h2 id="modes" className="text-2xl font-semibold">
          Two modes in the Studio
        </h2>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <strong>Spacebar mode.</strong> No hardware needed. Hold the spacebar as your Morse key: a short
            hold is a dit and a long hold is a dah. The Studio decodes the Morse itself.
          </li>
          <li>
            <strong>Device mode.</strong> For the DitDah device. The device decodes the Morse and types
            ordinary letters, so the Studio just receives them, and the spacebar is a normal space.
          </li>
        </ul>
        <p>
          Switch modes with <strong>Input mode</strong> in Settings. The Studio remembers your choice.
        </p>
      </section>

      <section aria-labelledby="codes" className="flex flex-col gap-3">
        <h2 id="codes" className="text-2xl font-semibold">
          Special codes
        </h2>
        <table className="w-full border-collapse border-2 border-current text-left">
          <caption className="sr-only">Special Morse codes</caption>
          <thead>
            <tr>
              <th scope="col" className="border-2 border-current p-2 sm:p-3">
                Action
              </th>
              <th scope="col" className="border-2 border-current p-2 sm:p-3">
                Code
              </th>
              <th scope="col" className="border-2 border-current p-2 sm:p-3">
                What it does
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row" className="border-2 border-current p-2 sm:p-3">
                Backspace
              </th>
              <td className="border-2 border-current p-2 sm:p-3 font-mono text-lg sm:text-2xl sm:tracking-widest">
                <span aria-hidden="true">........</span>
                <span className="sr-only">8 dits</span>
              </td>
              <td className="border-2 border-current p-2 sm:p-3">Deletes the last character.</td>
            </tr>
            <tr>
              <th scope="row" className="border-2 border-current p-2 sm:p-3">
                Enter
              </th>
              <td className="border-2 border-current p-2 sm:p-3 font-mono text-lg sm:text-2xl sm:tracking-widest">
                <span aria-hidden="true">.-.-</span>
                <span className="sr-only">dit dah dit dah</span>
              </td>
              <td className="border-2 border-current p-2 sm:p-3">Speaks the current line and starts a new one.</td>
            </tr>
            <tr>
              <th scope="row" className="border-2 border-current p-2 sm:p-3">
                Accept
              </th>
              <td className="border-2 border-current p-2 sm:p-3 font-mono text-lg sm:text-2xl sm:tracking-widest">
                <span aria-hidden="true">..--</span>
                <span className="sr-only">dit dit dah dah</span>
              </td>
              <td className="border-2 border-current p-2 sm:p-3">
                Takes the first suggestion. In spacebar mode, Tab also takes it while a word is half typed.
              </td>
            </tr>
            <tr>
              <th scope="row" className="border-2 border-current p-2 sm:p-3">
                Quick phrase
              </th>
              <td className="border-2 border-current p-2 sm:p-3">A number from 1 to 8 on its own line, then Enter</td>
              <td className="border-2 border-current p-2 sm:p-3">Speaks that quick phrase instead of the number.</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section aria-labelledby="chart" className="flex flex-col gap-3">
        <h2 id="chart" className="text-2xl font-semibold">
          Morse chart
        </h2>
        <MorseChart />
      </section>

      <section aria-labelledby="limits" className="flex flex-col gap-3">
        <h2 id="limits" className="text-2xl font-semibold">
          Honest limits
        </h2>
        <p className="rounded-lg border-2 border-current p-4">
          DitDah is a student prototype. It is not a medical device, and it has not been tested or approved
          for medical use. Do not rely on it for anything where a failure could hurt someone. The DitDah
          device is still being built and tested; the Studio with the spacebar works today.
        </p>
      </section>
    </main>
  );
}
