import "./globals.css";
import { ToastProvider } from "@/components/Toast";

export const metadata = {
  title: "TaskFlow — Your work, in rhythm",
  description: "A focused workspace to plan, track, and complete your work.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body><ToastProvider>{children}</ToastProvider></body>
    </html>
  );
}
