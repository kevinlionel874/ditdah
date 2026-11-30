import Composer from "@/components/Composer";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-6">
      <h1 className="text-3xl font-bold">DitDah Studio</h1>
      <Composer />
      <p className="text-sm">
        DitDah is a student prototype, not a medical device.
      </p>
    </main>
  );
}
