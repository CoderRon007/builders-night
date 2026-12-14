import { Link } from "react-router-dom";
import { Page, Cursor } from "../components/Layout.jsx";

export default function NotFound() {
  return (
    <Page>
      <section className="hero small">
        <p className="eyebrow mono">404</p>
        <h1>
          Nothing here
          <Cursor />
        </h1>
        <Link className="btn primary" to="/">
          Find your Builders Night
        </Link>
      </section>
    </Page>
  );
}
