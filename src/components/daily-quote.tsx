'use client';

import { useState, useEffect } from 'react';
import { getDailyQuote, getRandomQuote } from '@/lib/quotes';
import { useEduTrackStore } from '@/lib/store';
import type { DailyQuote } from '@/lib/types';
import { RefreshCw, Bookmark, BookmarkCheck, Quote } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export function DailyQuoteCard() {
  const [quote, setQuote] = useState<DailyQuote>(getDailyQuote());
  const { bookmarks, addBookmark, removeBookmark, isBookmarked } = useEduTrackStore();

  const bookmarked = isBookmarked(quote.content);

  const handleRefresh = () => {
    setQuote(getRandomQuote());
  };

  const handleBookmark = async () => {
    if (bookmarked) {
      const bm = bookmarks.find(b => b.content === quote.content);
      if (bm) {
        try {
          await fetch('/api/quotes', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: bm.id }),
          });
          // Hack: pass id in URL for the DELETE route
          await fetch(`/api/quotes?id=${bm.id}`, { method: 'DELETE' });
        } catch {}
        removeBookmark(bm.id);
        toast.success('Bookmark removed');
      }
    } else {
      const newBm = {
        id: `bm-${Date.now()}`,
        content: quote.content,
        author: quote.author,
        category: quote.category,
        createdAt: new Date().toISOString(),
      };
      try {
        await fetch('/api/quotes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newBm),
        });
      } catch {}
      addBookmark(newBm);
      toast.success('Quote bookmarked!');
    }
  };

  return (
    <div className="relative rounded-xl border border-border bg-muted/30 px-5 py-4">
      <div className="absolute -top-2 -left-1 text-4xl text-muted-foreground/20">
        <Quote className="h-8 w-8" />
      </div>
      <div className="relative">
        <p className="text-sm italic leading-relaxed text-foreground/80">
          &ldquo;{quote.content}&rdquo;
        </p>
        <div className="mt-3 flex items-center justify-between">
          <p className="text-xs text-muted-foreground">— {quote.author}</p>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={handleRefresh}
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={handleBookmark}
            >
              {bookmarked ? (
                <BookmarkCheck className="h-3.5 w-3.5 text-primary" />
              ) : (
                <Bookmark className="h-3.5 w-3.5 text-muted-foreground" />
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
