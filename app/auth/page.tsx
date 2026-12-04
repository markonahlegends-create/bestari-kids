import AuthForm from "./auth-form";

type AuthMode = "login" | "register";

export default async function AuthPage({ searchParams }: { searchParams: Promise<{ mode?: string; next?: string }> }) {
  const params = await searchParams;
  const initialMode: AuthMode = params.mode === "register" ? "register" : "login";
  return <AuthForm initialMode={initialMode} adminReturn={params.next === "admin"} />;
}
