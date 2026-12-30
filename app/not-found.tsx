import Link from "next/link";
import SiteLayout from "./(site)/layout";

export default function NotFound() {
  return (
    <SiteLayout>
      <section className="flex min-h-[88svh] flex-col justify-center px-5 py-32 md:px-10">
        <div className="mx-auto w-full max-w-[1520px]">
          <h1 className="wide max-w-[14ch] text-[clamp(2.75rem,8vw,8rem)]">This door leads nowhere.</h1>
          <p className="mt-6 max-w-[44ch] text-lg text-bone/80">
            The page may have moved, or the address has a typo. Everything we&apos;ve built is still one click away.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/work" className="btn btn-primary cut">
              See all projects
            </Link>
            <Link href="/" className="btn btn-quiet cut">
              Go to the homepage
            </Link>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
