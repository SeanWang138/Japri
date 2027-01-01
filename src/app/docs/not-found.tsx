import Link from "next/link";

export default function DocsNotFound() {
  return (
    <main className="px-4 pt-16 pb-40 mx-auto w-full max-w-[880px] sm:px-8">
      <h1 className="text-4xl font-bold tracking-[-0.025em] text-[#f7f8ff]">This page does not exist</h1>
      <p className="mt-3 text-lg text-[#8a91a8]">It may have moved. Search the docs, or start over.</p>
      <Link
        href="/docs"
        className="mt-8 inline-flex h-10 items-center rounded-lg bg-white px-4 text-sm font-medium text-[#05070f] hover:bg-[#dce6ff]"
      >
        What is Japri?
      </Link>
    </main>
  );
}
