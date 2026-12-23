import { gql, useQuery } from "@apollo/client";
import { Routes, Route, Navigate } from "react-router-dom";
import Home from "../Home/Home";
import DefaultLayout from "./DefaultLayout";
import SignIn from "../SignIn/SignIn";
import About from "../About/About";
import Error from "../Error/Error";
import Loading from "../Loading/Loading";
import Account from "../Account/Account";
import MyCompetitions from "../MyCompetitions/MyCompetitions";
import NotFound from "../NotFound/NotFound";

const CURRENT_USER_QUERY = gql`
  query CurrentUser {
    currentUser {
      id
      name
      avatar {
        thumbUrl
      }
    }
  }
`;

function DefaultNavigation() {
  const { data, error, loading } = useQuery(CURRENT_USER_QUERY);

  if (error) return <Error error={error} />;

  const loaded = !loading || !!data;
  const currentUser = data?.currentUser;
  const redirectHome = loaded && <Navigate to="/competitions" replace />;

  return (
    <DefaultLayout currentUser={currentUser} loaded={loaded}>
      {loading && <Loading />}
      <Routes>
        <Route path="competitions" element={<Home />} />
        <Route path="sign-in" element={<SignIn />} />
        <Route path="about" element={<About />} />
        <Route path="not-found" element={<NotFound fromCompetitionLink />} />
        <Route
          path="my-competitions"
          element={currentUser ? <MyCompetitions /> : redirectHome}
        />
        <Route
          path="account"
          element={currentUser ? <Account /> : redirectHome}
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </DefaultLayout>
  );
}

export default DefaultNavigation;
