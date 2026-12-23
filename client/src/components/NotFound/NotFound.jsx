import { Link } from "@mui/material";
import { Helmet } from "react-helmet-async";
import { Link as RouterLink } from "react-router-dom";
import Error from "../Error/Error";

function NotFound({ fromCompetitionLink = false }) {
  return (
    <>
      <Helmet>
        <title>Page not found - WCA Live</title>
      </Helmet>
      <Error title="Page not found">
        {fromCompetitionLink && (
          <>
            The competition may not have been imported to WCA Live yet.
            <br />
            Try the original link again later.
            <br />
          </>
        )}
        <Link component={RouterLink} to="/competitions">
          Find a competition
        </Link>
      </Error>
    </>
  );
}

export default NotFound;
