import { Authenticated, AuthLoading, Unauthenticated } from "convex/react";
import { OwnerApp } from "@/pages/OwnerApp";
import { PublicLedger } from "@/pages/PublicLedger";
import { SignIn } from "@/pages/SignIn";
import { Loading } from "@/components/Loading";

/** "/s/<token>" → public read-only view; everything else → owner app. */
export default function App() {
  const match = window.location.pathname.match(/^\/s\/([a-f0-9]+)\/?$/i);
  if (match) return <PublicLedger token={match[1]} />;

  return (
    <>
      <AuthLoading>
        <Loading />
      </AuthLoading>
      <Unauthenticated>
        <SignIn />
      </Unauthenticated>
      <Authenticated>
        <OwnerApp />
      </Authenticated>
    </>
  );
}
