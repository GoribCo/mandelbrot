import type { Question } from "@/config/questions";
import { questionsSchema } from "@/lib/schema";
import { JsonLd } from "./JsonLd";
import styles from "./Questions.module.css";

export function Questions({ title, questions }: { title: string; questions: readonly Question[] }) {
  return (
    <section className={styles.questions} aria-labelledby="questions">
      <JsonLd data={questionsSchema(questions)} />
      <h2 id="questions">{title}</h2>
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
