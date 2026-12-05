import type { ReactNode } from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Log in",
};

export default function LoginLayout({ children }: { children: ReactNode }) {
  return children;
}
