import { NavBar } from "@/components/NavBar";

export default function GerechtenLayout({ children }: LayoutProps<"/gerechten">) {
  return (
    <>
      {children}
      <NavBar actief="/menu" />
    </>
  );
}
