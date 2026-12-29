import type { Question } from "@/lib/i18n/types";
import { questionsSchema } from "@/lib/schema";
import { JsonLd } from "./JsonLd";
import styles from "./Questions.module.css";

export function Questions({ title, questions }: { title: string; questions: readonly Question[] }) {
  return (
    <section className="band" data-depth="2" aria-labelledby="questions">
      <JsonLd data={questionsSchema(questions)} />
      <div className="band-top"><h2 id="questions">{title}</h2></div>
      <div className={styles.list}>
        {questions.map(({ question, answer }) => (
          <div key={question}>
            <h3>{question}</h3>
            <p>{answer}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
