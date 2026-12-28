import { Link } from 'react-router';
import { TERMS, TERMS_VERSION } from './terms';

const version = new Date(`${TERMS_VERSION}T12:00:00`).toLocaleDateString('es', {
  dateStyle: 'long',
});

export function TermsPage() {
  return (
    <main className="terms">
      <header>
        <div>
          <Link to="/">NexoApp</Link>
          <h1>Términos y condiciones</h1>
          <p>Versión del {version}</p>
        </div>
      </header>
      <div className="terms-body">
        {TERMS.map(({ title, body }) => (
          <section key={title}>
            <h2>{title}</h2>
            {body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </section>
        ))}
      </div>
    </main>
  );
}
