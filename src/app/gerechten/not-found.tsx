import Link from "next/link";
import { knopKlasse } from "@/components/Button";
import { Card } from "@/components/Card";

export default function NietGevonden() {
  return (
    <Card className="flex flex-col gap-4">
      <p>Dit gerecht bestaat niet (meer).</p>
      <Link href="/gerechten" className={knopKlasse()}>
        Naar alle gerechten
      </Link>
    </Card>
  );
}
