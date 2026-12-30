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
import { door } from "@/lib/doors";
import { isOpen } from "@/lib/guests";
import { housePick } from "@/lib/house-pick";
import { listTags } from "@/lib/tags";
import { DishRow, FeaturedDish } from "./dish-row";

const SKY: Record<PartOfDay, IconName> = { Morning: "sunrise", Midday: "sun", Evening: "moon" };

const pill = (on: boolean) => `flex shrink-0 items-center gap-1 rounded-full border px-2.75 py-1.25 text-xs leading-snug ${on ? "border-gold/50 bg-gold-bg font-semibold text-gold" : "border-line font-medium text-soft"}`;

export default async function MenuPage({ searchParams }: PageProps<"/menu">) {
  const { kitchenName } = config();
  const db = getDb();
  const guest = door() === "guests";
  if (!isOpen(db)) {
    return (
      <>
        <PageHeader eyebrow="The menu" title={kitchenName} />
        <EmptyState art="menu" title="The kitchen is closed" text="Ask whoever’s cooking to turn on Guest mode, then open this again." />
      </>
    );
  }
  if (!hasDishes(db)) {
    return (
      <>
        <PageHeader eyebrow="Your menu" title={kitchenName} />
        <EmptyState art="menu" title="Nothing on the menu yet" text="Add your first dish and it’ll be here, ready whenever you are.">
          {!guest && (
            <Link href="/add" className={`${primaryButton} px-6.5`}>
              <Icon name="plus" size={17} />
              Add your first dish
            </Link>
          )}
        </EmptyState>
      </>
    );
  }

  const now = new Date();
  const { part, course: usual } = mealtime(now);
  const asked = await searchParams;
  const course = COURSES.find((c) => c === asked.course) ?? usual;
  const tags = listTags(db);
  const tag = tags.find((t) => String(t.id) === asked.tag);
  const byRating = asked.sort === "rating";
  const dishes = listCourse(db, course, { tagId: tag?.id, byRating });
  const pick = housePick(dishes, now);
  // The tag and the order stay while moving between courses.
  const link = (to: { course?: string; tag?: number | null; byRating?: boolean }) => {
    const tagId = to.tag === undefined ? tag?.id : to.tag;
    return `/menu?${new URLSearchParams({ course: to.course ?? course, ...(tagId && { tag: String(tagId) }), ...((to.byRating ?? byRating) && { sort: "rating" }) })}`;
  };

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
        {guest ? (
          <span className="size-9" />
        ) : (
          <Link href="/add" aria-label="Add a dish" className={goldButton}>
            <Icon name="plus" size={16} />
          </Link>
        )}
      </header>
      <nav aria-label="Courses" className="flex justify-center gap-4 text-[0.8125rem] capitalize">
        {COURSES.map((c) => (
          <Link key={c} href={link({ course: c })} replace aria-current={c === course ? "true" : undefined} className={`flex flex-col items-center gap-1 ${c === course ? "font-semibold" : "font-medium text-muted"}`}>
            {c}
            {c === course && <span className="h-0.5 w-5.5 bg-gold" />}
          </Link>
        ))}
      </nav>
      <div className="flex items-center gap-2">
        <nav aria-label="Tags" className="-ml-6 flex min-w-0 flex-1 [scrollbar-width:none] gap-1.5 overflow-x-auto pl-6">
          {tags.length > 0 &&
            [{ id: null, name: "All" }, ...tags].map(({ id, name }) => {
              const on = id === (tag?.id ?? null);
              return (
                <Link key={id} href={link({ tag: id })} replace scroll={false} aria-current={on ? "true" : undefined} className={pill(on)}>
                  {name}
                </Link>
              );
            })}
        </nav>
        <Link href={link({ byRating: !byRating })} replace scroll={false} aria-label={byRating ? "Sorted by rating. Go back to the usual order" : "Sort by rating"} className={pill(byRating)}>
          <Icon name="sort" size={12} />
          {byRating ? "Rating" : "Default"}
        </Link>
      </div>
      <SectionTitle title={course} note={`${dishes.length} ${dishes.length === 1 ? "dish" : "dishes"}`} />
      {!dishes.length && (
        <p className="font-wonk py-6 text-center text-sm text-soft italic">
          {tag ? `Nothing for ${course} is tagged ${tag.name} yet.` : `No ${course} dishes yet.`}
        </p>
      )}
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
