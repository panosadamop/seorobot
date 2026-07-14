"use client";

import { useMemo, useState } from "react";
import { PageHeader, DiffBar, fmt, ToolInput } from "@/components/tools";
import { topicResearch } from "@/lib/market/sim";

export default function TopicResearchPage() {
  const [topic, setTopic] = useState("content marketing");
  const { cards } = useMemo(() => topicResearch(topic), [topic]);

  return (
    <div>
      <PageHeader title="Topic Research" description="Discover subtopics, headline ideas, and the questions people ask around any topic." />
      <ToolInput placeholder="Enter a topic, e.g. content marketing" buttonLabel="Research" defaultValue={topic} onSubmit={setTopic} />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <div key={c.title} className="card flex flex-col p-5">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold capitalize text-slate-900">{c.title}</h3>
            </div>
            <div className="mt-1 flex items-center gap-3 text-xs text-slate-500">
              <span>{fmt(c.volume)}/mo</span>
              <DiffBar value={c.difficulty} />
            </div>

            <div className="mt-4">
              <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Headline ideas</div>
              <ul className="space-y-1 text-sm text-slate-700">
                {c.headlines.map((h) => (
                  <li key={h} className="flex gap-1"><span className="text-brand-400">›</span>{h}</li>
                ))}
              </ul>
            </div>

            <div className="mt-3">
              <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Questions</div>
              <ul className="space-y-1 text-sm text-slate-600">
                {c.questions.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
