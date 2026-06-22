import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, History as HistoryIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";

interface Attempt {
  id: string;
  score: number;
  total: number;
  percentage: number;
  source: string;
  created_at: string;
}

export default function History() {
  const { user } = useAuth();
  const [rows, setRows] = useState<Attempt[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("quiz_attempts")
        .select("id, score, total, percentage, source, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      setRows(data ?? []);
      setLoading(false);
    })();
  }, [user]);

  return (
    <main className="min-h-screen px-4 py-8 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <Link to="/"><Button variant="ghost" size="sm"><ArrowLeft className="size-4" /> Back</Button></Link>
        <h1 className="text-2xl font-bold flex items-center gap-2"><HistoryIcon className="size-6 text-primary" /> Your History</h1>
        <div className="w-16" />
      </div>
      <div className="rounded-2xl bg-card shadow-card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-muted-foreground">Loading…</div>
        ) : rows.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">No quizzes yet. Take your first quiz!</div>
        ) : (
          rows.map((r) => (
            <div key={r.id} className="grid grid-cols-12 px-4 py-3 items-center text-sm border-b last:border-0">
              <div className="col-span-5">
                <div className="font-semibold">{new Date(r.created_at).toLocaleString()}</div>
                <div className="text-xs text-muted-foreground capitalize">{r.source} quiz</div>
              </div>
              <div className="col-span-3 text-center">{r.score}/{r.total}</div>
              <div className="col-span-2 text-center font-bold">{r.percentage}%</div>
              <div className="col-span-2 text-right">
                <span className={`px-2 py-1 rounded-full text-xs font-bold ${r.percentage >= 60 ? "bg-accent/30 text-accent-foreground" : "bg-destructive/10 text-destructive"}`}>
                  {r.percentage >= 60 ? "Passed" : "Practice"}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </main>
  );
}
