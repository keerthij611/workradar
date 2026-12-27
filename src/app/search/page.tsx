"use client";

import { useState } from "react";
import { Row } from "@/components/bits";
import { useStore } from "@/components/store";
import { compare, ownerName } from "@/lib/engine";

export default function SearchPage() {
  const { work } = useStore();
  const [query, setQuery] = useState("");
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const results = work
    .filter((i) => {
      const text = `${i.id} ${i.source} ${i.title} ${i.detail} ${ownerName(i.owner)}`.toLowerCase();
      return words.length > 0 && words.every((w) => text.includes(w));
    })
    .sort(compare);

  return (
    <>
      <h1>Search</h1>
      <label className="search">
        Search all four sources, including done and snoozed work
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Try payment, Sana or JI-101" autoFocus />
      </label>
      {words.length === 0 && <p className="muted">Type a word, a name or an item number.</p>}
      {words.length > 0 && (
        <p role="status" className="muted">
          {results.length} {results.length === 1 ? "result" : "results"}
        </p>
      )}
      {results.length > 0 && (
        <ul className="list">
          {results.map((i) => (
            <Row key={i.id} item={i} />
          ))}
        </ul>
      )}
      {words.length > 0 && results.length === 0 && (
        <div className="card empty">
          <h3>No match for “{query}”</h3>
          <p>Check the spelling or try a shorter word.</p>
          <button onClick={() => setQuery("")}>Clear search</button>
        </div>
      )}
    </>
  );
}
