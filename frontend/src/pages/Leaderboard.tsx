import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Medal } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";

interface Row {
  user_id: string;
  display_name: string;
  school: string | null;
  total_points: number;
  attempts: number;
}

export default function Leaderboard() {
  const { user } = useAuth();
  const [grade, setGrade] = useState<number | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: me } = await supabase.from("profiles").select("grade").eq("id", user.id).single();
      const g = me?.grade ?? null;
      setGrade(g);
      if (g == null) { setLoading(false); return; }
      const { data: profiles } = await supabase.from("profiles").select("id, display_name, school, grade").eq("grade", g);
      const ids = (profiles ?? []).map((p) => p.id);
      if (ids.length === 0) { setRows([]); setLoading(false); return; }
      const { data: attempts } = await supabase.from("quiz_attempts").select("user_id, score").in("user_id", ids);
      const map = new Map<string, Row>();
      (profiles ?? []).forEach((p) =>
        map.set(p.id, { user_id: p.id, display_name: p.display_name, school: p.school, total_points: 0, attempts: 0 }),
      );
      (attempts ?? []).forEach((a) => {
        const r = map.get(a.user_id);
        if (!r) return;
        r.total_points += a.score;
        r.attempts += 1;
      });
      setRows(Array.from(map.values()).sort((a, b) => b.total_points - a.total_points));
      setLoading(false);
    })();
  }, [user]);

  return (
    <main className="min-h-screen px-4 py-8 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <Link to="/"><Button variant="ghost" size="sm"><ArrowLeft className="size-4" /> Back</Button></Link>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Medal className="size-6 text-primary" /> Class {grade ?? ""} Leaderboard
        </h1>
        <div className="w-16" />
      </div>
      <div className="rounded-2xl bg-card shadow-card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-muted-foreground">Loading…</div>
        ) : grade == null ? (
          <div className="p-8 text-center text-muted-foreground">Set your class in your profile to see the leaderboard.</div>
        ) : rows.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">No classmates have attempted a quiz yet.</div>
        ) : (
          rows.map((r, i) => (
            <div key={r.user_id} className={`grid grid-cols-12 px-4 py-3 items-center text-sm border-b last:border-0 ${r.user_id === user?.id ? "bg-gradient-sun/30" : ""}`}>
              <div className="col-span-1 font-bold">{i + 1}</div>
              <div className="col-span-7">
                <div className="font-semibold">{r.display_name}{r.user_id === user?.id ? " (you)" : ""}</div>
                {r.school && <div className="text-xs text-muted-foreground">{r.school}</div>}
              </div>
              <div className="col-span-2 text-center">{r.attempts}</div>
              <div className="col-span-2 text-right font-bold text-primary">{r.total_points} pts</div>
            </div>
          ))
        )}
      </div>
    </main>
  );
}
