import { requireUser } from "@/lib/auth";
import { NavBar } from "@/components/nav";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile, email } = await requireUser();

  return (
    <div className="flex min-h-dvh flex-col">
      <NavBar role={profile.role} email={email} />
      <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
        {children}
      </main>
    </div>
  );
}
