import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Book a Hospital Visit | KinZo Care",
  description:
    "Book a verified KinZo Care Care Navigator to accompany your patient from doorstep to hospital and safely back home, with live family updates.",
  alternates: { canonical: "/book" },
};

export default function BookLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
