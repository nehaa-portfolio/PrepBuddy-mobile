import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

export function CompleteProfileDialog({ onDone }: { onDone?: () => void }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [grade, setGrade] = useState("");
  const [school, setSchool] = useState("");
  const [picture, setPicture] = useState<File | null>(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase.from("profiles").select("display_name,grade").eq("id", user.id).maybeSingle();
      const needs = !data || !data.grade || !data.display_name || data.display_name === "Student";
      if (needs) {
        setDisplayName(data?.display_name && data.display_name !== "Student" ? data.display_name : "");
        setOpen(true);
      }
    })();
  }, [user]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    try {
      let avatar_url: string | undefined;
      if (picture) {
        const path = `${user.id}/${Date.now()}-${picture.name}`;
        const { error: upErr } = await supabase.storage.from("avatars").upload(path, picture, { upsert: true });
        if (upErr) throw upErr;
        avatar_url = path;
      }
      const { error } = await supabase.from("profiles").update({
        display_name: displayName,
        grade: Number(grade),
        school: school || null,
        ...(avatar_url ? { avatar_url } : {}),
      }).eq("id", user.id);
      if (error) throw error;
      toast({ title: "Profile saved!" });
      setOpen(false);
      onDone?.();
    } catch (err) {
      toast({ title: "Couldn't save profile", description: err instanceof Error ? err.message : "Try again", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={() => { /* mandatory */ }}>
      <DialogContent className="sm:max-w-md" onInteractOutside={(e) => e.preventDefault()} onEscapeKeyDown={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Complete your profile</DialogTitle>
          <DialogDescription>Tell us a bit about yourself to get started.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <Label htmlFor="cdn">Display name *</Label>
            <Input id="cdn" required value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="cgr">Class (1-12) *</Label>
            <Input id="cgr" type="number" min={1} max={12} required value={grade} onChange={(e) => setGrade(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="csc">School (optional)</Label>
            <Input id="csc" value={school} onChange={(e) => setSchool(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="cpic">Profile picture (optional)</Label>
            <Input id="cpic" type="file" accept="image/*" onChange={(e) => setPicture(e.target.files?.[0] ?? null)} />
          </div>
          <Button type="submit" variant="hero" className="w-full" disabled={busy}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : "Save & continue"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
