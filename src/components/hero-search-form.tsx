
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search } from 'lucide-react';

export function HeroSearchForm() {
  const [query, setQuery] = useState('');
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/generate?ingredients=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-2xl mx-auto w-full"
    >
      <div className="relative">
        <Input
          type="search"
          placeholder="Search any recipe (e.g., pasta, chicken, or tea)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-14 pl-5 pr-28 rounded-full text-lg shadow-lg bg-white/90 dark:bg-zinc-800/90 text-foreground"
        />
        <Button
          type="submit"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 h-10 rounded-full px-6"
        >
          <Search className="w-5 h-5 mr-2" />
          Find Ideas
        </Button>
      </div>
    </form>
  );
}
