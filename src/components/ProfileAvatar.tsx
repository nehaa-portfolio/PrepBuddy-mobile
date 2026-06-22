import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export function ProfileAvatar() {
  const { user } = useAuth();
  const [url, setUrl] = useState<string | null>(null);
  const [name, setName] = useState<string>("");

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase.from("profiles").select("display_name,avatar_url").eq("id", user.id).maybeSingle();
      if (data?.display_name) setName(data.display_name);
      if (data?.avatar_url) {
        const { data: signed } = await supabase.storage.from("avatars").createSignedUrl(data.avatar_url, 3600);
        if (signed?.signedUrl) setUrl(signed.signedUrl);
      }
    })();
  }, [user]);

  const initials = (name || user?.email || "U").slice(0, 2).toUpperCase();

  return (
    <Link to="/profile" aria-label="Profile" title="Profile">
      <Avatar className="size-9 ring-2 ring-primary/30 hover:ring-primary transition">
        {url && <AvatarImage src={url} alt={name} />}
        <AvatarFallback>{initials}</AvatarFallback>
      </Avatar>
    </Link>
  );
}
