import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Trophy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

interface Row {
  user_id: string;
  display_name: string;
  school: string | null;
  grade: number | null;
  total_points: number;
  attempts: number;
}

export default function Scoreboard() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [{ data: attempts }, { data: profiles }] = await Promise.all([
        supabase.from("quiz_attempts").select("user_id, score"),
        supabase.from("profiles").select("id, display_name, school, grade"),
      ]);
      const map = new Map<string, Row>();
      (profiles ?? []).forEach((p) =>
        map.set(p.id, { user_id: p.id, display_name: p.display_name, school: p.school, grade: p.grade, total_points: 0, attempts: 0 }),
      );
      (attempts ?? []).forEach((a) => {
        const r = map.get(a.user_id);
        if (!r) return;
        r.total_points += a.score;
        r.attempts += 1;
      });
      const list = Array.from(map.values())
        .filter((r) => r.attempts > 0)
        .sort((a, b) => b.total_points - a.total_points);
      setRows(list);
      setLoading(false);
    })();
  }, []);

  return (
    <main className="min-h-screen px-4 py-8 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <Link to="/"><Button variant="ghost" size="sm"><ArrowLeft className="size-4" /> Back</Button></Link>
        <h1 className="text-2xl font-bold flex items-center gap-2"><Trophy className="size-6 text-secondary" /> Global Scoreboard</h1>
        <div className="w-16" />
      </div>
      <div className="rounded-2xl bg-card shadow-card overflow-hidden">
        <div className="grid grid-cols-12 px-4 py-3 text-xs font-bold uppercase text-muted-foreground border-b">
          <div className="col-span-1">#</div>
          <div className="col-span-5">Student</div>
          <div className="col-span-2 text-center">Class</div>
          <div className="col-span-2 text-center">Quizzes</div>
          <div className="col-span-2 text-right">Points</div>
        </div>
        {loading ? (
          <div className="p-8 text-center text-muted-foreground">Loading…</div>
        ) : rows.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">No attempts yet. Be the first!</div>
        ) : (
          rows.map((r, i) => (
            <div key={r.user_id} className={`grid grid-cols-12 px-4 py-3 items-center text-sm ${i < 3 ? "bg-gradient-mint/30" : ""}`}>
              <div className="col-span-1 font-bold">{i + 1}</div>
              <div className="col-span-5">
                <div className="font-semibold">{r.display_name}</div>
                {r.school && <div className="text-xs text-muted-foreground">{r.school}</div>}
              </div>
              <div className="col-span-2 text-center">{r.grade ?? "-"}</div>
              <div className="col-span-2 text-center">{r.attempts}</div>
              <div className="col-span-2 text-right font-bold text-primary">{r.total_points}</div>
            </div>
          ))
        )}
      </div>
    </main>
  );
}
