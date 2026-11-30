import { Link } from 'react-router-dom';
import { ArrowLeft, CarFront } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#050507] px-6 text-center">
      <p className="font-num text-[12px] tracking-[0.18em] text-[#68707E]">404</p>
      <h1 className="mt-5 font-display text-4xl font-medium tracking-[-0.035em] text-[#ECEEF2] sm:text-5xl">
        This road ends here.
      </h1>
      <p className="mt-4 max-w-md text-[13.5px] leading-relaxed text-[#949BA8]">
        The page you were looking for has moved or never existed. Your garage is still where you left it.
      </p>
      <div className="mt-8 flex flex-col gap-2 sm:flex-row">
        <Link to="/">
          <Button size="lg">
            <ArrowLeft className="h-4 w-4" />
            Return home
          </Button>
        </Link>
        <Link to="/app">
          <Button size="lg" variant="secondary">
            <CarFront className="h-4 w-4" />
            Open garage
          </Button>
        </Link>
      </div>
    </main>
  );
}
