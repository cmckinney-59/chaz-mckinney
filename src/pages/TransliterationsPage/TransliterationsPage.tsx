import { Link } from "react-router-dom";
import { FaExternalLinkAlt, FaGithub } from "react-icons/fa";
import PageTitle from "../../components/PageTitle/PageTitle";
import { getProjectById } from "../../data/projects";
import { SHOP_PRODUCTS } from "../../data/shop";
import {
  TRANSLITERATION_SCRIPTS,
  TRANSLITERATION_TOOL_IDS,
  TRANSLITERATION_WORKSHOP_ID,
} from "../../data/transliterations";
import "./TransliterationsPage.css";

export default function TransliterationsPage() {
  const tools = TRANSLITERATION_TOOL_IDS.map((id) => getProjectById(id)).filter(
    (project) => project != null,
  );
  const workshop = getProjectById(TRANSLITERATION_WORKSHOP_ID);

  return (
    <article className="transliterations-page">
      <header className="transliterations-header">
        <PageTitle title="Transliterations" />
        <p className="transliterations-lead">
          Script tools, fonts, and prints for Baybayin, Deseret, Aurebesh, and
          other writing systems.
        </p>
      </header>

      <ul className="transliterations-scripts" aria-label="Writing systems">
        {TRANSLITERATION_SCRIPTS.map((script) => (
          <li key={script}>{script}</li>
        ))}
      </ul>

      <section className="transliterations-section" aria-labelledby="tools-title">
        <h2 id="tools-title" className="transliterations-section-title">
          Tools
        </h2>
        <ul className="transliterations-list">
          {tools.map((project) => (
            <li key={project.id} className="transliterations-item">
              <Link
                to={`/apps/${project.id}`}
                className="transliterations-preview"
              >
                <img
                  src={project.image}
                  alt={project.imageAlt}
                  className="transliterations-image"
                  loading="lazy"
                />
              </Link>
              <div className="transliterations-copy">
                <p className="transliterations-status">Live</p>
                <h3 className="transliterations-name">
                  <Link to={`/apps/${project.id}`}>{project.name}</Link>
                </h3>
                <p className="transliterations-tagline">{project.tagline}</p>
                <p className="transliterations-description">
                  {project.description}
                </p>
                <div className="transliterations-actions">
                  {project.href && (
                    <a
                      href={project.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transliterations-action"
                    >
                      <FaExternalLinkAlt aria-hidden />
                      Open app
                    </a>
                  )}
                  <Link
                    to={`/apps/${project.id}`}
                    className="transliterations-action transliterations-action--ghost"
                  >
                    Case study
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {workshop && (
        <section
          className="transliterations-section"
          aria-labelledby="workshop-title"
        >
          <h2 id="workshop-title" className="transliterations-section-title">
            Fonts and prints
          </h2>
          <div className="transliterations-item transliterations-item--portrait">
            <Link
              to={`/apps/${workshop.id}`}
              className="transliterations-preview"
            >
              <img
                src={workshop.image}
                alt={workshop.imageAlt}
                className="transliterations-image"
                loading="lazy"
              />
            </Link>
            <div className="transliterations-copy">
              <p className="transliterations-status transliterations-status--progress">
                In progress
              </p>
              <h3 className="transliterations-name">
                <Link to={`/apps/${workshop.id}`}>{workshop.name}</Link>
              </h3>
              <p className="transliterations-tagline">{workshop.tagline}</p>
              <p className="transliterations-description">
                {workshop.description}
              </p>
              <div className="transliterations-actions">
                {workshop.repo && (
                  <a
                    href={workshop.repo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transliterations-action"
                  >
                    <FaGithub aria-hidden />
                    Code
                  </a>
                )}
                <Link
                  to={`/apps/${workshop.id}`}
                  className="transliterations-action transliterations-action--ghost"
                >
                  Case study
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      <section
        className="transliterations-section"
        aria-labelledby="prints-title"
      >
        <h2 id="prints-title" className="transliterations-section-title">
          Proclamation prints
        </h2>
        <p className="transliterations-section-lead">
          The LDS Proclamations set in Deseret, Aurebesh, and Tagalog Baybayin.
          Pre-order on the Shop page.
        </p>
        <ul className="transliterations-prints">
          {SHOP_PRODUCTS.map((product) => (
            <li key={product.id} className="transliterations-print">
              <img
                src={product.image}
                alt={product.imageAlt}
                className="transliterations-print-image"
                loading="lazy"
              />
              <p className="transliterations-print-script">{product.script}</p>
              <h3 className="transliterations-print-name">{product.name}</h3>
            </li>
          ))}
        </ul>
        <Link to="/shop" className="transliterations-action">
          View shop
        </Link>
      </section>
    </article>
  );
}
