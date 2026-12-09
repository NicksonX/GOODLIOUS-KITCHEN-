"use client";

import { RotateCcw } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="wrap py-20 text-center">
      <p className="display text-6xl text-red">Oops.</p>
      <h1 className="mt-3 text-2xl font-extrabold">Something burnt in the kitchen.</h1>
      <p className="mx-auto mt-2 max-w-md text-muted">That didn’t load. Try again, and if it keeps happening, chat with us.</p>
      <div className="mt-8 flex justify-center gap-3">
        <Button onClick={reset} size="lg">
          <RotateCcw className="h-5 w-5" /> Try again
        </Button>
        <ButtonLink href="/support" variant="outline" size="lg">
          Get help
        </ButtonLink>
      </div>
    </div>
  );
}
