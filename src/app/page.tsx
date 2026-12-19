import { redirect } from "next/navigation";

/** Het adres van de app zelf: door naar Vandaag. Zonder login of gezin stuurt dat scherm verder. */
export default function Home() {
  redirect("/vandaag");
}
