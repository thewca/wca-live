import { Routes, Route, useParams } from "react-router-dom";
import { gql, useQuery } from "@apollo/client";
import { Helmet } from "react-helmet-async";
import CompetitionHome from "../CompetitionHome/CompetitionHome";
import Round from "../Round/Round";
import Competitors from "../Competitors/Competitors";
import Competitor from "../Competitor/Competitor";
import Podiums from "../Podiums/Podiums";
import Error from "../Error/Error";
import DefaultLayout from "../DefaultNavigation/DefaultLayout";
import CompetitionLayout from "./CompetitionLayout";
import Loading from "../Loading/Loading";
import NotFound from "../NotFound/NotFound";

const COMPETITION_QUERY = gql`
  query Competition($id: ID!) {
    competition(id: $id) {
      id
      shortName
      competitionEvents {
        id
        event {
          id
          name
        }
        rounds {
          id
          name
          label
          open
        }
      }
      access {
        canScoretake
      }
    }
  }
`;

function CompetitionNavigation() {
  const { competitionId } = useParams();

  const { data, error, loading } = useQuery(COMPETITION_QUERY, {
    variables: { id: competitionId },
    // Eventually update rounds data (open, label).
    // TODO: since every user is at some competition page,
    // we don't want to overload the server with pooling
    // pollInterval: 60 * 1000,
  });

  if (error) return <Error error={error} />;
  if (data && !data.competition) {
    return (
      <DefaultLayout>
        <NotFound />
      </DefaultLayout>
    );
  }

  // Render the layout even if the competition is not loaded.
  // This improves UX and also starts loading data for the actual page (like CompetitionHome).
  const competition = data ? data.competition : null;

  return (
    <CompetitionLayout competition={competition}>
      {loading && <Loading />}
      {competition && (
        <Helmet>
          <title>{competition.shortName} - WCA Live</title>
        </Helmet>
      )}
      <Routes>
        <Route path="" element={<CompetitionHome />} />
        <Route path="rounds/:roundId/*" element={<Round />} />
        <Route path="competitors" element={<Competitors />} />
        <Route path="competitors/:competitorId" element={<Competitor />} />
        <Route path="podiums" element={<Podiums />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </CompetitionLayout>
  );
}

export default CompetitionNavigation;
