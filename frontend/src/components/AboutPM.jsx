import { MY_NAME, PMA_TITLE, PMA_DESCRIPTION, PMA_LINK } from "../config";

function AboutPM() {
  return (
    <footer className="about">
      <h3>{PMA_TITLE}</h3>
      <p>{PMA_DESCRIPTION}</p>
      <p>
        <a href={PMA_LINK} target="_blank" rel="noreferrer">
          PM Accelerator on LinkedIn
        </a>
      </p>
      <p className="muted">
        Built by {MY_NAME} for the PM Accelerator AI Engineer Intern assessment.
      </p>
    </footer>
  );
}

export default AboutPM;
