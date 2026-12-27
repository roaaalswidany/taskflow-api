import "./globals.css";

export const metadata = {
  title: "TaskFlow — Your work, in rhythm",
  description: "A focused workspace to plan, track, and complete your work.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
