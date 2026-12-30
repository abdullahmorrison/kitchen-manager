import Link from "next/link";
import { primaryButton } from "@/components/bottom-bar";
import { EmptyState } from "@/components/empty-state";
import { Icon, type IconName } from "@/components/icon";
import { goldButton, PageHeader } from "@/components/page-header";
import { SectionTitle } from "@/components/section-title";
import { COURSES } from "@/db/schema";
import { mealtime, type PartOfDay } from "@/lib/clock";
import { config } from "@/lib/config";
import { getDb } from "@/lib/db";
import { hasDishes, listCourse } from "@/lib/dishes";
import { housePick } from "@/lib/house-pick";
import { DishRow, FeaturedDish } from "./dish-row";

const SKY: Record<PartOfDay, IconName> = { Morning: "sunrise", Midday: "sun", Evening: "moon" };

export default async function MenuPage({ searchParams }: PageProps<"/menu">) {
  const { kitchenName } = config();
  const db = getDb();
  if (!hasDishes(db)) {
    return (
      <>
        <PageHeader eyebrow="Your menu" title={kitchenName} />
        <EmptyState art="menu" title="Nothing on the menu yet" text="Add your first dish and it’ll be here, ready whenever you are.">
          <Link href="/add" className={`${primaryButton} px-6.5`}>
            <Icon name="plus" size={17} />
            Add your first dish
          </Link>
        </EmptyState>
      </>
    );
  }

  const now = new Date();
  const { part, course: usual } = mealtime(now);
  const asked = (await searchParams).course;
  const course = COURSES.find((c) => c === asked) ?? usual;
  const dishes = listCourse(db, course);
  const pick = housePick(dishes, now);

  return (
    <div className="flex flex-col gap-3">
      <header className="-mx-1.5 flex items-center gap-1.5">
        <span className="size-9" />
        <div className="flex min-w-0 flex-1 flex-col items-center gap-0.5">
          <p className="eyebrow flex items-center gap-1.25 text-gold">
            <Icon name={SKY[part]} size={12} />
            {part} menu · {now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
          </p>
          <h1 className="font-wonk text-center text-[1.75rem] leading-tight font-semibold">{kitchenName}</h1>
        </div>
        <Link href="/add" aria-label="Add a dish" className={goldButton}>
          <Icon name="plus" size={16} />
        </Link>
      </header>
      <nav aria-label="Courses" className="flex justify-center gap-4 text-[0.8125rem] capitalize">
        {COURSES.map((c) => (
          <Link key={c} href={`/menu?course=${c}`} replace aria-current={c === course ? "true" : undefined} className={`flex flex-col items-center gap-1 ${c === course ? "font-semibold" : "font-medium text-muted"}`}>
            {c}
            {c === course && <span className="h-0.5 w-5.5 bg-gold" />}
          </Link>
        ))}
      </nav>
      <SectionTitle title={course} note={`${dishes.length} ${dishes.length === 1 ? "dish" : "dishes"}`} />
      {pick && <FeaturedDish dish={pick} />}
      <ul className="flex flex-col gap-3">
        {dishes.filter((d) => d !== pick).map((dish) => (
          <li key={dish.id}>
            <DishRow dish={dish} />
          </li>
        ))}
      </ul>
    </div>
  );
}
