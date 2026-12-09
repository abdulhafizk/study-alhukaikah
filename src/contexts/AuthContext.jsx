import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { supabase } from "../lib/supabase";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [myReferrals, setMyReferrals] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchProfile = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null);
      setMyReferrals([]);
      return null;
    }

    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name, username, role, avatar_url")
      .eq("id", userId)
      .single();

    if (error) {
      console.error("Gagal memuat profil:", error.message);
      setProfile(null);
      setMyReferrals([]);
      return null;
    }

    setProfile(data);

    // Ambil paket kode referral yang sudah diklaim oleh peserta ini
    const { data: refData, error: refError } = await supabase
      .from("referral_redemptions")
      .select(
        `
        id,
        redeemed_at,
        referral_codes (
          id,
          code,
          title,
          description,
          referral_code_courses (
            course_id,
            courses (
              id, slug, title, description, level, thumbnail_url,
              teacher:profiles!courses_teacher_id_fkey ( full_name, username ),
              chapters ( id, lessons ( id, slug, order_index ) )
            )
          )
        )
      `
      )
      .eq("user_id", userId)
      .order("redeemed_at", { ascending: false });

    if (!refError) {
      setMyReferrals(refData || []);
    }

    return data;
  }, []);

  useEffect(() => {
    let isMounted = true;

    const initSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!isMounted) return;
      const currentUser = session?.user ?? null;
      setUser(currentUser);

      if (currentUser) {
        await fetchProfile(currentUser.id);
      }
      if (isMounted) setLoading(false);
    };

    initSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);

      if (currentUser) {
        await fetchProfile(currentUser.id);
      } else {
        setProfile(null);
        setMyReferrals([]);
      }
      setLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  const signUp = async ({ email, password, fullName, username }) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          ...(username ? { username } : {}),
        },
      },
    });
    if (error) throw error;
    return data;
  };

  const signIn = async ({ email, password }) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
    return data;
  };

  const signInWithGithub = async () => {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "github",
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
      },
    });
    if (error) throw error;
    return data;
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setUser(null);
    setProfile(null);
    setMyReferrals([]);
  };

  const role = profile?.role || "student";

  const value = {
    user,
    profile,
    role,
    loading,
    isAuthenticated: Boolean(user),
    isAdmin: role === "admin",
    isTeacher: role === "teacher",
    isStaff: role === "admin" || role === "teacher",
    myReferrals,
    hasReferral: myReferrals.length > 0,
    signUp,
    signIn,
    signInWithGithub,
    signOut,
    refreshProfile: () => (user ? fetchProfile(user.id) : Promise.resolve(null)),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth harus digunakan di dalam <AuthProvider>");
  }
  return ctx;
}