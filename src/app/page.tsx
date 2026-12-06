import { TopBar } from "@/components/site/TopBar";
import { Experience } from "@/components/site/Experience";

export default function Home() {
  return (
    <>
      <TopBar />
      <main>
        {/* the whole site is one scroll story, from PIXO's nap to the contact chat (CH 05) */}
        <Experience />
      </main>
    </>
  );
}
