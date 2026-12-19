// Het scherm Vandaag komt in stap 6.1. Tot dan is de startpagina "Vandaag".
import { redirect } from "next/navigation";

export default function VandaagPage() {
  redirect("/");
}
