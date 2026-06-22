import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { PASSWORD_HELP, validatePassword } from "@/lib/passwordPolicy";

export default function Profile() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [grade, setGrade] = useState("");
  const [school, setSchool] = useState("");
  const [avatarPath, setAvatarPath] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [picture, setPicture] = useState<File | null>(null);
  const [pw, setPw] = useState("");
  const [pwBusy, setPwBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
      if (data) {
        setDisplayName(data.display_name ?? "");
        setGrade(data.grade ? String(data.grade) : "");
        setSchool(data.school ?? "");
        setAvatarPath(data.avatar_url ?? null);
        if (data.avatar_url) {
          const { data: s } = await supabase.storage.from("avatars").createSignedUrl(data.avatar_url, 3600);
          if (s?.signedUrl) setAvatarUrl(s.signedUrl);
        }
      }
      setLoading(false);
    })();
  }, [user]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    try {
      let avatar_url = avatarPath;
      if (picture) {
        const path = `${user.id}/${Date.now()}-${picture.name}`;
        const { error: upErr } = await supabase.storage.from("avatars").upload(path, picture, { upsert: true });
        if (upErr) throw upErr;
        avatar_url = path;
      }
      const { error } = await supabase.from("profiles").update({
        display_name: displayName,
        grade: grade ? Number(grade) : null,
        school: school || null,
        avatar_url,
      }).eq("id", user.id);
      if (error) throw error;
      toast({ title: "Profile updated" });
      if (avatar_url && avatar_url !== avatarPath) {
        setAvatarPath(avatar_url);
        const { data: s } = await supabase.storage.from("avatars").createSignedUrl(avatar_url, 3600);
        if (s?.signedUrl) setAvatarUrl(s.signedUrl);
      }
      setPicture(null);
    } catch (err) {
      toast({ title: "Save failed", description: err instanceof Error ? err.message : "Try again", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validatePassword(pw);
    if (err) {
      toast({ title: "Weak password", description: err, variant: "destructive" });
      return;
    }
    setPwBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: pw });
      if (error) throw error;
      toast({ title: "Password updated" });
      setPw("");
    } catch (err) {
      toast({ title: "Couldn't update password", description: err instanceof Error ? err.message : "Try again", variant: "destructive" });
    } finally {
      setPwBusy(false);
    }
  };

  if (loading) return <main className="min-h-screen flex items-center justify-center text-muted-foreground">Loading…</main>;

  const initials = (displayName || user?.email || "U").slice(0, 2).toUpperCase();

  return (
    <main className="min-h-screen px-4 py-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <Link to="/"><Button variant="ghost" size="sm"><ArrowLeft className="size-4" /> Back</Button></Link>

        <div className="rounded-3xl bg-card shadow-card p-6 space-y-6">
          <div className="flex items-center gap-4">
            <Avatar className="size-20">
              {avatarUrl && <AvatarImage src={avatarUrl} alt={displayName} />}
              <AvatarFallback className="text-xl">{initials}</AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-2xl font-bold">{displayName || "Your profile"}</h1>
              <p className="text-sm text-muted-foreground">{user?.email}</p>
            </div>
          </div>

          <form onSubmit={save} className="space-y-3">
            <div>
              <Label htmlFor="dn">Display name</Label>
              <Input id="dn" required value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="gr">Class (1-12)</Label>
                <Input id="gr" type="number" min={1} max={12} value={grade} onChange={(e) => setGrade(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="sc">School</Label>
                <Input id="sc" value={school} onChange={(e) => setSchool(e.target.value)} />
              </div>
            </div>
            <div>
              <Label htmlFor="pic">Profile picture</Label>
              <Input id="pic" type="file" accept="image/*" onChange={(e) => setPicture(e.target.files?.[0] ?? null)} />
            </div>
            <Button type="submit" variant="hero" disabled={busy}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : "Save changes"}
            </Button>
          </form>
        </div>

        <div className="rounded-3xl bg-card shadow-card p-6 space-y-3">
          <h2 className="text-lg font-bold">Change password</h2>
          <p className="text-xs text-muted-foreground">{PASSWORD_HELP}</p>
          <form onSubmit={changePassword} className="flex gap-2 items-end">
            <div className="flex-1">
              <Label htmlFor="np">New password</Label>
              <Input id="np" type="password" value={pw} onChange={(e) => setPw(e.target.value)} required />
            </div>
            <Button type="submit" disabled={pwBusy}>{pwBusy ? <Loader2 className="size-4 animate-spin" /> : "Update"}</Button>
          </form>
        </div>
      </div>
    </main>
  );
}
